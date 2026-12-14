/**
 * Chroma Lines' in-world finishes (flowRev 4, the Pattern redesign, gallery #720 round 3; presentation only), played by
 * the puzzle frame (useBoardFinish) on the live board:
 *
 *   - win: the lines light one by one, longest first, each glowing in its colour with both its ends flaring, until the
 *     whole board is lit; then the kit's win particles. Everything stays lit (ends visible).
 *   - loss: the squares left empty turn faint red and the ends of every line not joined pulse red three times, then
 *     hold their red ring.
 *
 * Both return how long they run (ms), inside the frame's BOARD_WIN_MS / BOARD_LOSS_MS budget plus the end's hold.
 * Reduced motion: one short fade to the same end state. Transform and opacity only; the round clock never waits.
 */
import { BOARD_FINISH_REDUCED_MS, BOARD_LOSS_MS, BOARD_WIN_MS } from "@/lib/frame/puzzleFrame";
import { gameFx } from "@/lib/fx/kit";
import { soundCue } from "@/lib/fx/soundCues";
import type { FlowSquares } from "@/lib/duel/flow";
import type { FlowPair } from "@/lib/duel/types";

const SVG_NS = "http://www.w3.org/2000/svg";

/** The win's timing: each line in turn, the last lit by WIN_LIT_MS; the whole finish ends by BOARD_WIN_MS + the hold. */
export const FLOW_FINISH_MS = { winLit: BOARD_WIN_MS, winHold: 300, lossBeats: 3, lossBeat: 260 } as const;

function play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): void {
  try {
    (el as HTMLElement).animate(frames, { fill: "forwards", ...options });
  } catch {
    /* presentation only */
  }
}

function fxLayer(board: Element): SVGGElement | null {
  return board.querySelector<SVGGElement>("[data-flow-fx]");
}

function clearFinish(board: Element): void {
  board.querySelectorAll("[data-flow-finish]").forEach((el) => el.remove());
  board.querySelectorAll("[data-flow-loss-empty]").forEach((el) => el.removeAttribute("data-flow-loss-empty"));
}

/** The win: every line glows in its colour in turn, longest first, both its end balls flaring. */
export function playFlowWin(board: HTMLElement | null, reduced: boolean): number {
  if (!board || typeof document === "undefined") return 0;
  const layer = fxLayer(board);
  if (!layer) return 0;
  // The glow lies under the lines (the gallery's win: each line lit from beneath), in the layer drawn before them.
  const under = board.querySelector<SVGGElement>("[data-flow-ghosts]") ?? layer;
  clearFinish(board);
  const tubes = [...board.querySelectorAll<SVGGElement>("[data-flow-tube]")]
    .map((g) => ({ g, halo: g.querySelector<SVGPathElement>("path.flow-halo"), index: Number(g.getAttribute("data-flow-tube")) }))
    .filter((t) => t.halo)
    .map((t) => ({ ...t, length: (t.halo!.getAttribute("d") ?? "").split("L").length }))
    .sort((a, b) => b.length - a.length);
  const n = tubes.length;
  const step = n > 1 ? (FLOW_FINISH_MS.winLit - 260) / (n - 1) : 0;
  tubes.forEach((t, k) => {
    const glow = document.createElementNS(SVG_NS, "path");
    glow.setAttribute("d", t.halo!.getAttribute("d") ?? "");
    glow.setAttribute("stroke", t.halo!.getAttribute("stroke") ?? "#ffffff");
    glow.setAttribute("stroke-width", String(Number(t.halo!.getAttribute("stroke-width") ?? 8) * 1.25));
    glow.setAttribute("filter", t.halo!.getAttribute("filter") ?? "");
    glow.setAttribute("data-flow-finish", "win");
    glow.style.opacity = "0";
    under.appendChild(glow);
    const delay = reduced ? 0 : Math.round(k * step);
    const ms = reduced ? BOARD_FINISH_REDUCED_MS : 260;
    play(glow, [{ opacity: 0 }, { opacity: 0.85 }], { duration: ms, delay, easing: "ease-out" });
    // Both ends flare: a ring of the line's colour that swells and settles round each ball.
    board.querySelectorAll<HTMLElement>(`.flow-dot[data-flow-pair="${t.index}"]`).forEach((dot) => {
      dot.setAttribute("data-flow-flare", "");
      play(
        dot,
        reduced ? [{ opacity: 0.6 }, { opacity: 1 }] : [{ transform: "scale(1)" }, { transform: "scale(1.22)", offset: 0.45 }, { transform: "scale(1)" }],
        { duration: ms + 120, delay, easing: "ease-out" },
      );
    });
  });
  if (!reduced) {
    // The kit's win particles from the board's centre; the kit's scale-and-fade lands on an empty layer over the board,
    // so the lit board itself never dims (the gallery's win keeps every line lit).
    window.setTimeout(() => {
      const host = board.querySelector<HTMLElement>(".flow-board") ?? board;
      const spot = document.createElement("div");
      spot.setAttribute("data-flow-finish", "win");
      spot.setAttribute("aria-hidden", "true");
      spot.style.cssText = "position:absolute;inset:0;pointer-events:none";
      host.appendChild(spot);
      gameFx("win", spot, { silent: true, noHaptic: true });
    }, FLOW_FINISH_MS.winLit - 200);
  }
  return reduced ? BOARD_FINISH_REDUCED_MS : FLOW_FINISH_MS.winLit + FLOW_FINISH_MS.winHold;
}

/** The loss: empty squares faintly red, the open ends of every line not joined pulsing red. */
export function playFlowLoss(
  board: HTMLElement | null,
  reduced: boolean,
  pairs: readonly FlowPair[],
  paths: readonly (readonly number[])[],
  joined: readonly boolean[],
  walls: readonly number[],
  squares: FlowSquares,
  cells: number,
): number {
  if (!board || typeof document === "undefined") return 0;
  const layer = fxLayer(board);
  const svg = layer?.ownerSVGElement;
  if (!layer || !svg) return 0;
  clearFinish(board);
  // Squares no line covers (dots, walls and bridges aside).
  const covered = new Set<number>();
  paths.forEach((path) => path.forEach((c) => covered.add(c)));
  const skip = new Set<number>([...walls, ...squares.bridges, ...pairs.flatMap((p) => [p.a, p.b])]);
  for (let c = 0; c < cells; c++) {
    if (covered.has(c) || skip.has(c)) continue;
    board.querySelector(`[data-flow-cell="${c}"]`)?.setAttribute("data-flow-loss-empty", "");
  }
  // The open ends: both dots of each pair not joined, and each of its line's loose end.
  const ends = new Set<number>();
  pairs.forEach((pair, i) => {
    if (joined[i]) return;
    const path = paths[i] ?? [];
    ends.add(pair.a);
    ends.add(pair.b);
    if (path.length > 1) ends.add(path[path.length - 1]!);
  });
  const box = svg.getBoundingClientRect();
  const beats = FLOW_FINISH_MS.lossBeats;
  const beat = FLOW_FINISH_MS.lossBeat;
  for (const c of ends) {
    const cell = board.querySelector(`[data-flow-cell="${c}"]`);
    if (!cell) continue;
    const r = cell.getBoundingClientRect();
    const ring = document.createElementNS(SVG_NS, "circle");
    ring.setAttribute("cx", String(r.left - box.left + r.width / 2));
    ring.setAttribute("cy", String(r.top - box.top + r.height / 2));
    ring.setAttribute("r", String(r.width * 0.46));
    ring.setAttribute("data-flow-finish", "loss");
    ring.setAttribute("class", "flow-loss-ring");
    ring.style.transformBox = "fill-box";
    ring.style.transformOrigin = "center";
    layer.appendChild(ring);
    if (reduced) {
      play(ring, [{ opacity: 0 }, { opacity: 1 }], { duration: BOARD_FINISH_REDUCED_MS, easing: "ease-out" });
      continue;
    }
    const frames: Keyframe[] = [{ opacity: 0, transform: "scale(0.8)" }];
    for (let k = 0; k < beats; k++) {
      frames.push({ opacity: 1, transform: "scale(1.1)", offset: (k + 0.5) / (beats + 0.5) });
      frames.push({ opacity: 0.5, transform: "scale(0.94)", offset: (k + 1) / (beats + 0.5) });
    }
    frames.push({ opacity: 1, transform: "scale(1)" });
    play(ring, frames, { duration: Math.round(beat * (beats + 0.5)), easing: "ease-in-out" });
  }
  if (ends.size) soundCue("flow.lossEnds");
  return reduced ? BOARD_FINISH_REDUCED_MS : Math.max(BOARD_LOSS_MS, Math.round(beat * (beats + 0.5)));
}

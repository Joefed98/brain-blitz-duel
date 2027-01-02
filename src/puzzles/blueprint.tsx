/**
 * Blueprint (Pattern, Dec 2026, blueprintRev 1): the stage, the reveal and the intro picture.
 *
 * The player taps a column on the base to add a cube to it (the whole column is the target, snapping to the nearest),
 * Remove takes the picked column's top cube off, Undo takes back the last cube move, and Check tests the stack against
 * the goal's shadows. Every move is logged on the round clock ("bp1:…", blueprint.ts) and the server replays the same
 * log (standard/blueprint.server.ts): the first Check whose stack casts every shown shadow is the finish. The shadows are
 * the clue, so nothing here is secret; the phone never sends a score.
 *
 * Easy draws the player's own shadows live. From Normal up they show the last Check and go stale after a move; a missed
 * Check costs 5 (blueprintRev 1 only; time alone from blueprintRev 2). On Normal and Hard one lamp a puzzle: a tap on a shadow card lights it and that view stays live.
 *
 * The look is Joe's signed round-3 mockup (PR 752): the shadow cards over a drafting sheet, the lit cubes on a navy plate
 * on a walnut block, drawn in 3D on src/lib/three (games/blueprint3d.ts) where the device allows and in 2D otherwise
 * (blueprintScene.ts), the same picture by the same isometric camera; the cards, labels, column outline and readout are
 * SVG and DOM over it. The figure is the cubes used with par at its right.
 */
import { CostLabel } from "@/components/puzzles/CostLabel";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement } from "react";

import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { Button } from "@/design/components/Button";
import { canvasRatio } from "@/lib/battery";
import {
  BLUEPRINT_VIEW_NAMES,
  blueprintDealOf,
  blueprintFewest,
  blueprintMatches,
  blueprintShadows,
  blueprintTimeLimitMs,
  blueprintViewGrid,
  blueprintViewsShown,
  decodeBlueprintLog,
  encodeBlueprintLog,
  replayBlueprint,
  type BlueprintEvent,
  type BlueprintPuzzleData,
  type BlueprintView,
} from "@/lib/duel/blueprint";
import { blueprintInstructions } from "@/lib/duel/blueprintText";
import { serverNow } from "@/lib/duel/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import type { SoundId } from "@/lib/fx/manifest";
import { playGameCue } from "@/lib/sound";
import { blueprintBoardWanted, loadBlueprintBoard } from "@/lib/three/blueprintBoardGate";
import { BP_MARGIN, BP_PLATE, BP_PLINTH, bpIso, type BlueprintBoardView } from "@/lib/three/blueprintBoardTypes";
import { markWebglFailed } from "@/lib/three/gate";
import { blueprintLayout, blueprintPick, blueprintSpec, bpCardX, drawBlueprintBuild, drawBlueprintSheet, type BpBuildState, type BpLayout } from "./blueprintScene";
import { BLUEPRINT_FINISH_MS, BlueBoard, blueLayout } from "@/components/puzzles/pattern/looks/blueprintLook";
import { blueprintLine } from "@/components/puzzles/pattern/looks/boxLines";
import { BlueprintBox } from "@/components/puzzles/pattern/looks/blueprintBox";
import { PlayCount } from "@/components/frame/Placement";
import { clockOutcome, LookActions, LookButton, LookIcon, useFinishClock } from "@/components/puzzles/pattern/looks/lookKit";
import { blueprintCheckedRules } from "@/lib/duel/blueprint";
import { blueprintFullest, blueprintKeepsRules, replayBlueprintKept } from "@/lib/duel/puzzlesB/blueprint";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./blueprint.css";

/** The win and loss on the board (ms), and their calm versions. */
const WIN_MS = 1_400;
const LOSS_MS = 1_000;
const FINISH_REDUCED_MS = 240;
/** A cube drops onto its column over this long (ms). */
const DROP_MS = 350;
/** The board's least height (px). */
const MIN_BOARD_H = 300;
const BOARD_SHADOW = 12;

function bpSound(cue: SoundId, volume = 0.6): void {
  playGameCue(cue, volume);
}

/* ================================ Cards ================================ */

/** The cards' own colours (game art, DESIGN.md section 9; never page chrome). */
const CARD = {
  goal: "#f3f8ff", // design-lint-ignore: game art (a goal shadow square)
  mine: "#8fd0ff", // design-lint-ignore: game art (the player's shadow square)
  ok: "#45e08e", // design-lint-ignore: game art (a matching shadow)
  bad: "#ff8494", // design-lint-ignore: game art (a missing or extra square)
  badInk: "#5a0f1c", // design-lint-ignore: game art (an extra square's cross)
  lamp: "#ffd27a", // design-lint-ignore: game art (the lamp)
  lampInk: "#fff3cf", // design-lint-ignore: game art (the lamp's light)
  panel: "#0c2760", // design-lint-ignore: game art (a shadow panel)
  panelNone: "#0a1f4a", // design-lint-ignore: game art (a panel not checked yet)
  card: "rgb(10 22 58 / 0.88)", // design-lint-ignore: game art (a frosted card)
  cardLit: "rgb(70 50 14 / 0.92)", // design-lint-ignore: game art (the lit card)
  edge: "rgb(255 255 255 / 0.2)", // design-lint-ignore: game art (a card's edge)
  faint: "rgb(255 255 255 / 0.08)", // design-lint-ignore: game art (a panel's grid)
  floor: "rgb(255 255 255 / 0.6)", // design-lint-ignore: game art (a panel's floor line)
  dim: "rgb(255 255 255 / 0.32)", // design-lint-ignore: game art (a panel's quiet edge)
  tick: "#16c35b", // design-lint-ignore: game art (a match badge)
  cross: "#ff5a6e", // design-lint-ignore: game art (a miss badge)
  qFill: "rgb(4 12 40 / 0.5)", // design-lint-ignore: game art (a badge not checked yet)
  sel: "#22e4ff", // design-lint-ignore: game art (the picked column)
  selFill: "rgb(34 228 255 / 0.18)", // design-lint-ignore: game art (the picked column's top)
  ghost: "rgb(34 228 255 / 0.1)", // design-lint-ignore: game art (the ghost cube)
  tag: "rgb(4 16 40 / 0.88)", // design-lint-ignore: game art (the column readout)
  tagInk: "#e8fbff", // design-lint-ignore: game art (the readout's words)
  label: "#f3d79a", // design-lint-ignore: game art (FRONT and SIDE in gold on the walnut)
  plus: "rgb(200 225 255 / 0.5)", // design-lint-ignore: game art (an empty cell's mark)
  spare: "#3a2a08", // design-lint-ignore: game art (the spare tag)
  spareEdge: "#ffc861", // design-lint-ignore: game art (the spare tag's edge)
  spareInk: "#ffe9a8", // design-lint-ignore: game art (the spare tag's word)
  white: "#ffffff", // design-lint-ignore: game art (a badge's mark)
} as const;

type PanelKind = "goal" | "live" | "match" | "miss" | "stale" | "none" | "fail";
type BadgeKind = "tick" | "cross" | "ring" | "q";

/** One silhouette in an sz × sz box (the mockup's `panel`): fail also marks extras with a cross and misses dashed. */
function Panel({ x, y, sz, n, hm, view, grid, kind, goal }: { x: number; y: number; sz: number; n: number; hm: number; view: BlueprintView; grid: boolean[][] | null; kind: PanelKind; goal?: boolean[][] | null }) {
  const cs = sz / n, over = view === 2, rows = over ? n : hm, ch = over ? cs : sz / hm;
  const stroke = kind === "match" ? CARD.ok : kind === "fail" || kind === "miss" ? CARD.bad : kind === "goal" ? CARD.floor : CARD.dim;
  const heavy = kind === "match" || kind === "fail" || kind === "miss";
  const col = kind === "goal" ? CARD.goal : kind === "match" ? CARD.ok : CARD.mine;
  const out: ReactElement[] = [];
  out.push(<rect key="bg" x={x} y={y} width={sz} height={sz} rx={6} fill={kind === "none" ? CARD.panelNone : CARD.panel} stroke={stroke} strokeWidth={heavy ? 2 : 1.2} strokeDasharray={kind === "none" || kind === "stale" ? "4 3" : undefined} />);
  if (kind === "none" || !grid) {
    out.push(
      <text key="q" x={x + sz / 2} y={y + sz / 2 + sz * 0.15} textAnchor="middle" fontSize={Math.max(12, Math.round(sz * 0.42))} fontWeight={800} fill={CARD.dim}>
        ?
      </text>,
    );
    return <g>{out}</g>;
  }
  for (let i = 1; i < n; i++) out.push(<path key={`v${i}`} d={`M${x + i * cs} ${y + 1}V${y + sz - 1}`} stroke={CARD.faint} strokeWidth={1} />);
  for (let j = 1; j < rows; j++) out.push(<path key={`h${j}`} d={`M${x + 1} ${y + j * ch}H${x + sz - 1}`} stroke={CARD.faint} strokeWidth={1} />);
  if (!over) out.push(<path key="floor" d={`M${x + 2} ${y + sz - 0.5}H${x + sz - 2}`} stroke={CARD.floor} strokeWidth={1.4} />);
  grid.forEach((row, r) =>
    row.forEach((on, c) => {
      const cx = x + c * cs, cy = y + r * ch, k = `${r}-${c}`;
      const want = goal ? goal[r]![c]! : on;
      if (kind === "fail") {
        if (on && want) out.push(<rect key={k} x={cx + 0.8} y={cy + 0.8} width={cs - 1.6} height={ch - 1.6} rx={1.5} fill={CARD.mine} opacity={0.55} />);
        else if (on)
          out.push(
            <g key={k}>
              <rect x={cx + 0.8} y={cy + 0.8} width={cs - 1.6} height={ch - 1.6} rx={1.5} fill={CARD.bad} />
              <path d={`M${cx + 2.5} ${cy + 2.5}L${cx + cs - 2.5} ${cy + ch - 2.5}M${cx + cs - 2.5} ${cy + 2.5}L${cx + 2.5} ${cy + ch - 2.5}`} stroke={CARD.badInk} strokeWidth={1.6} strokeLinecap="round" />
            </g>,
          );
        else if (want) out.push(<rect key={k} x={cx + 1.2} y={cy + 1.2} width={cs - 2.4} height={ch - 2.4} rx={1.5} fill="none" stroke={CARD.bad} strokeWidth={1.5} strokeDasharray="2.5 2" />);
        return;
      }
      if (!on) return;
      out.push(
        <g key={k}>
          <rect x={cx + 0.8} y={cy + 0.8} width={cs - 1.6} height={ch - 1.6} rx={Math.min(3, cs * 0.14)} fill={col} />
          <rect x={cx + 1.6} y={cy + 1.2} width={cs - 3.2} height={Math.max(1.5, ch * 0.12)} rx={1} fill={CARD.white} opacity={0.5} />
        </g>,
      );
    }),
  );
  return <g opacity={kind === "stale" ? 0.5 : 1}>{out}</g>;
}

function Badge({ cx, cy, kind, faded }: { cx: number; cy: number; kind: BadgeKind; faded: boolean }) {
  const r = 9;
  return (
    <g opacity={faded ? 0.42 : 1} data-blu-badge={kind}>
      {kind === "tick" ? (
        <>
          <circle cx={cx} cy={cy} r={r} fill={CARD.tick} />
          <path d={`M${cx - 4.2} ${cy + 0.2}L${cx - 1.2} ${cy + 3.2}L${cx + 4.4} ${cy - 3.4}`} fill="none" stroke={CARD.white} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : kind === "cross" ? (
        <>
          <circle cx={cx} cy={cy} r={r} fill={CARD.cross} />
          <path d={`M${cx - 3.4} ${cy - 3.4}L${cx + 3.4} ${cy + 3.4}M${cx + 3.4} ${cy - 3.4}L${cx - 3.4} ${cy + 3.4}`} stroke={CARD.white} strokeWidth={2.4} strokeLinecap="round" />
        </>
      ) : kind === "q" ? (
        <>
          <circle cx={cx} cy={cy} r={r - 0.8} fill={CARD.qFill} stroke={CARD.floor} strokeWidth={1.6} />
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fontWeight={800} fill={CARD.white}>
            ?
          </text>
        </>
      ) : (
        <circle cx={cx} cy={cy} r={r - 0.8} fill={CARD.qFill} stroke={CARD.floor} strokeWidth={1.6} strokeDasharray="3 2.6" />
      )}
    </g>
  );
}

/** The lamp: lit (warm, glowing) or free (an outline: still to spend). */
function Lamp({ cx, cy, lit }: { cx: number; cy: number; lit: boolean }) {
  const ink = lit ? CARD.lampInk : CARD.floor;
  return (
    <g data-blu-lamp={lit ? "lit" : "free"}>
      {lit ? <circle cx={cx} cy={cy - 1} r={11} fill={CARD.lamp} opacity={0.35} /> : null}
      <path d={`M${cx - 4.6} ${cy - 1.5}a4.8 4.8 0 1 1 9.2 0c0 2-1.6 2.8-1.9 4.6h-5.4c-0.3-1.8-1.9-2.6-1.9-4.6Z`} fill={lit ? CARD.lamp : "none"} stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
      <path d={`M${cx - 2.4} ${cy + 5.3}h4.8`} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/* ================================ The board ================================ */

export type BpMode = "live" | "none" | "fresh" | "stale" | "win" | "loss" | "reveal";

export interface BpBoardProps {
  X: BpLayout;
  deal: Pick<BlueprintPuzzleData, "n" | "hm" | "views" | "front" | "side" | "top">;
  /** The stack now, and at the last Check (null: none yet). */
  heights: readonly number[];
  atCheck: readonly number[] | null;
  mode: BpMode;
  /** Moves since the last Check. */
  moves?: number;
  lamp: BlueprintView | null;
  lampFree: boolean;
  sel: number | null;
  drop?: { c: number; k: number } | null;
  glow?: number;
  /** The reveal: per column the amber spare cubes, and the column that carries the tag. */
  spare?: readonly number[] | null;
  three: boolean;
  arena?: boolean;
  onPick?: ((c: number) => void) | undefined;
  onLamp?: ((v: BlueprintView) => void) | undefined;
}

function lineFor(mode: BpMode, lamp: BlueprintView | null, lampFree: boolean, moves: number): { text: string; tone?: "stale" | "win" | "loss" | "reveal" } {
  const LN = lamp !== null ? BLUEPRINT_VIEW_NAMES[lamp] : "";
  switch (mode) {
    case "live":
      return { text: "Goal left, yours right: live as you build" };
    case "none":
      return { text: lamp !== null ? `${LN} lit live · Check shows the others` : lampFree ? "Light one card live (once); Check shows the rest" : "Goal left, yours right: Check to see yours" };
    case "fresh":
      return { text: lamp !== null ? `${LN} lit live · the others as at your last Check` : "Goal left, yours right: as at your last Check" };
    case "stale":
      return { text: `${moves || 1} ${moves === 1 ? "change" : "changes"} since your last Check${lamp !== null ? ` · ${LN} still live` : ""}`, tone: "stale" };
    case "win":
      return { text: "All shadows match", tone: "win" };
    case "loss":
      return { text: "Crossed: extra squares · dashed: missing", tone: "loss" };
    case "reveal":
      return { text: "Solid: the par stack · amber glass: your spare cubes", tone: "reveal" };
  }
}

/** The whole board: the drafting sheet, the build (3D or 2D), and the cards, line, labels and picked column over it. */
export function BlueprintBoard(props: BpBoardProps) {
  const { X, deal, heights, atCheck, mode, lamp, lampFree, sel, three, arena, onPick, onLamp } = props;
  const fin = mode === "win" || mode === "loss" || mode === "reveal";
  const buildSt: BpBuildState = { heights, light: mode === "win" ? "win" : mode === "loss" ? "loss" : mode === "reveal" ? "reveal" : "play", glow: props.glow ?? 1, drop: props.drop ?? null, spare: props.spare ?? null };
  const spec = useMemo(() => blueprintSpec(X, buildSt), [X, heights, buildSt.light, buildSt.glow, props.drop?.c, props.drop?.k, props.spare]); // eslint-disable-line react-hooks/exhaustive-deps
  const sheet = useRef<HTMLCanvasElement>(null);
  const canvas2d = useRef<HTMLCanvasElement>(null);
  const canvas3d = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<BlueprintBoardView | null>(null);
  const [want3d, setWant3d] = useState(false);
  useEffect(() => {
    setWant3d(three ? blueprintBoardWanted() : false);
  }, [three]);
  useEffect(() => {
    if (!want3d) return;
    const canvas = canvas3d.current;
    if (!canvas) return;
    let alive = true;
    let made: BlueprintBoardView | null = null;
    void loadBlueprintBoard().then((mod) => {
      if (!alive || !mod) {
        if (alive) setWant3d(false);
        return;
      }
      try {
        made = mod.create(canvas, () => {
          markWebglFailed();
          setWant3d(false);
        });
      } catch {
        made = null;
      }
      if (!made) {
        setWant3d(false);
        return;
      }
      setView(made);
    });
    return () => {
      alive = false;
      setView(null);
      try {
        made?.dispose();
      } catch {
        /* display only */
      }
    };
  }, [want3d]);
  const threeOn = want3d && view !== null;
  // The sheet redraws only with the layout.
  useLayoutEffect(() => {
    const c = sheet.current;
    if (!c) return;
    const ratio = typeof window === "undefined" ? 1 : canvasRatio();
    const dw = Math.max(1, Math.round(X.bw * ratio)), dh = Math.max(1, Math.round(X.bh * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawBlueprintSheet(ctx, X, ratio);
  }, [X]);
  useLayoutEffect(() => {
    const ratio = typeof window === "undefined" ? 1 : canvasRatio();
    if (threeOn && view) {
      try {
        if (!blueprintBoardWanted()) {
          setWant3d(false);
          return;
        }
        view.draw(spec, ratio);
        return;
      } catch {
        markWebglFailed();
        setWant3d(false);
      }
    }
    const c = canvas2d.current;
    if (!c) return;
    const dw = Math.max(1, Math.round(spec.w * ratio)), dh = Math.max(1, Math.round(spec.h * ratio));
    if (c.width !== dw) c.width = dw;
    if (c.height !== dh) c.height = dh;
    const ctx = c.getContext("2d");
    if (ctx) drawBlueprintBuild(ctx, spec, ratio);
  }, [spec, threeOn, view]);

  const n = X.n, hm = X.hm, nv = X.nv;
  const goalSh = { front: deal.front, side: deal.side, top: deal.top };
  const shownMine = mode === "live" || fin ? heights : atCheck;
  const m = shownMine ? blueprintMatches(shownMine, { ...deal, n }) : null;
  const mLive = blueprintMatches(heights, { ...deal, n });
  const P = (x: number, y: number, z: number) => bpIso(X, x, y, z);
  const pt = (a: [number, number][]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const line = lineFor(mode, lamp, lampFree, props.moves ?? 0);
  const views = blueprintViewsShown({ views: deal.views });

  const cards = views.map((v, i) => {
    const cx0 = bpCardX(X, i), lit = lamp === v;
    let bk: BadgeKind, kind: PanelKind, mine: readonly number[] | null = shownMine;
    if (lit && !fin) {
      mine = heights;
      bk = mLive[i] ? "tick" : "ring";
      kind = mLive[i] ? "match" : "live";
    } else if (mode === "none" || !m) {
      bk = "q";
      kind = "none";
    } else if (mode === "live") {
      bk = m[i] ? "tick" : "ring";
      kind = m[i] ? "match" : "live";
    } else if (mode === "loss") {
      bk = m[i] ? "tick" : "cross";
      kind = m[i] ? "match" : "fail";
    } else {
      bk = m[i] ? "tick" : "cross";
      kind = mode === "stale" ? "stale" : m[i] ? "match" : "miss";
    }
    const goalGrid = blueprintViewGrid(v, goalSh, n, hm);
    const mineGrid = mine ? blueprintViewGrid(v, blueprintShadows(mine, n), n, hm) : null;
    const px = cx0 + (X.cardW - (2 * X.sz + 6)) / 2, py = X.cardY + 30;
    return (
      <g key={v} data-blu-card={BLUEPRINT_VIEW_NAMES[v]} data-blu-match={bk}>
        <rect x={cx0} y={X.cardY} width={X.cardW} height={X.cardH} rx={11} fill={lit ? CARD.cardLit : CARD.card} stroke={lit ? CARD.lamp : CARD.edge} strokeWidth={lit ? 1.6 : 1} />
        <Badge cx={cx0 + 16} cy={X.cardY + 15} kind={bk} faded={mode === "stale" && !lit} />
        <text x={cx0 + 30} y={X.cardY + 20} fontSize={12} fontWeight={800} fill={lit ? CARD.lampInk : CARD.white}>
          {BLUEPRINT_VIEW_NAMES[v]}
        </text>
        {lit || (lampFree && !fin) ? <Lamp cx={cx0 + X.cardW - 14} cy={X.cardY + 14} lit={lit} /> : null}
        <Panel x={px} y={py} sz={X.sz} n={n} hm={hm} view={v} grid={goalGrid} kind="goal" />
        <Panel x={px + X.sz + 6} y={py} sz={X.sz} n={n} hm={hm} view={v} grid={mineGrid} kind={kind} goal={kind === "fail" ? goalGrid : null} />
      </g>
    );
  });

  // Over the build: the plinth labels, the empty cells' marks, the picked column and its readout, the spare's tag.
  const zMid = -BP_PLATE - BP_PLINTH / 2;
  const labFs = Math.max(10, Math.min(13, X.e * 0.3));
  const lab = (p: [number, number], txt: string, ang: number) => (
    <text key={txt} transform={`translate(${p[0].toFixed(1)} ${(p[1] + 4).toFixed(1)}) rotate(${ang})`} textAnchor="middle" fontSize={labFs} fontWeight={800} letterSpacing={1.2} fill={CARD.label} opacity={0.9}>
      {txt}
    </text>
  );
  const iso: ReactElement[] = [lab(P(n + BP_MARGIN, n / 2, zMid), "FRONT", -30), lab(P(n / 2, n + BP_MARGIN, zMid), "SIDE", 30)];
  if (!fin)
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++)
        if (!heights[x * n + y]) {
          const c = P(x + 0.5, y + 0.5, 0), a = Math.max(3, X.e * 0.1);
          iso.push(<path key={`p${x}-${y}`} d={`M${c[0] - a} ${c[1]}H${c[0] + a}M${c[0]} ${c[1] - a * 0.55}V${c[1] + a * 0.55}`} stroke={CARD.plus} strokeWidth={1.4} strokeLinecap="round" />);
        }
  if (!fin && sel !== null && sel >= 0 && sel < n * n) {
    const x = Math.floor(sel / n), y = sel % n, H = heights[sel] ?? 0;
    const face = (z: number): [number, number][] => [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)];
    if (H < hm) {
      const left: [number, number][] = [P(x, y + 1, H), P(x + 1, y + 1, H), P(x + 1, y + 1, H + 1), P(x, y + 1, H + 1)];
      const right: [number, number][] = [P(x + 1, y + 1, H), P(x + 1, y, H), P(x + 1, y, H + 1), P(x + 1, y + 1, H + 1)];
      [left, right, face(H + 1)].forEach((f, i) => iso.push(<polygon key={`g${i}`} points={pt(f)} fill={CARD.ghost} stroke={CARD.sel} strokeWidth={1.5} strokeDasharray="4 3" strokeLinejoin="round" />));
    }
    iso.push(<polygon key="selTop" points={pt(face(H))} fill={CARD.selFill} stroke={CARD.sel} strokeWidth={2.2} strokeLinejoin="round" />);
    const tp = P(x + 0.5, y + 0.5, Math.min(hm, H + 1));
    const txt = `${"ABCDE"[y]}${x + 1} · ${H} ${H === 1 ? "cube" : "cubes"}`;
    const tw = txt.length * 7 + 18;
    const ty = Math.max(X.zTop + 2, tp[1] - X.e * 0.5 - 26);
    const tx = Math.max(X.padX + tw / 2, Math.min(X.bw - X.padX - tw / 2, tp[0]));
    iso.push(
      <g key="tag" data-blu-readout={txt}>
        <path d={`M${tp[0].toFixed(1)} ${(ty + 22).toFixed(1)}V${(tp[1] - X.e * 0.5 + 2).toFixed(1)}`} stroke={CARD.sel} strokeWidth={1.4} opacity={0.8} />
        <rect x={tx - tw / 2} y={ty} width={tw} height={22} rx={11} fill={CARD.tag} stroke={CARD.sel} strokeWidth={1.4} />
        <text x={tx} y={ty + 15.5} textAnchor="middle" fontSize={12.5} fontWeight={800} fill={CARD.tagInk}>
          {txt}
        </text>
      </g>,
    );
  }
  const spareAt = props.spare ? props.spare.findIndex((s) => s > 0) : -1;
  if (spareAt >= 0) {
    const sx = Math.floor(spareAt / n), sy = spareAt % n;
    const p = P(sx + 0.5, sy + 0.5, (heights[spareAt] ?? 0) + 0.15);
    iso.push(
      <g key="spare" data-blu-spare="">
        <rect x={p[0] - 28} y={p[1] - 34} width={56} height={22} rx={11} fill={CARD.spare} stroke={CARD.spareEdge} strokeWidth={1.3} />
        <text x={p[0]} y={p[1] - 18.5} textAnchor="middle" fontSize={12.5} fontWeight={800} fill={CARD.spareInk}>
          spare
        </text>
      </g>,
    );
  }

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onPick || e.button > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    if (py < X.zTop) return;
    const c = blueprintPick(X, heights, px, py);
    if (c >= 0) {
      e.preventDefault();
      onPick(c);
    }
  };

  return (
    <div
      className="blu-board"
      data-game-arena={arena ? "blueprint" : undefined}
      data-blu-board=""
      data-blu-3d={threeOn ? "" : undefined}
      data-blu-mode={mode}
      data-blu-iso={`${X.e.toFixed(3)},${X.ox.toFixed(2)},${X.oy.toFixed(2)},${n}`}
      style={{ width: X.bw, height: X.bh }}
      onPointerDown={down}
    >
      <canvas ref={sheet} className="blu-canvas" data-blu-layer="sheet" style={{ width: X.bw, height: X.bh }} aria-hidden="true" />
      <canvas ref={canvas3d} className="blu-canvas" data-blu-layer="3d" hidden={!want3d} style={{ width: X.bw, height: X.bh }} aria-hidden="true" />
      <canvas ref={canvas2d} className="blu-canvas" data-blu-layer="2d" hidden={threeOn} style={{ width: X.bw, height: X.bh }} aria-hidden="true" />
      <svg className="blu-over" width={X.bw} height={X.bh} viewBox={`0 0 ${X.bw} ${X.bh}`} aria-hidden="true">
        {cards}
        {iso}
      </svg>
      <span className="blu-line" data-tone={line.tone} style={{ left: X.padX + 18, right: X.padX + 18, top: X.lineY - 14 }}>
        {line.text}
      </span>
      {onLamp && lampFree && !fin
        ? views.map((v, i) => (
            <button
              key={v}
              type="button"
              className="blu-card-btn"
              data-blu-lamp-btn={BLUEPRINT_VIEW_NAMES[v]}
              aria-label={`Light the ${BLUEPRINT_VIEW_NAMES[v]} shadow live`}
              style={{ left: bpCardX(X, i), top: X.cardY, width: X.cardW, height: X.cardH }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onLamp(v)}
            />
          ))
        : null}
    </div>
  );
}

/* ================================ The stage ================================ */

type Finish = { kind: "win" | "loss"; at: number; reduced: boolean };
type Move = { k: "+" | "-"; c: number };

/** The stack, the stack at the last Check, the moves since, the Checks, the lamp: one walk of the log. */
export function blueprintWalk(p: Pick<BlueprintPuzzleData, "n" | "hm">, events: readonly BlueprintEvent[]) {
  const heights = new Array<number>(p.n * p.n).fill(0);
  let atCheck: number[] | null = null;
  let moves = 0, checks = 0;
  let lamp: BlueprintView | null = null;
  for (const e of events) {
    if (e.k === "+" || e.k === "-") {
      const h = heights[e.c]!;
      if (e.k === "+" ? h >= p.hm : h <= 0) continue;
      heights[e.c] = h + (e.k === "+" ? 1 : -1);
      moves++;
    } else if (e.k === "c") {
      atCheck = heights.slice();
      moves = 0;
      checks++;
    } else if (e.k === "l") lamp ??= e.v;
  }
  return { heights, atCheck, moves, checks, lamp };
}

function BlueprintStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const deal = blueprintDealOf(puzzle);
  const key = stateKey ?? `blueprint:${phaseStartedAt}`;
  const [events, setEvents] = useStageState<BlueprintEvent[]>(key, "bpEvents", () => []);
  const [hist, setHist] = useStageState<Move[]>(key, "bpHist", () => []);
  const [sel, setSel] = useStageState<number | null>(key, "bpSel", () => null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [drop, setDrop] = useState<{ c: number; at: number } | null>(null);
  const [, setTick] = useState(0);
  const submitted = useRef(false);
  const framed = usePuzzleFrameOn();
  /** The December 2026 look: blueprintRev 2's live round. The platform's quarter turns are the camera's alone. */
  const look = Boolean(deal && blueprintCheckedRules(deal)) && framed;
  const [turn, setTurn] = useShownState(stateKey, "turn", 0);
  const clock = useFinishClock("blueprint", BLUEPRINT_FINISH_MS);

  const encoded = encodeBlueprintLog(events);
  useEffect(() => {
    if (deal) onDraftAnswer?.(encoded);
  }, [encoded]); // eslint-disable-line react-hooks/exhaustive-deps

  const walk = useMemo(() => (deal ? blueprintWalk(deal, events) : null), [deal, events]);
  const rp = useMemo(() => (deal ? replayBlueprint(deal, events) : null), [deal, events]);
  /** blueprintRev 3: a match is kept as it is made, and the round goes on until par, Done or the buzzer. */
  const keeps = useMemo(() => (deal && blueprintKeepsRules(deal) ? replayBlueprintKept(deal, events) : null), [deal, events]);
  const kept = keeps?.kept ?? null;
  const won = keeps ? keeps.done : !!rp?.finished;
  const matches = useRef(kept?.matches ?? 0);
  useEffect(() => {
    const n = kept?.matches ?? 0;
    if (n > matches.current && !won) bpSound("blueprint.match", 0.45);
    matches.current = n;
  }, [kept?.matches, won]);

  useEffect(() => {
    if (!deal || submitted.current || locked || !won) return;
    submitted.current = true;
    onSubmit(encoded);
  }, [won, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const playing = !!deal && !locked && !won && !finish;
  const at = () => Math.max(Math.round(serverNow() - phaseStartedAt), events[events.length - 1]?.t ?? 0);
  const heights = walk?.heights ?? [];

  const move = (k: "+" | "-", c: number, record: boolean) => {
    if (!deal) return false;
    const h = heights[c] ?? 0;
    if (k === "+" ? h >= deal.hm : h <= 0) return false;
    setEvents([...events, { k, c, t: at() }]);
    if (record) setHist([...hist, { k, c }]);
    if (k === "+") setDrop({ c, at: performance.now() });
    bpSound(k === "+" ? "blueprint.drop" : "blueprint.lift", 0.5);
    return true;
  };
  const pick = (c: number) => {
    if (!playing || !deal) return;
    setSel(c);
    move("+", c, true);
  };
  /** blueprintRev 3: a flick down on a stack takes its top cube. */
  const take = (c: number) => {
    if (!playing || !move("-", c, true)) return;
    setSel(c);
  };
  const remove = () => {
    if (!playing || sel === null) return;
    move("-", sel, true);
  };
  const undo = () => {
    if (!playing || !deal) return;
    const last = hist[hist.length - 1];
    if (!last) return;
    const inv = last.k === "+" ? "-" : "+";
    const h = heights[last.c] ?? 0;
    if (inv === "+" ? h >= deal.hm : h <= 0) {
      setHist(hist.slice(0, -1));
      return;
    }
    setEvents([...events, { k: inv, c: last.c, t: at() }]);
    setHist(hist.slice(0, -1));
    setSel(last.c);
    bpSound("blueprint.lift", 0.4);
  };
  const cubes = heights.reduce((a, b) => a + b, 0);
  const check = () => {
    if (!playing || !deal || (cubes === 0 && !kept)) return;
    const next = [...events, { k: "c" as const, t: at() }];
    setEvents(next);
    const ok = kept !== null || blueprintMatches(heights, deal).every(Boolean);
    // blueprintRev 3: the match was heard as it was made, so Done is only its click.
    bpSound(kept ? "blueprint.check" : ok ? "blueprint.match" : deal.live ? "blueprint.check" : "blueprint.miss", 0.55);
  };
  /** Every cube off, each as its own move, so the log reads as it always has; Undo puts them back one at a time. */
  const reset = () => {
    if (!playing || !deal || cubes === 0) return;
    const t = at();
    const off: Move[] = heights.flatMap((h, c) => Array.from({ length: h }, () => ({ k: "-" as const, c })));
    setEvents([...events, ...off.map((m) => ({ ...m, t }))]);
    setHist([...hist, ...off]);
    setSel(null);
    bpSound("blueprint.lift", 0.5);
  };
  const light = (v: BlueprintView) => {
    if (!playing || !deal || !deal.lamp || walk?.lamp != null || kept) return;
    setEvents([...events, { k: "l", v, t: at() }]);
    bpSound("blueprint.lamp", 0.55);
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = deal.n;
      const cur = sel ?? 0;
      const go = (dx: number, dy: number) => {
        const x = Math.max(0, Math.min(n - 1, Math.floor(cur / n) + dx)), y = Math.max(0, Math.min(n - 1, (cur % n) + dy));
        setSel(x * n + y);
      };
      if (e.key === "ArrowUp") go(-1, 0);
      else if (e.key === "ArrowDown") go(1, 0);
      else if (e.key === "ArrowLeft") go(0, 1);
      else if (e.key === "ArrowRight") go(0, -1);
      else if (e.key === " ") pick(cur);
      else if (e.key === "Backspace" || e.key === "Delete") remove();
      else if (e.key === "z" || e.key === "Z") undo();
      else if (e.key === "Enter") check();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // A frame clock only while something moves (a cube dropping, the finish).
  const nowMs = performance.now();
  const dropK = drop ? (nowMs - drop.at) / DROP_MS : 1;
  const finishLive = !!finish && nowMs - finish.at < (finish.kind === "win" ? WIN_MS : LOSS_MS) + 200;
  const moving = !look && (dropK < 1 || finishLive);
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const frame = () => {
      setTick((v) => v + 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const controls = region.querySelector<HTMLElement>("[data-blu-dock]");
    const read = () => {
      const w = Math.floor(el.clientWidth) || 360;
      const slot = framed ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD : 0;
      // Less the board's own shadow (--jz-shadow-tile reaches 11 px below it), which the frame counts when it decides
      // whether the figure's slot has room.
      const h = Math.floor(Math.max(MIN_BOARD_H, region.clientHeight - (controls?.offsetHeight ?? 60) - 8 - slot - BOARD_SHADOW));
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [framed]);

  // The look's own finish is the shared round end's (`clock`).
  useBoardFinish(look ? {} : {
    win: (fin) => {
      lightBoardFinish(fin);
      setFinish({ kind: "win", at: performance.now(), reduced: fin.reduced });
      bpSound("blueprint.match", 0.7);
      return fin.reduced ? FINISH_REDUCED_MS : WIN_MS;
    },
    loss: (fin) => {
      lightBoardFinish(fin);
      setFinish({ kind: "loss", at: performance.now(), reduced: fin.reduced });
      return fin.reduced ? FINISH_REDUCED_MS : LOSS_MS;
    },
  });

  const lost = finish?.kind === "loss";
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    // The looks build's own frames (scripts/shots/pattern-a-looks.ts): a stack part way, one column short, or full.
    const w = window as unknown as { __joulzLook?: (scene: string, full: { stack?: number[] }) => void };
    w.__joulzLook = (scene, full) => {
      // "kept": blueprintRev 3's fullest stack, a match with cubes to spare.
      const stack = scene === "kept" && deal ? blueprintFullest(deal) : (full.stack ?? []);
      const adds = stack.flatMap((h, c) => Array.from({ length: h }, () => c));
      const lastCol = adds[adds.length - 1]!;
      const put = scene === "solved" || scene === "kept" ? adds : scene === "near" ? adds.filter((c) => c !== lastCol) : adds.slice(0, Math.ceil(adds.length * 0.65));
      const t = at();
      setEvents([...(deal?.lamp && scene !== "start" ? [{ k: "l" as const, v: 0 as const, t }] : []), ...put.map((c) => ({ k: "+" as const, c, t })), ...(scene === "near" ? [{ k: "c" as const, t }] : [])]);
      setHist(put.map((c) => ({ k: "+" as const, c })));
      setSel(scene === "mid" ? put[put.length - 1]! : null);
    };
    return () => {
      delete w.__joulzLook;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useFrameFigure(
    deal && !look
      ? {
          value: cubes,
          unit: cubes === 1 ? "cube" : "cubes",
          layout: "row",
          side: [{ kind: "big", label: "par", value: deal.par }],
          ...(won ? { tone: "gold" as const } : lost ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  const lookX = useMemo(() => {
    if (!look || !box || !deal) return null;
    const region = space.current;
    if (!region) return null;
    return blueLayout(deal.n, deal.hm, deal.views, Math.min(460, box.w + 24), region.clientHeight);
  }, [look, box, deal?.n, deal?.hm, deal?.views]); // eslint-disable-line react-hooks/exhaustive-deps
  const X = useMemo(() => (box && deal ? blueprintLayout(deal.n, deal.hm, deal.views, box.w, box.h) : null), [box, deal?.n, deal?.hm, deal?.views]); // eslint-disable-line react-hooks/exhaustive-deps
  const lookDeal = useMemo(() => (deal && kept ? { ...deal, live: true } : deal), [deal, kept !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!deal || !walk || !lookDeal) return null;

  const mode: BpMode = won ? "win" : lost ? "loss" : deal.live ? "live" : walk.atCheck === null ? "none" : walk.moves > 0 ? "stale" : "fresh";
  const glow = won ? (finish ? (finish.reduced ? 1 : Math.min(1, (nowMs - finish.at) / 800)) : 1) : 1;
  const lampFree = deal.lamp && walk.lamp === null && !won;
  const canRemove = sel !== null && (heights[sel] ?? 0) > 0;
  const stale = mode === "stale";
  const status = kept && !won ? `Kept ${kept.cubes} cubes, par ${deal.par}` : won ? "Shadows match" : lost ? "Not matched" : `${cubes} ${cubes === 1 ? "cube" : "cubes"}, par ${deal.par}`;
  if (look)
    return (
      <div className="blue-stage" data-blu-look="dec24" data-stage-column="0" data-blu-stage="" data-level={deal.level ?? "normal"} data-small={lookX && lookX.w < 384 ? "" : undefined} data-blu-cubes={cubes} data-blu-checks={walk.checks}>
        <PlayCount>
          <span>
            {cubes} {cubes === 1 ? "cube" : "cubes"}
          </span>
          {kept ? <span data-blu-kept="">Kept {kept.cubes}</span> : null}
          <span>Par {deal.par}</span>
        </PlayCount>
        <div ref={space} className="blue-space" data-game-arena="fixed">
          {lookX ? (
            <div className="blue-place">
              <BlueBoard
                X={lookX}
                deal={lookDeal}
                heights={kept && (won || clock) ? kept.heights : heights}
                matched={kept !== null && blueprintMatches(heights, deal).every(Boolean)}
                atCheck={walk.atCheck}
                stale={walk.moves > 0}
                lamp={walk.lamp}
                lamps={deal.lamp}
                picked={playing && !clock ? sel : null}
                turn={turn}
                dropped={drop}
                clock={clock}
                onPick={playing ? pick : undefined}
                onLamp={playing ? light : undefined}
                onTurn={(by) => setTurn((q) => q + by)}
                onTake={playing && keeps ? take : undefined}
              />
              {clock || !playing
                ? null
                : ([-1, 1] as const).map((by) => (
                    <LookButton key={by} className="blue-turn" data-puzzle-action="" data-blu-turn={by} aria-label={by < 0 ? "Turn the platform left" : "Turn the platform right"} style={{ top: Math.min(lookX.foot - (deal.n <= 3 ? 15 : 27), lookX.h - 57), ...(by < 0 ? { left: 19 } : { right: 19 }) }} onClick={() => setTurn((q) => q + by)}>
                      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={by > 0 ? { transform: "scaleX(-1)" } : undefined}>
                        <path d="M6 12.500c.4-3.200 5-5.300 10.500-5.300" stroke="#8fd0f7" strokeWidth="2.6" />
                        <path d="M21.500 7.900c4.300 1 7 3.300 7 6 0 3.700-5 6.200-11.500 6.200h-6.500M14.600 14.800l-5.200 5.300 5.800 5.200" strokeWidth="3" />
                      </svg>
                    </LookButton>
                  ))}
            </div>
          ) : null}
        </div>
        <LookActions className="blue-actions" data-blu-dock="" hidden={Boolean(clock)}>
          <span className="sr-only" role="status">
            {status}
          </span>
          <LookButton data-puzzle-action="" data-puzzle-icon="undo" data-blu-undo="" aria-label="Undo" disabled={!playing || hist.length === 0} onClick={undo}>
            <LookIcon name="undo" size={27} />
          </LookButton>
          <LookButton className="blue-remove" data-puzzle-action="" data-blu-remove="" disabled={!playing || !canRemove} onClick={remove}>
            Remove
          </LookButton>
          <LookButton className="blue-check" data-puzzle-action="" data-blu-check="" disabled={!playing || (cubes === 0 && !kept)} onClick={check}>
            {kept ? "Done" : "Check"}
          </LookButton>
          <LookButton data-puzzle-action="" data-puzzle-icon="reset" data-blu-reset="" aria-label="Reset" disabled={!playing || cubes === 0} onClick={reset}>
            <LookIcon name="back" size={27} />
          </LookButton>
        </LookActions>
      </div>
    );
  return (
    <div className="blu-stage" data-stage-column="2" data-blu-stage="" data-level={deal.level ?? "normal"} data-blu-finish={finish?.kind ?? (won ? "win" : undefined)} data-blu-cubes={cubes} data-blu-checks={walk.checks}>
      <div ref={space} className="blu-space">
        {X ? (
          <BlueprintBoard
            X={X}
            deal={deal}
            heights={heights}
            atCheck={walk.atCheck}
            mode={mode}
            moves={walk.moves}
            lamp={walk.lamp}
            lampFree={lampFree}
            sel={playing ? sel : null}
            drop={drop && dropK < 1 ? { c: drop.c, k: dropK } : null}
            glow={glow}
            three
            arena
            onPick={playing ? pick : undefined}
            onLamp={playing ? light : undefined}
          />
        ) : null}
      </div>
      <div className="blu-dock" data-blu-dock="" data-game-controls="buttons">
        <span className="sr-only" role="status">
          {status}
        </span>
        <Button variant="secondary" size={50} className="blu-btn" data-blu-undo="" disabled={!playing || hist.length === 0} onClick={undo}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 5 3 9l4 4M3.5 9H12a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <CostLabel word="Undo" cost="free" />
        </Button>
        <Button variant="secondary" size={50} className="blu-btn" data-blu-remove="" disabled={!playing || !canRemove} onClick={remove}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10h12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          Remove
        </Button>
        <Button variant="gold" size={50} className="blu-check" data-blu-check="" data-glow={stale ? "" : undefined} disabled={!playing || cubes === 0} onClick={check}>
          Check
        </Button>
      </div>
    </div>
  );
}

/* ================================ The intro picture ================================ */

/** A fixed Normal-sized deal for the round intro: the goal's shadows from this stack, a part-built stack under them. */
const INTRO_STACK = [0, 2, 0, 1, 1, 3, 0, 0, 0, 1, 1, 0, 2, 0, 0, 1];
const INTRO_MINE = [0, 2, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];

function BlueprintIntroExample() {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 320);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const deal = useMemo(() => {
    const s = blueprintShadows(INTRO_STACK, 4);
    return { n: 4, hm: 3, views: 3 as const, front: s.front, side: s.side, top: s.top };
  }, []);
  const X = useMemo(() => (w > 0 ? blueprintLayout(4, 3, 3, w, Math.round(Math.min(380, Math.max(300, w * 1.0)))) : null), [w]);
  return (
    <div ref={el} className="blu-example" data-blu-example="">
      {X ? <BlueprintBoard X={X} deal={deal} heights={INTRO_MINE} atCheck={null} mode="none" lamp={null} lampFree sel={5} three={false} /> : null}
    </div>
  );
}

/* ================================ The reveal ================================ */

/** A par stack inside the player's matching stack, if trimming top cubes reaches one (the reveal's spare cubes). */
function trimToPar(p: BlueprintPuzzleData, mine: readonly number[]): number[] | null {
  const M = mine.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let c = M.length - 1; c >= 0; c--) {
      if (M[c]! <= 0) continue;
      M[c]!--;
      if (blueprintMatches(M, p).every(Boolean)) changed = true;
      else M[c]!++;
    }
  }
  return M.reduce((a, b) => a + b, 0) === p.par ? M : null;
}

function BlueprintReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = blueprintDealOf(stored);
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.floor(d.clientWidth) || 340);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const rp = useMemo(() => {
    if (!deal) return null;
    const limit = blueprintTimeLimitMs(deal);
    return replayBlueprint(deal, decodeBlueprintLog(myAnswer ?? "", deal, limit).events);
  }, [deal, myAnswer]);
  const shown = useMemo(() => {
    if (!deal || !rp) return null;
    if (rp.finished) {
      const base = trimToPar(deal, rp.heights);
      if (base) return { heights: rp.heights, spare: rp.heights.map((h, i) => h - base[i]!) };
      return { heights: rp.heights, spare: null };
    }
    return { heights: deal.stack ?? rp.heights, spare: null };
  }, [deal, rp]);
  const X = useMemo(() => (deal && w > 0 ? blueprintLayout(deal.n, deal.hm, deal.views, w, Math.round(Math.min(440, Math.max(320, w * 1.05)))) : null), [deal, w]);
  // The December 2026 look's rounds show their own board, front to the viewer.
  const lookX = useMemo(() => (deal && blueprintCheckedRules(deal) && w > 0 ? blueLayout(deal.n, deal.hm, deal.views, w, Math.round(Math.min(440, Math.max(320, w * 1.05)))) : null), [deal, w]);
  if (!deal || !rp || !shown) return null;
  const cubes = rp.heights.reduce((a, b) => a + b, 0);
  const secs = rp.finishMs != null ? Math.round(rp.finishMs / 1000) : null;
  const spareN = shown.spare?.reduce((a, b) => a + b, 0) ?? 0;
  return (
    <>
      <RevealNumbers
        testId="blueprint"
        items={[
          { id: "cubes", label: rp.finished ? "Matched with" : "Cubes", value: `${cubes}`, tone: rp.finished ? "gold" : "warn" },
          { id: "par", label: "Par", value: deal.par, ...(rp.finished && cubes <= deal.par ? { tone: "good" as const } : {}) },
          { id: "checks", label: "Checks", value: `${rp.checks.length}${rp.missed && !blueprintKeepsRules(deal) ? ` · ${rp.missed} missed` : ""}` },
          secs !== null ? { id: "time", label: blueprintKeepsRules(deal) ? "First match" : "Time", value: `${secs} s` } : null,
        ]}
      />
      <RevealPanel title={rp.finished ? "Your stack" : "A par stack"} testId="blueprint">
        <div ref={el} className="blu-reveal-board" data-blu-reveal="">
          {lookX ? (
            <BlueBoard X={lookX} deal={{ ...deal, live: false }} heights={shown.heights} atCheck={shown.heights} stale={false} lamp={null} lamps={false} picked={null} spare={spareN > 0 ? shown.spare : null} turn={0} />
          ) : X ? <BlueprintBoard X={X} deal={deal} heights={shown.heights} atCheck={shown.heights} mode="reveal" lamp={rp.lamp} lampFree={false} sel={null} spare={spareN > 0 ? shown.spare : null} three={false} /> : null}
        </div>
        <RevealCaption>{`${deal.n} × ${deal.n} base · par ${deal.par} cubes${spareN > 0 ? ` · ${spareN} spare` : ""} · same shadows for everyone`}</RevealCaption>
      </RevealPanel>
    </>
  );
}

/** Stage 12's shared finish: the cubes against par on a match, else the shadows matched, from the server's replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = blueprintDealOf(puzzle);
  if (!deal) return null;
  const rp = replayBlueprint(deal, decodeBlueprintLog(answer ?? "", deal, blueprintTimeLimitMs(deal)).events);
  const cubes = rp.heights.reduce((a, b) => a + b, 0);
  if (rp.finished) {
    const over = cubes - deal.par;
    return { text: over <= 0 ? `${cubes} cubes, on par` : `${cubes} cubes, ${over} over par` };
  }
  const m = blueprintMatches(rp.heights, deal).filter(Boolean).length;
  return count(cubes > 0 ? m : 0, deal.views, "shadows", { one: "shadow" });
}

export const blueprintPuzzle: PuzzleDefinition = {
  key: "blueprint",
  name: gameDisplayName("blueprint"),
  category: "pattern",
  // Normal's clock; each stored deal carries its level's (`timeLimitMs`, blueprintLevels.ts).
  timeLimitMs: 90_000,
  revealMs: 6_000,
  generate: () => {
    const s = blueprintShadows(INTRO_STACK, 4);
    const par = blueprintFewest(s.front, s.side, s.top, 4)?.count ?? INTRO_STACK.reduce((a, b) => a + b, 0);
    return { type: "blueprint", blueprintRev: 1, n: 4, hm: 3, views: 3, live: false, lamp: true, timeLimitMs: 120_000, fullByMs: 45_000, front: s.front, side: s.side, top: s.top, par } satisfies BlueprintPuzzleData;
  },
  /** Graded from the move log on the server; the score is the server's. */
  check: () => false,
  revealHeading: "The par stack",
  IntroExample: BlueprintIntroExample,
  Stage: BlueprintStage,
  Reveal: BlueprintReveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: BLUEPRINT_FINISH_MS, outcome: clockOutcome, Box: BlueprintBox, line: blueprintLine, boxParts: ["Finish", "Speed", "Par"] }),
};

/** The definition's parts with its help words (blueprintText.ts), as the first half's checks read them. */
export const blueprintPuzzleParts = { ...blueprintPuzzle, instructions: blueprintInstructions() };

export { BlueprintStage, BlueprintReveal, BlueprintIntroExample };

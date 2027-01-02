import { ActionEdge } from "@/components/puzzles/ActionEdge";
/**
 * Night Shift's stage, reveal and intro example (shiftRev 1, Dec 2026), the first half: written, unregistered. Nothing
 * imports this file yet. The stage reads its stored puzzle through `nightshiftDealOf` (a guard), so it compiles without a
 * change to the PuzzleData union; `nightshiftPuzzleParts` is shaped for a PuzzleDefinition minus key, category and
 * generate, which the second half adds beside the registry entry (docs/arcade-standard/nightshift.md).
 *
 * Tap a tile to walk there (the shortest way round walls and crates, one tile a beat); tap your own tile to stop. Arrow
 * keys or WASD step one tile on a computer.
 */
import { useEffect, useMemo, useRef } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import {
  nightshiftGameFor, NS_CHECKPOINT_INTERVAL, NS_COLS, NS_INPUT_GO, NS_ROWS, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, nsCheckpoint, nsCol, nsOracleTap, nsRow, nsTile, T_FLOOR,
  type NsState,
} from "@/lib/arcade/nightshift";
import {
  drawNightshift, NS_BG, NS_WORLD_H, NS_WORLD_W, nightshiftArtGame, nightshiftEndHoldMs, nsNewView, nsTileAtView,
} from "@/lib/arcade/nightshift.renderer";
import { NIGHTSHIFT_LOSS_MS, NIGHTSHIFT_WIN_MS, nightshiftOutcome } from "@/lib/arcade/nightshift2End.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { nightshiftSounds } from "@/lib/fx/gameSounds";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { NS_FLOORS as NS_FLOOR_COUNT, SHIFT_REV_DEALT, SHIFT_REV_HEIST } from "@/lib/arcade/nightshift";
import { encodeNightshiftRun, nightshiftDealOf, nightshiftTimeMs, replayNightshiftRun } from "@/lib/duel/nightshift";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { NightshiftBox } from "./boxes/nightshiftBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { NightshiftPuzzleData } from "@/lib/duel/nightshift";

export const NIGHTSHIFT_NAME = "Night Shift";
/** How far off an open tile a tap may land and still mean it (world units: about a third of a tile). */
const NS_TAP_SLACK = 12;

/** The intro still's seed and tick: the oracle part-way across the first floor. */
export const NS_STILL_SEED = 11;
export const NS_STILL_TICKS = 120;

const stillState = (): NsState => {
  const game = nightshiftGameFor("normal", SHIFT_REV_DEALT);
  let s = game.init(NS_STILL_SEED);
  while (s.tick < NS_STILL_TICKS) s = game.step(s, nsOracleTap(s));
  return s;
};

function NightshiftIntroExample() {
  const still = useMemo(stillState, []);
  return (
    <ActionStill
      game="nightshift"
      width={390}
      height={792}
      draw={(ctx, size) => drawNightshift(ctx, still, size)}
      caption="Keep out of the light: take the gold, then reach the exit."
    />
  );
}

const KEY_STEP: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

function NightshiftStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = nightshiftDealOf(puzzle);
  const level = puzzleLevel(data);
  const rev = data?.shiftRev ?? SHIFT_REV_DEALT;
  const view = useMemo(() => nsNewView(), []);
  const latest = useRef<NsState | null>(null);
  const game = useMemo(() => {
    const art = nightshiftArtGame(level, view, rev);
    return {
      ...art,
      draw: (ctx: CanvasRenderingContext2D, state: NsState, size: { width: number; height: number }) => {
        latest.current = state;
        // Development builds only: the comparison shots (scripts/shots/nightshift-compare.ts) read the drawn state.
        if (import.meta.env?.DEV && typeof window !== "undefined") (window as unknown as { __duelzNightshiftState?: NsState }).__duelzNightshiftState = state;
        art.draw(ctx, state, size);
      },
    };
  }, [level, rev, view]);
  // The buzzer's finish is the world's own (dawn, the torches off, the gold (rev 1: the battery) blinking by the shut exit): the shared
  // "At the buzzer" overlay steps aside for it.
  const claimed = useRef(false);
  useEffect(() => {
    claimed.current = false;
  }, [data?.seed]);
  // A tap lands on the tile drawn under it: the stage maps taps to the 390 × 720 world; the view is drawn at the slot's
  // own shape through the camera (a pure function of the state and the size).
  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind !== "down") return null;
    const state = latest.current;
    const size = view.size;
    if (!state || !size) return null;
    const at = (px: number, py: number) => nsTileAtView(state, size, (px * size.width) / NS_WORLD_W, (py * size.height) / NS_WORLD_H, view.fx);
    let t = at(x, y);
    // A tap a little inside a wall means the open tile beside it (2 Jan 2027: it was thrown away).
    const open = (tile: typeof t) => tile !== null && state.floors[state.fi]?.grid[nsTile(tile.col, tile.row)] === T_FLOOR;
    for (let r = 6; r <= NS_TAP_SLACK && !open(t); r += 6) for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0]] as const) if (!open(t) && open(at(x + dx, y + dy))) t = at(x + dx, y + dy);
    return t ? { k: NS_INPUT_GO, a: t.col, b: t.row, c: 0 } : null;
  };
  const endHoldMs = (state: NsState) => {
    const ms = nightshiftEndHoldMs(state);
    if (ms && state.fi < NS_FLOOR_COUNT && !claimed.current) {
      claimed.current = true;
      claimFinishMoment("nightshift", ms);
    }
    return ms;
  };
  return (
    <ArcadeCanvasStage
      diagKey="nightshift"
      label={`${NIGHTSHIFT_NAME}: tap a tile to walk there; stay out of the light`}
      background={NS_BG}
      fitWorld
      // The floor fills the play space edge to edge, down to the controls: drawn at the slot's own shape.
      fillSlot
      overlay={(data?.shiftRev ?? 1) >= SHIFT_REV_HEIST ? <ActionEdge /> : null}
      renderAtCanvasSize
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={NS_WORLD_W}
      worldH={NS_WORLD_H}
      game={game}
      endHoldMs={endHoldMs}
      sounds={nightshiftSounds}
      checkpoint={nsCheckpoint}
      interval={NS_CHECKPOINT_INTERVAL}
      encodeRun={encodeNightshiftRun}
      discrete
      inputKind={NS_INPUT_GO}
      pointer={pointer}
      keys={(kind, key, send, state, event) => {
        const d = KEY_STEP[key];
        if (!d) return false;
        if (kind === "down" && !event.repeat) {
          const col = Math.max(0, Math.min(NS_COLS - 1, nsCol(state.pos) + d[0]));
          const row = Math.max(0, Math.min(NS_ROWS - 1, nsRow(state.pos) + d[1]));
          send({ k: NS_INPUT_GO, a: col, b: row, c: 0 });
        }
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

function NightshiftReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = nightshiftDealOf(puzzle);
  if (!data) return null;
  const r = replayNightshiftRun(data.seed, myAnswer ?? "", puzzleLevel(data), undefined, data.shiftRev);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto px-3" data-nightshift-reveal="">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {`${r.floors} of 3 floors · ${r.seen ? `seen ${r.seen} time${r.seen === 1 ? "" : "s"}` : "never seen"}`}
      </p>
      {r.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground" data-nightshift-part={part.key}>{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same floors, same guards, for everyone</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("nightshift"), category and generate (the server's
 * `generateNightshift(roomSeed, level)` in nightshiftDeal.server.ts), which the second half adds beside the registry entry.
 */
export const nightshiftPuzzleParts = {
  name: NIGHTSHIFT_NAME,
  timeLimitMs: nightshiftTimeMs("normal"),
  revealMs: 6_000,
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Take the gold from three floors and reach the van.",
    how: [
      { action: "Tap a tile", detail: "to walk there; you go round walls and crates. Tap yourself to stop." },
      { action: "Keep out of the light.", detail: "Being spotted sends you back to the floor’s entrance without its gold." },
      { action: "Step on the gold", detail: "to take it: the exit unlocks, shutters move and security lights come on." },
      { action: "Guards, cameras and lights keep fixed patterns:", detail: "watch them, then go. The entrance is always safe.", helpOnly: true },
      { action: "Same floors, same security,", detail: "for everyone.", helpOnly: true },
    ],
    score: `Gold and escapes: up to 90 (10 a bar, 20 an escape). Speed: up to 60 for getting out of all three. Unseen: ${NS_UNSEEN_FLOOR} a floor, ${NS_UNSEEN_ALL} more for a perfect heist. Total 200.`,
  } satisfies PuzzleInstructions,
  IntroExample: NightshiftIntroExample,
  Stage: NightshiftStage,
  Reveal: NightshiftReveal,
  roundEnd: arcadeRoundEnd<NsState>({
    // An older deal ends as it did.
    outcome: (s) => (s.rev >= SHIFT_REV_HEIST ? nightshiftOutcome(s) : null),
    finishMs: { win: NIGHTSHIFT_WIN_MS, loss: NIGHTSHIFT_LOSS_MS },
    Box: NightshiftBox,
  }),
};

export const nightshiftPuzzle: PuzzleDefinition = {
  key: "nightshift",
  category: "arcade",
  ...nightshiftPuzzleParts,
  name: gameDisplayName("nightshift"),
  // The intro example: the first Normal proved deal written out (NIGHTSHIFT_V2_DEAL.normal[0], nightshiftDealV2.server.ts).
  generate: () => ({ type: "nightshift", seed: 1348097395, shiftRev: SHIFT_REV_DEALT, timeLimitMs: nightshiftTimeMs("normal") }) satisfies NightshiftPuzzleData,
};

export { NightshiftStage, NightshiftReveal, NightshiftIntroExample };

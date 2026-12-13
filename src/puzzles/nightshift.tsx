/**
 * Night Shift's stage, reveal and intro example (shiftRev 1, Dec 2026), the first half: written, unregistered. Nothing
 * imports this file yet. The stage reads its stored puzzle through `nightshiftDealOf` (a guard), so it compiles without a
 * change to the PuzzleData union; `nightshiftPuzzleParts` is shaped for a PuzzleDefinition minus key, category and
 * generate, which the second half adds beside the registry entry (docs/arcade-standard/nightshift.md).
 *
 * Tap a tile to walk there (the shortest way round walls and crates, one tile a beat); tap your own tile to stop. Arrow
 * keys or WASD step one tile on a computer.
 */
import { useMemo } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import {
  NS_CHECKPOINT_INTERVAL, NS_COLS, NS_INPUT_GO, NS_ROWS, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, nsCheckpoint, nsCol, nsOracleTap, nsRow,
  type NsState,
} from "@/lib/arcade/nightshift";
import { NS_BG, NS_WORLD_H, NS_WORLD_W, nightshiftArtGame, nsTileAt } from "@/lib/arcade/nightshift.renderer";
import { encodeNightshiftRun, nightshiftDealOf, nightshiftTimeMs, replayNightshiftRun } from "@/lib/duel/nightshift";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const NIGHTSHIFT_NAME = "Night Shift";

/** The intro still's seed and tick: the oracle part-way across the first floor. */
export const NS_STILL_SEED = 11;
export const NS_STILL_TICKS = 200;

function NightshiftIntroExample() {
  return (
    <ArtStill
      game={nightshiftArtGame("normal")}
      worldW={NS_WORLD_W}
      worldH={NS_WORLD_H}
      seed={NS_STILL_SEED}
      ticks={NS_STILL_TICKS}
      input={(state: NsState) => nsOracleTap(state)}
      caption="Keep out of the torch light: grab the battery, then reach the exit."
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
  const game = useMemo(() => nightshiftArtGame(level), [level]);
  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind !== "down") return null;
    const t = nsTileAt(x, y);
    return t ? { k: NS_INPUT_GO, a: t.col, b: t.row, c: 0 } : null;
  };
  return (
    <ArcadeCanvasStage
      diagKey="nightshift"
      label={`${NIGHTSHIFT_NAME}: tap a tile to walk there; stay out of the guards' torch light`}
      background={NS_BG}
      fitWorld
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={NS_WORLD_W}
      worldH={NS_WORLD_H}
      game={game}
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
  const r = replayNightshiftRun(data.seed, myAnswer ?? "", puzzleLevel(data));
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
    goal: "Sneak through three floors: grab each floor’s battery and reach its exit unseen.",
    how: [
      { action: "Tap a tile", detail: "to walk there; you go round walls and crates. Tap yourself to stop." },
      { action: "Keep out of the torch light.", detail: "A guard who sees you sends you back to the floor’s start." },
      { action: "Grab the battery,", detail: "then the exit opens. Three floors." },
      { action: "Guards walk fixed routes:", detail: "watch them, then go. The start is always safe.", helpOnly: true },
      { action: "Same floors, same guards,", detail: "for everyone.", helpOnly: true },
    ],
    score: `Floors: up to 90. Time: up to 60 for clearing all three. Unseen: ${NS_UNSEEN_FLOOR} a floor, ${NS_UNSEEN_ALL} more for all three. Total 200.`,
  } satisfies PuzzleInstructions,
  IntroExample: NightshiftIntroExample,
  Stage: NightshiftStage,
  Reveal: NightshiftReveal,
};

export { NightshiftStage, NightshiftReveal, NightshiftIntroExample };

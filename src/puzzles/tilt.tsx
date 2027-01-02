import { directionOf, heldHorizontal } from "@/lib/desktop";
import { FrameStill } from "@/components/puzzles/FrameStill";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { tiltArenaSceneFor, tiltArtGameFor, tiltShowsFinish, WALNUT_TABLE_EDGE, TILT_LEAN_FINISH_MS, TILT_PAD_CX, TILT_PAD_CY, TILT_PAD_R, TILT_PAD_REACH } from "@/lib/arcade/tiltArt.renderer";
import { tableStageGame, tiltBench, tiltDusk, TILT_BENCH, TILT_FINISH_MS } from "@/lib/arcade/tiltTable.renderer";
import { tableStage, tableView } from "@/lib/arcade/tiltTable";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { tiltSounds } from "@/lib/fx/gameSounds";
import { useMemo, useRef } from "react";

import {
  tiltCheckpoint,
  TILT_BG,
  TILT_CHECKPOINT_INTERVAL,
  TILT_GOLD,
  TILT_RED,
  TILT_REV_BIG,
  TILT_REV_THREE,
  TILT_REV_LEAN,
  TILT_REV_PLATES,
  TILT_INPUT_LEAN,
  TILT_LEAN_R,
  TILT_REV_STD,
  TILT_TEAL,
  TILT_WORLD_W,
  tiltWorldHFor,
  type TiltState,
} from "@/lib/arcade/tilt";
import { TILT_REV_TIMED } from "@/lib/arcade/tiltPlates";
import { encodeTiltRun, replayTiltRun } from "@/lib/duel/tilt";
import { TILT_TIME_MS, type TiltPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { strategyArtVersion } from "@/lib/arcade/strategyArt";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";

import { TiltBox, TILT_BOX_PARTS } from "./tiltBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** Fixed intro still: a tilted disc maze, the ball rolling toward the teal exit. */
function IntroExample() {
  // The Strategy overhaul (15 Nov 2026): a real frame of today's game (scripts/shots/strategy-stills.ts).
  return <FrameStill type="tilt" ratio={1.8643} caption="Lean the table so each marble rolls into its own cup." />;
}

/** The stamps before the walnut table draw their scene once. */
const noKey = () => 0;
/** The bench is painted again when its art arrives and when the stage's size is known. */
const benchKey = () => `${strategyArtVersion()}|${Math.round(tableStage.height)}`;

/** Desktop keys: px a tick of the virtual finger (a steady finger drag). */
const TILT_KEY_PX = 4;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: TiltPuzzleData | null = puzzle.type === "tilt" ? puzzle : null;
  const touch = useRef(0);
  // Desktop keys: ←/→ (A/D) drag a virtual finger 4 px a tick; a new hold starts a new touch, as a finger does.
  const held = useRef(heldHorizontal());
  const pad = useRef<{ x: number } | null>(null);
  // tiltRev 14 (the Strategy redesign build): the pad leans the disc. A touch that starts on the pad (or near it) leans
  // from the pad's centre; one anywhere else leans from where it went down. Letting go levels the disc.
  const lean = data?.tiltRev === TILT_REV_LEAN || data?.tiltRev === TILT_REV_PLATES || data?.tiltRev === TILT_REV_TIMED;
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const keysHeld = useRef(new Set<string>());
  const keyLean = useRef<string>("");
  const leanPayload = (dx: number, dy: number) => {
    const s = TILT_LEAN_R / TILT_PAD_REACH;
    let lx = Math.round(dx * s);
    let ly = Math.round(dy * s);
    const d = Math.hypot(lx, ly);
    if (d > TILT_LEAN_R) {
      lx = Math.round((lx * TILT_LEAN_R) / d);
      ly = Math.round((ly * TILT_LEAN_R) / d);
    }
    return { k: TILT_INPUT_LEAN, a: lx + TILT_LEAN_R, b: ly + TILT_LEAN_R, c: 0 };
  };
  // tiltRev 15: the signed walnut table (Dec 2026), filling the slot with its pad on the bench below it.
  const table = data?.tiltRev === TILT_REV_PLATES || data?.tiltRev === TILT_REV_TIMED;
  // A computer's slot is wider than the world, so there the world keeps its own shape (its HUD band sizes it: hudBands.ts).
  const { arena } = useArenaMount();
  const roundEnd = useRoundEnd("tilt");
  const game = useMemo(() => {
    const art = tiltArtGameFor(data?.tiltRev, data?.level);
    return table ? tableStageGame(art, tableStage) : art;
  }, [data?.tiltRev, data?.level, table]);
  /** A touch on the table's stage, in the pad's own units: the thumb leans as far for the same distance as it always has. */
  const tableLean = (kind: "down" | "move", x: number, y: number) => {
    const { width, height } = tableStage;
    if (!width) return null;
    const at = { x: (x * width) / TILT_WORLD_W, y: (y * height) / worldH };
    const { pad } = tableView(width, height);
    if (kind === "down") anchor.current = Math.hypot(at.x - pad.x, at.y - pad.y) <= pad.r * 1.6 ? pad : at;
    const from = anchor.current ?? at, world = Math.min(width / TILT_WORLD_W, height / worldH);
    return leanPayload((at.x - from.x) / world, (at.y - from.y) / world);
  };
  const worldH = tiltWorldHFor(data?.tiltRev);
  return (
    <ArcadeCanvasStage
      fingers="next"
      diagKey="tilt"
      label={gameDisplayName("tilt")}
      // The board's oak (tiltRev 12: its walnut), so the sub-pixel sliver at the centred world's edges is wood, not a dark line (17 Oct 2026).
      background={table ? TILT_BENCH : data?.tiltRev === TILT_REV_THREE || data?.tiltRev === TILT_REV_BIG ? WALNUT_TABLE_EDGE : "#9A7347"}
      fitWorld
      centreWorld
      fillSlot={table && !arena}
      wholeSlot={table}
      scene={table ? tiltBench : tiltArenaSceneFor(data?.tiltRev)}
      {...(table && roundEnd ? { ambient: tiltDusk } : {})}
      sceneKey={table ? benchKey : noKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={TILT_WORLD_W}
      // tiltRev 8: the taller world (the bigger mazes drawn whole through a fixed camera since 27 Oct 2026).
      worldH={worldH}
      renderAtCanvasSize
      // The 3D engine's pilot (14 Dec 2026): today's stamp only, behind its switch (off by default; lib/three/gate.ts).
      // tiltRev 14 (the Strategy redesign build): the leaned table, on the same view.
      view3d={data?.tiltRev === TILT_REV_THREE || lean ? "tilt" : undefined}
      game={game}
      sounds={tiltSounds}
      checkpoint={tiltCheckpoint}
      interval={TILT_CHECKPOINT_INTERVAL}
      encodeRun={encodeTiltRun}
      // Stage 12 F5 (5 Dec 2026): a tiltRev 11+ run holds its submit while the finish plaque plays (display only).
      // tiltRev 14: the in-world finish then RUN BANKED (TILT_LEAN_FINISH_MS).
      endHoldMs={(state) => (lean && state.ended !== 0 ? TILT_LEAN_FINISH_MS : tiltShowsFinish(state) ? finishPlaqueHoldMs("tilt") : 0)}
      pointer={(kind, x, y) => {
        if (lean) {
          if (kind === "up") {
            anchor.current = null;
            return { k: TILT_INPUT_LEAN, a: TILT_LEAN_R, b: TILT_LEAN_R, c: 0 };
          }
          if (table) return tableLean(kind, x, y);
          if (kind === "down") anchor.current = Math.hypot(x - TILT_PAD_CX, y - TILT_PAD_CY) <= TILT_PAD_R * 1.6 ? { x: TILT_PAD_CX, y: TILT_PAD_CY } : { x, y };
          const at = anchor.current ?? { x, y };
          return leanPayload(x - at.x, y - at.y);
        }
        // c identifies the touch, so the sim knows a new drag is not a jump.
        if (kind === "down") touch.current = (touch.current + 1) % 256;
        return { a: x, b: 0, c: touch.current };
      }}
      tickInput={() => {
        if (lean) {
          // Desktop keys: the arrows (WASD) lean the disc fully that way; letting go levels it.
          const k = keysHeld.current;
          const dx = (k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0);
          const dy = (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0);
          const want = `${dx},${dy}`;
          if (want === keyLean.current) return null;
          keyLean.current = want;
          return leanPayload(dx * TILT_PAD_REACH, dy * TILT_PAD_REACH);
        }
        const dir = held.current.dir();
        if (dir === 0) {
          pad.current = null;
          return null;
        }
        if (!pad.current || pad.current.x + dir * TILT_KEY_PX < 0 || pad.current.x + dir * TILT_KEY_PX > TILT_WORLD_W) {
          // Lift and put the finger down again in the middle (the sim's own re-anchor, no turn).
          touch.current = (touch.current + 1) % 256;
          pad.current = { x: TILT_WORLD_W / 2 };
        } else pad.current.x += dir * TILT_KEY_PX;
        return { a: pad.current.x, b: 0, c: touch.current };
      }}
      keys={(kind, key) => {
        if (lean) {
          const d = directionOf(key);
          if (!d) return false;
          if (kind === "down") keysHeld.current.add(d);
          else keysHeld.current.delete(d);
          return true;
        }
        return held.current.key(kind, key);
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function tiltLine(r: { mazes: number; survived: boolean; survivedSeconds: number }): string {
  const head = `${r.mazes} ${r.mazes === 1 ? "maze" : "mazes"} completed`;
  return r.survived ? `${head} · survived` : `${head} · dark hole at ${r.survivedSeconds.toFixed(1)}s`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "tilt") return null;
  const result = replayTiltRun(puzzle.seed, myAnswer ?? "", puzzle.tiltRev, puzzle.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {tiltLine(result)}
      </p>
      {result.totalStars > 0 && (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.stars} / {result.totalStars} bonus stars
          {result.totalQuick > 0 ? ` · ${result.quickStars} / ${result.totalQuick} quick stars` : ""}
        </p>
      )}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same mazes for everyone</p>
    </div>
  );
}

/** The box's signed line: the mazes cleared out of those dealt, both stored. */
function mazeLine({ extra }: StoredRun): string | null {
  const done = extra["mazes"], all = extra["totalMazes"];
  if (typeof done !== "number" || typeof all !== "number") return null;
  return done >= all ? `All ${all} mazes cleared.` : `${done} of ${all} mazes cleared.`;
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const tiltPuzzle: PuzzleDefinition = {
  key: "tilt",
  name: gameDisplayName("tilt"),
  category: "arcade",
  timeLimitMs: TILT_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "tilt", seed: 1, tiltRev: TILT_REV_STD }) satisfies TiltPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  roundEnd: arcadeRoundEnd<TiltState>({
    // The page's own reading: every maze done before the clock runs out. An older deal keeps its own end.
    outcome: (state) => (!state.plate ? null : state.mazes >= state.list.length ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: TILT_FINISH_MS,
    line: mazeLine,
    Box: TiltBox,
    boxParts: TILT_BOX_PARTS,
  }),
  IntroExample,
  Stage,
  Reveal,
};

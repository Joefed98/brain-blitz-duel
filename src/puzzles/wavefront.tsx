import { useMemo, useRef } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { heldHorizontal } from "@/lib/desktop";
import { wavefrontFill } from "@/lib/arcade/arenaFills.renderer";
import { fleetSides } from "@/lib/arcade/signedSides.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  type WavState,
  wavCheckpoint,
  WAV_BG,
  WAV_CHECKPOINT_INTERVAL,
  WAV_REV_CHARGE,
  WAV_REV_RETRO,
  WAV_V14_HOLD,
  WAV_V14_LIFT,
  wavefrontWorldHFor,
  WAV_WORLD_W,
} from "@/lib/arcade/wavefront";
import { WAV_REV_DEALT, WAV_REV_FLEET, wavFleet } from "@/lib/arcade/wavefrontFleet";
import { encodeWavefrontRun, replayWavefrontRun } from "@/lib/duel/wavefront";
import { WAVEFRONT_TIME_MS, type WavefrontPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { wavefrontArtGameFor } from "@/lib/arcade/wavefront.renderer";
import { wavefrontOutcome, WAVEFRONT_FINISH_MS } from "@/lib/arcade/wavefrontSigned.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { WavefrontBox } from "@/components/roundEnd/retro/WavefrontBox";
import { wavefrontBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { wavefrontSounds } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/**
 * The intro still (3 Nov 2026): the dealt revision's own art a few seconds into a fixed seed's run, so the intro shows
 * the real ships rather than placeholder shapes.
 */
function IntroExample() {
  return (
    <ArtStill
      game={wavefrontArtGameFor(WAV_REV_DEALT)}
      worldW={WAV_WORLD_W}
      worldH={wavefrontWorldHFor(WAV_REV_DEALT)}
      ticks={150}
      input={null}
      caption="Your ship fires on its own. Hold a second and lift: a heavy blast, and shots beside you turn back."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: WavefrontPuzzleData | null = puzzle.type === "wavefront" ? puzzle : null;
  // wavRev 6: the taller world; drags start in the bottom quarter of the stored revision's world.
  const worldH = wavefrontWorldHFor(data?.wavRev);
  const level = puzzleLevel(data);
  const game = useMemo(() => wavefrontArtGameFor(data?.wavRev, level), [data?.wavRev, level]);
  const held = useRef(heldHorizontal());
  /** Space as a finger: the hold and the lift still to be played, one a tick. */
  const space = useRef<{ down: boolean; due: number[] }>({ down: false, due: [] });
  return (
    <ArcadeCanvasStage
      diagKey="wavefront"
      scene={wavFleet(data?.wavRev) ? fleetSides : wavefrontFill}
      label={gameDisplayName("wavefront")}
      background={WAV_BG}
      fitWorld
      portraitFill={(data?.wavRev ?? 0) >= WAV_REV_RETRO}
      fillSlot={(data?.wavRev ?? 0) >= WAV_REV_RETRO}
      renderAtCanvasSize={(data?.wavRev ?? 0) >= WAV_REV_RETRO}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={WAV_WORLD_W}
      worldH={worldH}
      game={game}
      sounds={wavefrontSounds}
      checkpoint={wavCheckpoint}
      interval={WAV_CHECKPOINT_INTERVAL}
      encodeRun={encodeWavefrontRun}
      // Stage 3 of the Retro overhaul: the boss's staged explosion plays out before the run is sent; stage 12 F4: every
      // other end holds for the RUN BANKED marquee (display only).
      // wavRev 19: its signed finish, then RUN BANKED.
      endHoldMs={(state) => state.fleet ? signedEndHoldMs(wavefrontOutcome(state), WAVEFRONT_FINISH_MS) : retroFinishHoldMs("wavefront") + ((data?.wavRev ?? 0) >= WAV_REV_RETRO ? 1050 : 0)}
      pointer={(kind, x) => {
        // A thumb that lands above the drag zone plays too (2 Jan 2027): it was ignored for its whole drag, lift and all.
        // wavRev 14: the touch starts the charged shot's hold and the lift ends it (a lift after 1 s fires the blast).
        const charged = (data?.wavRev ?? 0) >= WAV_REV_CHARGE;
        return { a: x, b: 0, c: charged && kind === "down" ? WAV_V14_HOLD : charged && kind === "up" ? WAV_V14_LIFT : 0 };
      }}
      // Desktop keys: ←/→ (A/D) slide the aim, the same absolute x a drag sets, 6 px a tick.
      tickInput={(state) => {
        const dir = held.current.dir();
        const c = space.current.due.shift() ?? 0;
        if (dir === 0 && c === 0) return null;
        const x = Math.max(0, Math.min(WAV_WORLD_W, state.aimX + dir * 6));
        return { a: x, b: 0, c };
      }}
      keys={(kind, key) => {
        if (key !== " " || (data?.wavRev ?? 0) < WAV_REV_FLEET) return held.current.key(kind, key);
        const down = kind === "down";
        if (down !== space.current.down) space.current = { down, due: [...space.current.due, down ? WAV_V14_HOLD : WAV_V14_LIFT] };
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function wavefrontLine(r: {
  wave: number;
  shapesDown: number;
  saucers: number;
  survived: boolean;
  endedSeconds: number;
  bossKilled?: number;
}): string {
  if (r.bossKilled) return `Boss destroyed at ${r.endedSeconds.toFixed(1)}s · ${r.shapesDown} ships · ${r.saucers} saucer${r.saucers === 1 ? "" : "s"}`;
  const head = `Wave ${r.wave} · ${r.shapesDown} ship${r.shapesDown === 1 ? "" : "s"} · ${r.saucers} saucer${r.saucers === 1 ? "" : "s"}`;
  return r.survived ? `${head} · survived` : `${head} · destroyed at ${r.endedSeconds.toFixed(1)}s`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "wavefront") return null;
  const result = replayWavefrontRun(puzzle.seed, myAnswer ?? "", puzzle.wavRev, puzzleLevel(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {wavefrontLine(result)}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.wavesCleared} wave{result.wavesCleared === 1 ? "" : "s"} cleared · {result.armourHits} armour
        hit{result.armourHits === 1 ? "" : "s"}
        {puzzle.wavRev && !result.state.fleet ? ` · boss ${result.bossHits} hit${result.bossHits === 1 ? "" : "s"}` : ""} · same waves for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const wavefrontPuzzle: PuzzleDefinition = {
  key: "wavefront",
  name: gameDisplayName("wavefront"),
  category: "arcade",
  timeLimitMs: WAVEFRONT_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "wavefront", seed: 1, wavRev: WAV_REV_DEALT }) satisfies WavefrontPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<WavState>({
    outcome: (s) => (s.fleet ? wavefrontOutcome(s) : null),
    finishMs: WAVEFRONT_FINISH_MS,
    Box: WavefrontBox,
    boxParts: ["Waves", "Gunship", "Mothership", "Completion speed"],
    marquee: true,
    line: wavefrontBoxLine,
  }),
};

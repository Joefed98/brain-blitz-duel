import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";
import { flipAmbient } from "@/lib/arcade/arenaFills.renderer";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import { PROGRESS_MAX } from "@/lib/live/packet";
import { scoreInHeader } from "@/lib/rated/liveScore";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  flipCheckpoint,
  FLIP_BG,
  FLIP_CHECKPOINT_INTERVAL,
  FLIP_INPUT_TAP,
  FLIP_WORLD_W,
  flipWorldHFor,
  type FlipState,
} from "@/lib/arcade/flip";
import { encodeFlipRun, replayFlipRun } from "@/lib/duel/flip";
import { FLIP_RACE_TIME_MS, type FlipPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { flipArenaSceneFor, flipArtGameFor } from "@/lib/arcade/flipArt.renderer";
import { captainRunSheet } from "@/lib/arcade/captainRunSheet";
import { CAVE_TO, caveCourseShare, FLIP_REV_CAVE, FLIP_REV_STEADY, type CaveState } from "@/lib/arcade/flipCave";
import { flipCaveArtVersion, onFlipCaveArt, preloadFlipCaveArt } from "@/lib/arcade/flipCaveArt.renderer";
import { FLIP_FINISH_MS, flipOutcome } from "@/lib/arcade/flipFinish.renderer";
import { FlipBox } from "@/components/puzzles/boxes/FlipBox";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { flipSounds } from "@/lib/fx/gameSounds";
import { flipEndHoldMs } from "@/lib/arcade/flipFx";
import { flipRunTimeline } from "@/lib/duel/flipTimeline";
import { FlipRunPicture } from "@/components/puzzles/FlipRunPicture";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { FLIP_REV_RACE, isFrState } from "@/lib/arcade/flipRace";
import { replayFlipRaceRun } from "@/lib/duel/flipRace";
import { FlipRaceIntroExample, FlipRaceStage } from "./flipRace";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

const noArt = () => 0;
/** The cave's pictures: asked for at once; the number changes as they arrive, so a picture drawn once draws again. */
function useCaveArt(): number {
  useEffect(preloadFlipCaveArt, []);
  return useSyncExternalStore(onFlipCaveArt, flipCaveArtVersion, noArt);
}

/** The header's strip: his share of the cave, and nothing of which face he is on. */
const caveProgress = (state: unknown) => ({ gx: 0, gy: 0, pr: Math.round(caveCourseShare(state as CaveState) * PROGRESS_MAX) });

function Stage(props: PuzzleStageProps) {
  // flipRev 19 (1 Jan 2027, the lava sprint) plays on its own stage, flipRace.tsx; the older caves on the one here.
  return props.puzzle.type === "flip" && (props.puzzle.flipRev ?? 0) >= FLIP_REV_RACE ? <FlipRaceStage data={props.puzzle} stage={props} /> : <CaveStage {...props} />;
}

function CaveStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: FlipPuzzleData | null = puzzle.type === "flip" ? puzzle : null;
  // Levels (15 Nov 2026): the stored puzzle's level picks the level's course (Normal: none, as before).
  const start = useRef<{ x: number; y: number } | null>(null);
  // flipRev 18: a swipe names the wall it points at.
  const steady = (data?.flipRev ?? 0) >= FLIP_REV_STEADY;
  const game = flipArtGameFor(data?.flipRev, puzzleLevel(data));
  // flipRev 15 and 16: the four-sided cave (a swipe goes to the next wall round).
  const cave = (data?.flipRev ?? 0) >= 15;
  // Stage 12 N3: start loading Captain Joulz's run sheet with the stage, so the runner has it from the first frames.
  captainRunSheet();
  useCaveArt();
  // flipRev 16's cave draws no score of its own (the older courses' HUD has a SCORE chip), so the header does.
  const scoreless = (data?.flipRev ?? 0) >= FLIP_REV_CAVE;
  useEffect(() => (scoreless ? scoreInHeader() : undefined), [scoreless]);
  return (
    <ArcadeCanvasStage
      // flipRev 16 shows no other runners: where they are would give a gate’s way through away. Only how far along the cave
      // he is goes out, for the header's strip.
      view3d="flip"
      ghost={scoreless ? caveProgress : COURSE_GHOSTS.flip.read}
      diagKey="flip"
      label={gameDisplayName("flip")}
      background={FLIP_BG}
      fitWorld
      fillSlot={cave}
      overlay={cave ? <ActionEdge /> : null}
      renderAtCanvasSize={cave}
      scene={flipArenaSceneFor(data?.flipRev)}
      {...(cave ? {} : { ambient: flipAmbient })}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={FLIP_WORLD_W}
      worldH={flipWorldHFor(data?.flipRev)}
      game={game}
      sounds={flipSounds}
      endHoldMs={(state) => cave ? ACTION_HOLD : flipEndHoldMs(state as FlipState)}
      checkpoint={flipCheckpoint}
      interval={FLIP_CHECKPOINT_INTERVAL}
      encodeRun={encodeFlipRun}
      discrete
      inputKind={FLIP_INPUT_TAP}
      pointer={(kind, x, y) => {
        if (!cave) return kind === "down" ? { a: 0, b: 0, c: 0 } : null;
        if (kind === "down") {
          start.current = { x, y };
          return null;
        }
        if (start.current === null) return null;
        const dx = x - start.current.x;
        const dy = y - start.current.y;
        if (steady) {
          const far = Math.max(Math.abs(dx), Math.abs(dy)) >= 16;
          if (kind === "move" && !far) return null;
          start.current = null;
          if (!far) return { a: 0, b: 0, c: 0 };
          return { a: CAVE_TO + (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2), b: 0, c: 0 };
        }
        if (kind === "move" && Math.abs(dx) < 22) return null;
        start.current = null;
        return { a: Math.abs(dx) < 22 ? 0 : Math.sign(dx), b: 0, c: 0 };
      }}
      keys={(kind, key, send, _state, event) => {
        const wall = steady ? ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].indexOf(key) : -1;
        if (wall >= 0) {
          if (kind === "down" && !event.repeat) send({ a: CAVE_TO + wall, b: 0, c: 0 });
          return true;
        }
        if(cave && (key==="ArrowLeft" || key==="ArrowRight")){
          if(kind==="down"&&!event.repeat)send({a:key==="ArrowLeft"?-1:1,b:0,c:0});
          return true;
        }
        if (key !== " " && key !== "ArrowUp" && key !== "w") return false;
        if (kind === "down" && !event.repeat) send({ a: 0, b: 0, c: 0 });
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function flipLine(r: { survived: boolean; survivedSeconds: number }): string {
  return r.survived ? "Survived the minute" : `Survived ${r.survivedSeconds.toFixed(1)}s`;
}

/**
 * The arcade reveal's run picture (stage 2 of the Action overhaul, ArcadeReveal's GameRunPicture): the stored run replayed
 * with the real sim (flipRunTimeline) and drawn as one strip of the cave with the four numbers the score is made of.
 * Earlier revisions (no flow streak) draw nothing here and keep the reveal's tiles.
 */
function RunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const flip = puzzle.type === "flip" ? puzzle : null;
  const timeline = useMemo(() => (flip && (flip.flipRev ?? 0) < FLIP_REV_RACE ? flipRunTimeline(flip.seed, myAnswer, flip.flipRev, puzzleLevel(flip)) : null), [flip, myAnswer]);
  if (timeline) return (
    <div data-run-picture="flip" className="flex w-full shrink-0 justify-center animate-fade-in">
      <FlipRunPicture timeline={timeline} />
    </div>
  );
  if (flip && (flip.flipRev ?? 0) >= FLIP_REV_RACE) {
    const { state, way, raceSeconds, finished } = replayFlipRaceRun(flip.seed, myAnswer, puzzleLevel(flip), flip.best);
    return (
      <div className="text-center text-sm font-bold">
        <progress className="block w-full accent-primary" value={way} max={100} aria-label="Cave crossed" />
        {finished ? `Home in ${raceSeconds.toFixed(1)} s` : `${100 - way}% left`} · {state.hits} {state.hits === 1 ? "stumble" : "stumbles"}
      </div>
    );
  }
  return null;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const flip = puzzle.type === "flip" ? puzzle : null;
  // Stage 2 of the Action overhaul (15 Nov 2026): the flow revisions (flipRev 11–13) draw the run as a picture, replayed
  // from the stored log with the real sim; earlier revisions keep their lines.
  const timeline = useMemo(
    () => (flip && myAnswer && (flip.flipRev ?? 0) < FLIP_REV_RACE ? flipRunTimeline(flip.seed, myAnswer, flip.flipRev, puzzleLevel(flip)) : null),
    [flip, myAnswer],
  );
  if (!flip) return null;
  if ((flip.flipRev ?? 0) >= FLIP_REV_RACE) {
    // The sprint: what ran it, then how it ended.
    const { state: s, finished, raceSeconds, way } = replayFlipRaceRun(flip.seed, myAnswer ?? "", puzzleLevel(flip), flip.best);
    const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {[count(s.lates, "late leap"), count(s.smashes, "smash", "smashes"), count(s.slides, "slide")].map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        <p className="shrink-0 text-center text-sm text-muted-foreground">
          {finished ? `Home in ${raceSeconds.toFixed(1)} s` : `${way}% of the way`}, {count(s.hits, "stumble")} · same cave for everyone
        </p>
      </div>
    );
  }
  if (timeline) return <FlipRunPicture timeline={timeline} />;
  const result = replayFlipRun(flip.seed, myAnswer ?? "", flip.flipRev, puzzleLevel(flip));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {flipLine(result)}
      </p>
      {result.starsTotal > 0 ? (
        <p className="shrink-0 text-center font-mono text-base text-foreground">
          ★ {result.stars} / {result.starsTotal} stars
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same corridor for everyone</p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const flipPuzzle: PuzzleDefinition = {
  key: "flip",
  name: gameDisplayName("flip"),
  category: "arcade",
  // The sprint's clock (flipRev 19); an older deal carries no clock of its own and keeps its 60 seconds (FLIP_TIME_MS).
  timeLimitMs: FLIP_RACE_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "flip", seed: 2039765270, flipRev: FLIP_REV_RACE, best: 4303, timeLimitMs: FLIP_RACE_TIME_MS }) satisfies FlipPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample: FlipRaceIntroExample,
  Stage,
  Reveal,
  RunPicture,
  // The sprint (every round dealt now): home, or short of it when the clock runs out. The gates before it, as they ended; older caves keep their own end.
  roundEnd: arcadeRoundEnd<CaveState>({
    outcome: (state) => { const s: unknown = state; return isFrState(s) ? (s.done ? { result: "win" } : { result: "loss", cause: "clock" }) : flipOutcome(state); },
    // The sprint's own finishes are the same two lengths (FR_END_MS).
    finishMs: FLIP_FINISH_MS,
    line: ({ extra }) => (typeof extra["raceSeconds"] !== "number" ? null : extra["finished"] === true ? `Home in ${extra["raceSeconds"].toFixed(1)} s` : `${Number(extra["way"] ?? 0)}% of the way`),
    Box: FlipBox,
  }),
};

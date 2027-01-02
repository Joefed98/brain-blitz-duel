import { useEffect, useMemo, useRef } from "react";

// First: the stage loads the arcade effects table (arcadeFxGames.renderer) before alleyroll.renderer, which that table
// imports back through arenaFills → wavefront; the other way round ALLEYROLL_FX is read before it exists (a page that
// opens Ringer first, as practice's ?game= link does, stalled on "Making a puzzle").
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { SceneFoot } from "@/components/puzzles/SceneFoot";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  ALLEYROLL_REV_DEALT, ALLEYROLL_REV_RINGER, AR2_GOLD_Y, AR2_POCKETS, AR2_VMAX, AR2_VMIN, AR_BALLS, AR_CHECKPOINT_INTERVAL,
  AR_INPUT_ROLL, AR_RELEASE_MAX, AR_VMAX, AR_VMIN, AR_WAIT, arCheckpoint, arGoldX256, type ArState,
} from "@/lib/arcade/alleyroll";
import {
  AR_BG, AR_LANE_FAR, AR_WORLD_H, AR_WORLD_W, alleyRollArtGame, alleyRollScene, arNewView, drawAlleyRoll, ringerStill,
} from "@/lib/arcade/alleyroll.renderer";
import { arReleaseAt, ringer3SwipeInput, ringer5Power, ringer5Speed, ringer5SwipeInput, ringerSwipeInput } from "@/lib/arcade/alleyrollSwipe";
import { ALLEYROLL_REV_COMEBACK, ALLEYROLL_REV_FEEL, ALLEYROLL_REV_SUM, arBoardPoints, AR3_CALLED_POINTS, AR3_F_CALLED, ar3CalledCup, ar3Cups, ar3LevelOf, arInitV3, type Ar3State } from "@/lib/arcade/ringer3";
import { r3BarHeight, r3NewView, r3WorldCamera, ringer3ArtGame } from "@/lib/arcade/ringer3.renderer";
import { drawRingerLook, RINGER_LOOK_ART, RL_FINISH_MS, rlOutcome, rlResultLine, rlReleaseAt, rlSignedLook, rlWon } from "@/lib/arcade/ringerLook.renderer";
import { rl5Aim, rl5Charge, rl5Takes, rlFeel } from "@/lib/arcade/ringerFeel.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { RingerBox } from "@/components/puzzles/boxes/RingerBox";
import { arcadeRoundEnd, WIN_SCORE } from "@/lib/roundEnd/types";
import { r3LaneAt } from "@/lib/arcade/ringer3Layout";
import { puzzleLevel } from "@/lib/levels/levels";
import { encodeAlleyRollRun, replayAlleyRollRun } from "@/lib/duel/alleyroll";
import { ALLEYROLL_TIME_MS, type AlleyRollPuzzleData } from "@/lib/duel/types";
import { CardStill } from "@/components/puzzles/CardStill";
import { alleyRollSounds } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";


/** Ringer rev 3's world box for the pointer (the stage maps a touch to this box; the renderer fills the real slot). */
const R3_BOX_W = 390;
const R3_BOX_H = 792;

/** The signed look's pictures (public/sports/ringer/). */
const RINGER_ART = { game: "ringer", names: RINGER_LOOK_ART } as const;

/** The intro still (alleyRollRev 5): ball 3 waiting, two down (a gold cup and the tower's top), the ring turning. */
function introState(): ArState {
  const s = arInitV3(1, "normal", ALLEYROLL_REV_FEEL);
  const tick = 150;
  const cups = ar3Cups(s.r3, tick);
  const hit = cups[s.called]!;
  return {
    ...s,
    tick,
    acted: 1,
    called: ar3CalledCup(s.r3, 2),
    balls: [
      { release: 0, points: arBoardPoints(ALLEYROLL_REV_SUM, AR3_CALLED_POINTS), x: Math.round(hit.x / 256), y: Math.round(hit.y / 256), f: AR3_F_CALLED },
      { release: 0, points: arBoardPoints(ALLEYROLL_REV_SUM, 50), x: 0, y: 206 },
    ],
  } as ArState;
}

function IntroExample() {
  const view = useMemo(() => ({ ...r3NewView("normal", ALLEYROLL_REV_FEEL), release: -22 }), []);
  return (
    <CardStill
      width={R3_BOX_W}
      height={R3_BOX_H}
      art={RINGER_ART}
      draw={(ctx, size) => drawRingerLook(ctx, introState(), size, view)}
      caption="Swipe up the lane: where you start lines it up, a curve spins it, a faster swipe rolls further."
    />
  );
}

/** A swipe up starts once the finger has gone this far up from where it went down (world px). */
const SWIPE_START = 12;
/** The swipe's speed is read over its last this many ms (alleyRollRev 5: the steadiest fast stretch of a little more). */
const SPEED_MS = 140;
const SPEED_MS_5 = 220;

interface Gesture {
  /** Where the swipe started (its release point) and the trail for its speed. */
  x: number;
  y: number;
  swiping: boolean;
  trail: { x: number; y: number; at: number }[];
}

/** The input a swipe makes (rev 1's rounds keep their own speed range and angle scale). */
export function arSwipeInput(startX: number, dx: number, dy: number, ms: number, rev: number = ALLEYROLL_REV_DEALT): PointerPayload | null {
  return ringerSwipeInput(startX, dx, dy, ms, rev);
}


/** Ringer rev 3 (the comeback): the lane in perspective, release read off the lane, power, angle and spin from the swipe. */
function Ringer3Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: AlleyRollPuzzleData | null = puzzle.type === "alleyroll" ? puzzle : null;
  const level = ar3LevelOf(puzzleLevel(puzzle));
  const rev = data?.alleyRollRev ?? ALLEYROLL_REV_COMEBACK;
  const view = useMemo(() => r3NewView(level, rev), [level, rev]);
  const signed = rlSignedLook({ rev });
  /** alleyRollRev 5: the camera moves, so a touch is read through the still one the ball is lined up in (ringerFeel). */
  const feel = rlFeel({ rev });
  useEffect(() => {
    if (signed) preloadSportsSprites(RINGER_ART.game, RINGER_ART.names);
  }, [signed]);
  const game = useMemo(() => ringer3ArtGame(view), [view]);
  const g = useRef<{ trail: { x: number; y: number; at: number }[]; path: { x: number; y: number }[]; release: number } | null>(null);
  const charge = useRef<{ from: number } | null>(null);

  /** A touch (stage box units) as canvas px, and the lane point under it. */
  const toScreen = (x: number, y: number) => ({ x: (x * view.size.width) / R3_BOX_W, y: (y * view.size.height) / R3_BOX_H });
  const laneX = (p: { x: number; y: number }) => (feel ? rlReleaseAt(view.size, p.x, p.y, rl5Aim(view.size, view.three ?? false)) : signed ? rlReleaseAt(view.size, p.x, p.y) : (r3LaneAt(r3WorldCamera(view.size), p.x, p.y)?.x ?? null));
  /** The play area's height: down to the home bar, not the scenery under it. */
  const playH = () => view.size.height - (view.foot ?? 0);
  /** A swipe's own path: in the box the stage has always measured it in, so no screen's swipe changed with the look. */
  const toPath = (x: number, y: number) => (signed ? { x, y: (y * view.size.height) / playH() } : toScreen(x, y));

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const now = performance.now();
    const at = toScreen(x, y);
    const p = toPath(x, y);
    if (kind === "down") {
      // On the lane (below the board, and on alleyRollRev 3 above its controls bar): the ball comes across to the finger.
      const lx = feel ? (rl5Takes(view.size, view.three ?? false, at.y) ? laneX(at) : null) : at.y < view.size.height - (signed ? 0 : r3BarHeight(view.size.height)) && at.y > playH() * 0.45 ? laneX(at) : null;
      if (lx === null) {
        g.current = null;
        return null;
      }
      view.release = Math.max(-AR_RELEASE_MAX, Math.min(AR_RELEASE_MAX, Math.round(lx)));
      g.current = { trail: [{ ...p, at: now }], path: [p], release: view.release };
      view.swipe = null;
      view.power = null;
      return null;
    }
    const s = g.current;
    if (!s) return null;
    s.trail.push({ ...p, at: now });
    while (s.trail.length > 2 && now - s.trail[0]!.at > (feel ? SPEED_MS_5 : SPEED_MS)) s.trail.shift();
    const start = s.path[0]!;
    if (s.path.length === 1 && start.y - p.y <= SWIPE_START) {
      // Not yet climbing: the start slides with the finger, so the swipe starts where it really starts.
      const lx = laneX(at);
      if (lx !== null) view.release = s.release = Math.max(-AR_RELEASE_MAX, Math.min(AR_RELEASE_MAX, Math.round(lx)));
      s.path[0] = p;
    } else s.path.push(p);
    view.swipe = s.path.length > 1 ? s.path : null;
    if (feel) view.power = s.path.length > 1 ? ringer5Power(ringer5Speed(s.trail)) : null;
    if (kind === "move") return null;
    g.current = null;
    view.swipe = null;
    if (s.path.length < 2) return null;
    if (feel) return ringer5SwipeInput(s.release, s.path, ringer5Speed(s.trail));
    const first = s.trail[0]!;
    const speed = Math.hypot(p.x - first.x, p.y - first.y) / Math.max(1, now - first.at);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);
    return ringer3SwipeInput(s.release, s.path, dist / Math.max(1e-3, speed));
  };

  return (
    <>
      {signed ? <SceneFoot view={view} /> : null}
      <ArcadeCanvasStage
        diagKey="alleyroll"
        // The finish plays out on the cabinet before the reveal (the shared round end takes this hold over once it runs);
        // alleyRollRev 3 keeps its own.
        endHoldMs={(s) => (!signed ? ACTION_HOLD : rlWon(s) ? RL_FINISH_MS.win : RL_FINISH_MS.loss)}
        renderAtCanvasSize={signed}
        label={`${gameDisplayName("alleyroll")}: swipe up the lane to roll`}
        background="#0b0716"
        fitWorld
        portraitFill
        fillSlot
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={R3_BOX_W}
        worldH={R3_BOX_H}
        game={game}
        view3d="alleyroll"
        sounds={alleyRollSounds}
        checkpoint={arCheckpoint}
        interval={AR_CHECKPOINT_INTERVAL}
        encodeRun={encodeAlleyRollRun}
        discrete
        inputKind={AR_INPUT_ROLL}
        pointer={pointer}
        cancelPointer={() => {
          g.current = null;
          view.swipe = null;
          view.power = null;
        }}
        keys={(kind, key, send, state) => {
          if (!["ArrowLeft", "ArrowRight", " "].includes(key)) return false;
          const waiting = state.phase === AR_WAIT && state.balls.length < AR_BALLS && !state.ended;
          if (key === " ") {
            // Hold Space to charge, let go to roll straight with no spin: a longer hold (up to 1.2 s) rolls harder.
            if (kind === "down" && !charge.current && waiting) {
              charge.current = { from: performance.now() };
              if (feel) view.charge = charge.current.from;
            }
            if (kind === "up" && charge.current) {
              const power = Math.min(1, (performance.now() - charge.current.from) / 1200);
              charge.current = null;
              view.charge = null;
              if (waiting) send({ k: AR_INPUT_ROLL, a: Math.round(view.release), b: 0, c: feel ? rl5Charge(power * 1200) : Math.round(AR2_VMIN + power * (AR2_VMAX - AR2_VMIN)), d: 0 });
            }
            return true;
          }
          if (kind !== "down") return true;
          view.release = Math.max(-AR_RELEASE_MAX, Math.min(AR_RELEASE_MAX, view.release + (key === "ArrowLeft" ? -6 : 6)));
          return true;
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </>
  );
}

function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "alleyroll" ? (props.puzzle.alleyRollRev ?? 1) : 1;
  return rev >= ALLEYROLL_REV_COMEBACK ? <Ringer3Stage {...props} /> : <LegacyStage {...props} />;
}

function LegacyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: AlleyRollPuzzleData | null = puzzle.type === "alleyroll" ? puzzle : null;
  const rev = data?.alleyRollRev ?? 1;
  const view = useMemo(() => arNewView(), []);
  const game = useMemo(() => alleyRollArtGame(view, rev), [view, rev]);
  const g = useRef<Gesture | null>(null);
  const charge = useRef<{ from: number } | null>(null);

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const now = performance.now();
    if (kind === "down") {
      // Anywhere on the lane: the ball comes to the finger's place across the lane (the release point).
      if (y < AR_LANE_FAR - 20) {
        g.current = null;
        return null;
      }
      view.release = arReleaseAt(x);
      g.current = { x, y, swiping: false, trail: [{ x, y, at: now }] };
      return null;
    }
    const s = g.current;
    if (!s) return null;
    s.trail.push({ x, y, at: now });
    while (s.trail.length > 2 && now - s.trail[0]!.at > SPEED_MS) s.trail.shift();
    if (!s.swiping) {
      if (s.y - y > SWIPE_START) s.swiping = true;
      else {
        // Not yet climbing: the start slides with the finger, so the swipe starts where it really starts.
        s.x = x;
        view.release = arReleaseAt(x);
        if (y > s.y) s.y = y;
      }
    }
    if (kind === "move") return null;
    g.current = null;
    if (!s.swiping) return null;
    // Direction from the whole swipe, power from its speed over the last 140 ms.
    const first = s.trail[0]!;
    const speed = Math.hypot(x - first.x, y - first.y) / Math.max(1, now - first.at);
    const dx = x - s.x;
    const dy = y - s.y;
    return arSwipeInput(s.x, dx, dy, Math.hypot(dx, dy) / Math.max(1e-3, speed), rev);
  };

  const [vMin, vMax] = rev >= ALLEYROLL_REV_RINGER ? [AR2_VMIN, AR2_VMAX] : [AR_VMIN, AR_VMAX];

  return (
    <ArcadeCanvasStage
      diagKey="alleyroll"
      label={`${gameDisplayName("alleyroll")}: swipe up the lane to roll`}
      background={AR_BG}
      fitWorld
      scene={alleyRollScene}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={AR_WORLD_W}
      worldH={AR_WORLD_H}
      game={game}
      sounds={alleyRollSounds}
      checkpoint={arCheckpoint}
      interval={AR_CHECKPOINT_INTERVAL}
      encodeRun={encodeAlleyRollRun}
      discrete
      inputKind={AR_INPUT_ROLL}
      pointer={pointer}
      keys={(kind, key, send, state) => {
        const used = ["ArrowLeft", "ArrowRight", " "].includes(key);
        if (!used) return false;
        const waiting = state.phase === AR_WAIT && state.balls.length < AR_BALLS;
        if (key === " ") {
          // Hold Space to charge, let go to roll straight: the longer the hold (up to 1.2 s), the harder the roll.
          if (kind === "down" && !charge.current && waiting) charge.current = { from: performance.now() };
          if (kind === "up" && charge.current) {
            const power = Math.min(1, (performance.now() - charge.current.from) / 1200);
            charge.current = null;
            const c = Math.round(vMin + power * (vMax - vMin));
            if (waiting) send({ k: AR_INPUT_ROLL, a: Math.round(view.release), b: 0, c });
          }
          return true;
        }
        if (kind !== "down") return true;
        view.release = Math.max(-AR_RELEASE_MAX, Math.min(AR_RELEASE_MAX, view.release + (key === "ArrowLeft" ? -6 : 6)));
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function alleyRollLine(r: { rings: number; pockets: number; gold?: number }, rev = 1): string {
  const pockets = `${r.pockets} pocket${r.pockets === 1 ? "" : "s"}`;
  if (rev >= ALLEYROLL_REV_RINGER) return `${r.rings} ring points · ${r.gold ?? 0} gold, ${pockets}`;
  return `${r.rings} ring points · ${pockets}`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "alleyroll") return null;
  const rev = puzzle.alleyRollRev ?? 1;
  const result = replayAlleyRollRun(puzzle.seed, myAnswer ?? "", rev, rev >= ALLEYROLL_REV_COMEBACK ? puzzleLevel(puzzle) : null);
  if (rev >= ALLEYROLL_REV_COMEBACK) {
    // alleyRollRev 4: the balls' own values are the score, so the pills name what landed.
    const sum = rev >= ALLEYROLL_REV_SUM;
    // The gallery's reveal pills: called cups, banks and the longest run of 30-or-better balls.
    let run = 0;
    let best = 0;
    for (const p of result.points) {
      run = p >= 30 ? run + 1 : 0;
      best = Math.max(best, run);
    }
    const pills = [
      `${result.called} ${sum ? "gold" : "called"} cup${result.called === 1 ? "" : "s"}`,
      `${result.banks} bank${result.banks === 1 ? "" : "s"}`,
      ...(sum ? [`${result.pockets} pocket${result.pockets === 1 ? "" : "s"}`] : [`${best} in a row`]),
    ];
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {pills.map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        {result.parts.map((part) => (
          <p key={part.key} className="shrink-0 text-center text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
        ))}
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{result.points.length ? result.points.join(" · ") : "No balls rolled"}</p>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{alleyRollLine(result, puzzle.alleyRollRev ?? 1)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{result.points.length ? result.points.join(" · ") : "No balls rolled"}</p>
    </div>
  );
}

/** One lane and one gold-cup path for everyone in a room; every run is replayed on the server for scoring. */
export const alleyRollPuzzle: PuzzleDefinition = {
  key: "alleyroll",
  name: gameDisplayName("alleyroll"),
  category: "arcade",
  timeLimitMs: ALLEYROLL_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "alleyroll", seed: 1, alleyRollRev: ALLEYROLL_REV_FEEL }) satisfies AlleyRollPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  // The page names no goal, so 150 of the stored 200 is the win; a loss is the ninth ball ("last-ball") or the clock.
  roundEnd: arcadeRoundEnd<Ar3State>({
    outcome: (s) => (rlSignedLook(s) ? rlOutcome(s) : null),
    finishMs: RL_FINISH_MS,
    Box: RingerBox,
    // A win on the clock (150 or more) is no loss: it keeps the reveal's own line.
    line: (run) => (run.score >= WIN_SCORE && run.extra["finished"] === false ? null : rlResultLine(run.extra)),
  }),
};

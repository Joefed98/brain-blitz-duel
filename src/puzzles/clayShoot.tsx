import { SpeedFoot } from "@/polish-speed/SpeedFoot";
import { useGameKeys } from "@/lib/desktop";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import { puzzleLevel } from "@/lib/levels/levels";
import { RevealCaption, RevealNumbers, RevealPanel, RevealPips } from "@/components/puzzles/SpeedRevealKit";
import { HudPills } from "@/components/puzzles/HudPills";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { clayArtGameFor } from '@/lib/arcade/clayShoot.renderer';
import { clay3dArenaScene, clayArenaScene, drawClayFinalBurst } from '@/lib/arcade/clayShootArt.renderer';
import { END_OF_RUN_FX_SCORE, playOverlayFx, registerFxPreview, soundCue } from "@/components/puzzles/speedFx";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { clayTapWorld } from "@/components/puzzles/tapMapping";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters, devDiagnosticsOn } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import {
  inputAt,
  MAX_CATCH_UP_TICKS,
  recordInput,
  TICK_MS,
  type ArcadeInputEvent,
} from "@/lib/arcade/engine";
import {
  clayCheckpoint,
  clayGameFor,
  unpackClayLog,
  clayFlight,
  CLAY_CHECKPOINT_INTERVAL,
  CLAY_COUNT,
  CLAY_KIND_GOLD,
  CLAY_HIT,
  CLAY_INPUT_SHOT,
  CLAY_LOG_ESCAPED,
  CLAY_LOG_HIT,
  CLAY_MISSED,
  CLAY_W,
  clayWorldHFor,
  clayDoublesHit,
  clayStreakMultiplier,
  CLAY_DOUBLES,
  CLAY_REV_DEPTH,
  CLAY_REV_WIDE,
  CLAY_AGREED,
  CLAY_REV_BARREL,
  clayNextGroup,
  clayOffShots,
  CLAY_INPUT_RELOAD,
  CLAY_RELOAD_TICKS,
  CLAY_SHELLS,
  clayBarrelOf,
  clayIsAgreed,
  type ClayState,
} from "@/lib/arcade/clayShoot";
import { CLAY_GUN_ZONE, ClayGun, ClayShell } from "@/components/puzzles/ClayGun";
import { PullBox, pullRound } from "@/components/puzzles/pull/PullBox";
import { RangeFore } from "@/components/puzzles/pull/RangeFore";
import { RangeEnd } from "@/components/puzzles/pull/RangeEnd";
import { RangeGun, RangeMarks, RangeShells } from "@/components/puzzles/pull/RangeGun";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { drawClayRange, rangeSizes, drawPullStill, lastClayAt, onRangeLoad, rangeArenaScene } from "@/lib/arcade/clayRange.renderer";
import { roundEndNow, useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd, runScoreOutcome, WIN_SCORE } from "@/lib/roundEnd/types";
import { gameFx } from "@/lib/fx/kit";
import { CLAY_WAITING, CLAY_EMPTY_SHOTS_PER_POINT, CLAY_FREE_EMPTY_SHOTS, CLAY_REV, clayWorldH } from "@/lib/arcade/clayShoot";
import { FinishTally, RUN_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { OWN_END_MS } from "@/lib/fx/finishMoment";
import { perfectMomentName } from "@/lib/words/moments";
import { clayDepthDetail, encodeClayRun, replayClayRun } from "@/lib/duel/clayShoot";
import { CLAYSHOOT_TIME_MS, type ClayShootPuzzleData } from "@/lib/duel/types";
import { playCueSlot, playSound, playTick } from "@/lib/sound";
import { momentFrame } from "@/lib/fx/momentCues";
import { soundCue as dispatchPitched } from "@/lib/fx/soundCues";
import { demoHushed } from "@/lib/sound";

/** A cue at a pitch (speedFx's soundCue has none), hushed in intro demos as it is. */
function pitchedCue(cue: string, rate: number): void {
  if (!demoHushed()) dispatchPitched(cue, rate);
}
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { threeConditionsHold } from "@/lib/three/gate";
import { onSpeedArtLoad, preloadSpeedArt, speedArtFor } from "@/lib/fx/speedArt";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";

// The Speed overhaul's Blender sprites start loading with the game's chunk (during the round intro).
preloadSpeedArt(speedArtFor("pull"));

const GAME_ROOT_STYLE = { ...NO_SCROLL_STYLE, touchAction: "none", userSelect: "none", WebkitUserSelect: "none" } as const;

/**
 * clayRev 13's loss (the Speed redesign; display only, after the run is submitted): the gun breaks open and both spent
 * shells kick out and tumble down through a drift of smoke. Drawn on an overlay over the gun's strip; still under
 * reduced motion (the shells lie where they land).
 */
function fireClayLoss(board: HTMLElement | null): void {
  if (!board) return;
  const rect = board.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  playCueSlot("clayshoot.spent");
  playOverlayFx({
    rect,
    ms: 1000,
    draw: ({ ctx, ms, width, height, reduced }) => drawClaySpentShells(ctx, reduced ? 1000 : ms, width, height),
  });
}

/** The two spent shells and their smoke (fireClayLoss), at `ms` of 1,000. */
export function drawClaySpentShells(ctx: CanvasRenderingContext2D, ms: number, width: number, height: number): void {
  const t = Math.min(1, ms / 1000);
  const gx = width * 0.62;
  const gy = height * 0.88;
  const fade = t < 0.8 ? 1 : (1 - t) / 0.2;
  // Smoke: three soft puffs rising and spreading from the breech.
  for (let i = 0; i < 3; i++) {
    const k = Math.min(1, t * 1.4 + i * 0.1);
    ctx.globalAlpha = 0.32 * (1 - k) * fade;
    ctx.fillStyle = "#D8D6D0"; // design-lint-ignore: game art (smoke)
    ctx.beginPath();
    ctx.arc(gx + (i - 1) * 14 * k, gy - 50 * k - i * 8, 10 + 26 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  // The shells: thrown up and out, then falling, spinning.
  for (const side of [-1, 1]) {
    const x = gx + side * (18 + 70 * t);
    const y = gy - 60 * t + 220 * t * t;
    const a = side * t * 9;
    ctx.globalAlpha = fade;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(1.8, 1.8);
    ctx.fillStyle = "#B3262B"; // design-lint-ignore: game art (shell hull)
    ctx.fillRect(-5, -13, 10, 20);
    ctx.fillStyle = "#D9A441"; // design-lint-ignore: game art (brass)
    ctx.fillRect(-5.5, 7, 11, 6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/**
 * End-of-run effect for a strong run (phone score >= END_OF_RUN_FX_SCORE): a last burst of
 * clay fragments that turns into gold sparkle over the sky. Overlay canvas only; it never
 * touches the sim, the run string or its submission.
 */
function fireClayFinale(board: HTMLElement | null): void {
  if (!board) return;
  const rect = board.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  soundCue("clayshoot.finalBurst");
  let sparkled = false;
  playOverlayFx({
    rect,
    ms: 1100,
    draw: ({ ctx, ms, width, height, reduced }) => {
      if (!sparkled && ms >= 380) {
        sparkled = true;
        soundCue("clayshoot.goldSparkle");
      }
      drawClayFinalBurst(ctx, ms, width, height, reduced);
    },
  });
}

/** Intro (Joe, 24 Dec 2026: a still until the demo pass): a pair over the range, one just hit, the gull and the next mark. */
function IntroExample() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => onRangeLoad(() => setReady(true)), []);
  useBeforePaint(() => {
    const node = canvas.current, c = node?.getContext("2d");
    if (!node || !c) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(210 * ratio);
    node.height = Math.round(200 * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawPullStill(c, 210, 200, ratio);
  }, [ready]);
  return <canvas ref={canvas} className="pull-still" aria-hidden="true" />;
}

/**
 * The signed range's world on the screen: the sky's own box, less what would put a clay's path in the screen's last 16 px (a
 * short phone's sky reaches the foot). The range behind still runs to the edge. Display and taps only.
 */
function signedSky(board: HTMLElement): { left: number; top: number; width: number; height: number } {
  const box = board.getBoundingClientRect(), foot = board.closest("[data-arcade-play]")?.getBoundingClientRect().bottom ?? Infinity;
  const k = Math.max(0.9, 1 - Math.max(0, box.bottom - (foot - 16)) / Math.max(1, box.height));
  return { left: box.left + (box.width * (1 - k)) / 2, top: box.top, width: box.width * k, height: box.height * k };
}

/** clayRev 14: the next launch in words, its size and the side each clay comes from; never its path. */
export function nextSign(state: ClayState): string {
  const next = clayNextGroup(state);
  if (!next) return "No more clays";
  return `Next ${next.size}: ${next.sides.map((side) => (side === 0 ? "left" : "right")).join(", ")}`;
}

function Pips({ status, kind }: { status: number[]; kind: number[] }) {
  return (
    <div className="flex justify-center gap-0.5">
      {status.map((s, i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 rounded-full ${
            s === CLAY_HIT
              ? kind[i] === CLAY_KIND_GOLD
                ? "bg-primary"
                : "bg-secondary"
              : s === CLAY_MISSED
                ? kind[i] === CLAY_KIND_GOLD
                  ? "bg-primary/40"
                  : "bg-destructive"
                : "bg-muted"
          }`}
        />
      ))}
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: ClayShootPuzzleData | null = puzzle.type === "clayshoot" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // The Speed overhaul's levels: the level's clays ride on the puzzle (absent: today's 25).
  const game = clayArtGameFor(data?.clayRev, data?.pullLevel);
  const clayTotal = data?.pullLevel?.clays ?? CLAY_COUNT;
  // clayRev 13 (the Speed redesign): the double barrel, two shells and the swipe down on the gun to reload.
  const barrel = (data?.clayRev ?? 0) >= CLAY_REV_BARREL;
  // clayRev 14 (the agreed gameplay): the next-group sign beside the shells, and the accuracy points in place of the streak.
  const agreed = clayIsAgreed(data?.clayRev);

  const wrap = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<ClayState>(game.init(seed));
  // Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2: the race strip).
  useLiveScorePublisher(() => game.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof clayCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  const submitted = useRef(false);
  const [hud, setHud] = useState({ hits: 0, orangeHits: 0, goldHits: 0, birdHits: 0, status: new Array<number>(clayTotal).fill(0), streak: 1, doubles: 0, accuracy: CLAY_AGREED.accuracy as number, next: agreed ? nextSign(state.current) : "" });
  const [dev, setDev] = useState<string | null>(null);
  // clayRev 13: the shells loaded, the reload under way (its start tick, or -1), shots fired (the gun's kick), the sky's size.
  const [gun, setGun] = useState({ sh: CLAY_SHELLS, reloadFrom: -1, kick: 0, w: 0, h: 0 });
  const gesture = useRef<{ x: number; y: number; id: number; reloaded: boolean } | null>(null);
  useNoTouchScroll(wrap);
  // The scene beside the sky is painted once per size; it repaints when the rendered sky arrives (display only).
  const [skyReady, setSkyReady] = useState(false);
  const [runOver, setRunOver] = useState(false);
  useEffect(() => onSpeedArtLoad("pull-sky", () => setSkyReady(true)), []);
  // The signed range (clayRev 14, December 2026): its painting behind the sky, and the play area under the header, which the
  // gun, the shells, the marks and the finishes share.
  const end = useRoundEnd("clayshoot");
  const [rangeReady, setRangeReady] = useState(false);
  useEffect(() => (agreed ? onRangeLoad(() => setRangeReady(true)) : undefined), [agreed]);
  const fore = useRef<HTMLDivElement | null>(null);
  const [field, setField] = useState({ top: 0, h: 0, marks: 0, soft: false });
  useEffect(() => { pullRound.clays = clayTotal; }, [clayTotal]);

  // clayRev 13: the first-person 3D view (the 3D engine; off unless its switch is on), under the 2D canvas.
  const three = useArenaThreeView<ClayState>(barrel && !agreed ? "clayshoot" : undefined, !!data, state);
  const threeRef = useRef(three);
  threeRef.current = three;
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeClayRun({
        seed,
        claimedScore: game.score(state.current),
        events: events.current,
        endTick: state.current.tick,
        checkpoints: checkpoints.current,
      }, data?.clayRev),
      arcadeCounters("clayshoot", state.current, game.score(state.current)),
    );

  useEffect(() => {
    state.current = game.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    submitted.current = false;
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    const devOn = devDiagnosticsOn();
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({
      game: "clayshoot",
      completeCue: (s) =>
        game.score(s as ClayState) >= END_OF_RUN_FX_SCORE ? "clayshoot.finalBurst" : null,
    });
    let seenHits = 0;
    let seenGold = 0;
    let seenBirds = 0;
    let seenLaunched = 0;
    let seenEscaped = 0;
    let seenBirdsIn = 0;
    let seenShot = -100;
    let shownKey = "";
    // clayRev 9: doubles made and the streak's multiplier.
    let seenDoubles = 0;
    let seenMultiplier = 1;
    // clayRev 13: the barrels as last shown.
    let seenGun = { sh: CLAY_SHELLS, reloadFrom: -1, kick: 0, w: 0, h: 0 };
    let seenDry = 0;
    let seenField = { top: 0, h: 0, marks: 0, soft: false };

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as ClayState;
        events.current = [];
        submitted.current = false;
      }
      if (!game.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        // The round's clock can end first: its answer has gone, so the board holds still under the finish and the box.
        if (agreed && roundEndNow("clayshoot")) ticks = 0;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          if (applied && recordInput(events.current, applied, game.inputRanges)) playTick();
          // The dev audit's played log (auditInput.ts; scripts/shots capture drivers; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, game.inputRanges); }
          state.current = game.step(state.current, inputAt(events.current, state.current.tick + 1));
          if (state.current.tick % CLAY_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(clayCheckpoint(state.current));
          }
          if (game.isOver(state.current)) break;
        }
      }
      const s = state.current;
      // Success-effect cues (clays streak, double): their own file stands in for the plain shatter cue.
      const quiet = momentFrame("clayshoot", s);
      // A clay leaves its trap.
      const launched = s.status.filter((status) => status !== CLAY_WAITING).length;
      if (launched > seenLaunched && !game.isOver(s)) soundCue("clayshoot.launch");
      seenLaunched = launched;
      // A clay escapes (its HUD pip turns red); a bird flies in (don't shoot).
      const escaped = s.status.filter((status) => status === CLAY_MISSED).length;
      if (escaped > seenEscaped && !game.isOver(s)) soundCue("clayshoot.escape");
      seenEscaped = escaped;
      if ((s.birdNext ?? 0) > seenBirdsIn && !game.isOver(s)) soundCue("clayshoot.birdIn");
      seenBirdsIn = s.birdNext ?? 0;
      // A shot that hits nothing leaves a smoke puff.
      // A shot that hits nothing leaves a smoke puff.
      if (s.shotTick > seenShot && !s.shotHit) soundCue("clayshoot.missPuff");
      seenShot = s.shotTick;
      if (s.hits > seenHits) {
        // The Speed overhaul (15 Nov 2026): the shot and the shatter in one (its own file); a gold clay its brighter
        // shatter and a chime. Played on the tick the shot lands, so within a frame of the tap.
        for (let n = seenHits; n < s.hits; n++) if (!playCueSlot("clayshoot.shot")) playSound("pz_clay_hit", 1, 1, true);
        if (s.goldHits > seenGold) {
          soundCue("clayshoot.goldShatter");
          soundCue("clayshoot.goldChime");
        }
        else if (!quiet.has("clayshoot.shatter")) soundCue("clayshoot.shatter");
        seenHits = s.hits;
        seenGold = s.goldHits;
      }
      if ((s.birdHits ?? 0) > seenBirds) {
        seenBirds = s.birdHits ?? 0;
        soundCue("clayshoot.birdStartle");
        soundCue("clayshoot.birdWrong");
      }
      const doubles = s.dp ? clayDoublesHit(s) : 0;
      const multiplier = s.dp ? clayStreakMultiplier(s.dp.streak) : 1;
      if (s.dp) {
        if (doubles > seenDoubles) soundCue("clayshoot.doubleHit");
        else if (multiplier > seenMultiplier && !game.isOver(s)) pitchedCue("clayshoot.claysStreak", 1 + 0.08 * multiplier);
        seenDoubles = doubles;
        seenMultiplier = multiplier;
      }
      const accuracy = s.ag ? Math.max(0, CLAY_AGREED.accuracy - CLAY_AGREED.offCost * clayOffShots(s) - CLAY_AGREED.birdCost * (s.birdHits ?? 0)) : 0;
      const sign = s.ag ? nextSign(s) : "";
      const key = `${s.status.join("")}:${s.birdHits ?? 0}:${multiplier}:${accuracy}:${sign}`;
      if (key !== shownKey) {
        shownKey = key;
        setHud({ hits: s.hits, orangeHits: s.orangeHits, goldHits: s.goldHits, birdHits: s.birdHits ?? 0, status: [...s.status], streak: multiplier, doubles, accuracy, next: sign });
      }
      if (devOn && s.tick % 6 === 0) {
        const log = s.log
          .slice(-6)
          .map((entry) => {
            const e = unpackClayLog(entry);
            const name = e.code === CLAY_LOG_HIT ? `hit#${e.clay + 1}` : e.code === CLAY_LOG_ESCAPED ? `lost#${e.clay + 1}` : "miss";
            return `${e.tick}:${name}`;
          })
          .join(" ");
        const paths = s.schedule.vx
          .map((vx, i) => {
            const f = clayFlight(s.schedule.side[i]!, s.schedule.launchY[i]!, vx, s.schedule.vy[i]!);
            return `${i + 1}:${Math.round((100 * f.coverage) / CLAY_W)}%/${(f.ticks / 60).toFixed(1)}s`;
          })
          .join(" ");
        setDev(`tick ${s.tick} · queue ${s.next}/${clayTotal} · shots ${s.shots} · ${log}\n${paths}`);
      }

      const b = clayBarrelOf(s);
      if (b) {
        const reloadFrom = b.rl >= 0 ? b.rl - CLAY_RELOAD_TICKS : -1;
        if (b.dry > seenDry) {
          // A shot with both barrels spent: the hammer clicks on an empty chamber; the gun shakes a little.
          if (!playCueSlot("clayshoot.dry")) playTick();
          gameFx("wrong", (wrap.current?.closest("[data-arcade-play]") ?? wrap.current)?.querySelector("[data-clay-gun]"), { silent: true });
        }
        seenDry = b.dry;
        if (reloadFrom >= 0 && seenGun.reloadFrom < 0) playCueSlot("clayshoot.reload");
        if (reloadFrom < 0 && seenGun.reloadFrom >= 0) playCueSlot("clayshoot.reloaded");
        const box = board.current?.getBoundingClientRect();
        const next = { sh: b.sh, reloadFrom, kick: s.shots, w: Math.round(box?.width ?? 0), h: Math.round(box?.height ?? 0) };
        if (next.sh !== seenGun.sh || next.reloadFrom !== seenGun.reloadFrom || next.kick !== seenGun.kick || next.w !== seenGun.w || next.h !== seenGun.h) setGun(next);
        seenGun = next;
        const w = agreed ? wrap.current?.getBoundingClientRect() : null, f = fore.current?.getBoundingClientRect();
        if (w && f && box) {
          const top = Math.round(w.top - f.top), h = Math.round(f.bottom - w.top), marks = Math.round(h * 0.494), soft = f.width - box.width > 6;
          if (top !== seenField.top || h !== seenField.h || soft !== seenField.soft) setField((seenField = { top, h, marks, soft }));
        }
      }
      reportArcadeTick(s.tick, game.isOver(s));
      feedback(s, game.isOver(s));
      frameTiming.draw();
      const node = canvas.current;
      const box = board.current?.getBoundingClientRect();
      if (node && box && box.width > 1) {
        const ratio = arcadeCanvasRatio();
        const width = Math.round(box.width);
        const height = Math.round(box.height);
        if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
          node.width = Math.round(width * ratio);
          node.height = Math.round(height * ratio);
        }
        const ctx = node.getContext("2d");
        if (ctx) {
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          let view3d = threeRef.current.view.current;
          if (view3d && !threeConditionsHold()) {
            threeRef.current.fallback();
            view3d = null;
          }
          if (view3d) {
            try {
              view3d.draw(s, { width, height }, ratio, time);
              ctx.clearRect(0, 0, width, height);
              view3d.overlay(ctx, s, { width, height });
            } catch {
              threeRef.current.fallback();
              view3d = null;
            }
          }
          if (agreed) {
            const sky = signedSky(board.current!);
            ctx.clearRect(0, 0, width, height);
            ctx.translate(sky.left - box.left, 0);
            drawClayRange(ctx, s, { width: sky.width, height: sky.height }, { bare: true, past: seenField.soft });
          } else if (!view3d) game.draw(ctx, s, { width, height });
        }
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }
      if (game.isOver(s) && !submitted.current) {
        submitted.current = true;
        submitRef.current(encode());
        setRunOver(true);
        // The signed look's finish is registered (roundEnd below), so its rounds have no older end beat.
        if (agreed) return void frameTiming.end();
        // Presentation only, after the run is submitted: never delays or alters it.
        if (game.score(s) >= END_OF_RUN_FX_SCORE) {
          fireClayFinale(board.current);
          if (barrel) gameFx("win", board.current, { silent: true });
        } else if (barrel) fireClayLoss(board.current);
      }
      frameTiming.end();
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, data, game]);

  useEffect(() => registerFxPreview("clayshoot", () => fireClayFinale(board.current)), []);
  // Use the same typing, demo and held-key guards as the other desktop actions.
  useGameKeys((kind, key, event) => {
    if (key !== "r") return false;
    if (kind === "down" && !event.repeat && !locked && !submitted.current && !game.isOver(state.current)) {
      pending.current.push({ t: 0, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 });
    }
    return true;
  }, barrel);
  // Stage 12 F2: every run ends on its sky of shots: a gold shard where each clay was hit, a hollow ring where one got
  // away, counted, with Double stamped when a double was shot.
  // Joe's rule (5 Dec 2026): a run strong enough for Pull!'s own final burst (120+) keeps it untouched.
  const tally = useFamilyFinish(!agreed && (runOver || locked) && game.score(state.current) < END_OF_RUN_FX_SCORE, "clayshoot", RUN_FINISH_MS, true, OWN_END_MS["clayshoot"] ?? 0);

  if (!data) return null;

  const moveGun = (event: ReactPointerEvent) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId || g.reloaded) return;
    if (event.clientY - g.y >= 16) {
      g.reloaded = true;
      if (!locked && !submitted.current && !game.isOver(state.current)) pending.current.push({ t: 0, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 });
    }
  };
  const endGun = (event: ReactPointerEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== event.pointerId || g.reloaded) return;
    if (Math.hypot(event.clientX - g.x, event.clientY - g.y) > 16 || locked || submitted.current || game.isOver(state.current)) return;
    const box = board.current ? (agreed ? signedSky(board.current) : board.current.getBoundingClientRect()) : null;
    const shot = box ? clayTapWorld(box, g.x, g.y, clayWorldHFor(data?.clayRev)) : null;
    if (shot) pending.current.push({ t: 0, k: CLAY_INPUT_SHOT, a: shot.wx, b: shot.wy, c: 0, d: 0 });
  };

  // clayRev 14: the swipe down on the gun may start anywhere on it, and the gun runs on under the sky to the screen's foot.
  const footGesture = agreed ? {
    onPointerDown: (event: ReactPointerEvent) => {
      const box = board.current?.getBoundingClientRect();
      if (!box || locked || board.current?.contains(event.target as Node) || event.clientY - box.top < box.height * CLAY_GUN_ZONE) return;
      gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, reloaded: false };
    },
    onPointerMove: moveGun,
    onPointerUp: endGun,
    onPointerCancel: () => void (gesture.current = null),
  } : {};

  return (
    <div ref={wrap} data-stage-column="1" data-polish="clayshoot" {...(agreed ? { "data-pull-range": "" } : {})} className="relative flex min-h-0 w-full flex-1 flex-col gap-1 select-none" style={GAME_ROOT_STYLE} {...footGesture}>
      {agreed ? (
        // The signed screen has no words or counts on the range; a screen reader still hears them.
        <div className="sr-only">
          <span data-clay-figure="">Clays {hud.hits}/{clayTotal}</span>
          <span>Accuracy {hud.accuracy}/{CLAY_AGREED.accuracy}</span>
          <span>{gun.reloadFrom >= 0 ? "Reloading" : `${gun.sh} of ${CLAY_SHELLS} shells`}</span>
          {runOver ? null : <span data-clay-next="">{hud.next}</span>}
        </div>
      ) : barrel ? (
        // clayRev 13: the clays' pips and the hit streak on the same 22 px row (the count is the big figure on the sky).
        <div className="clay-hud-row">
          <div className="clay-hud-pips"><Pips status={hud.status} kind={state.current.schedule.kind} /></div>
          <HudPills
            testId="clayshoot-streak"
            className="clay-hud-pills"
            items={[{ id: "streak", label: "Streak", value: `×${hud.streak}`, ...(hud.streak > 1 ? { tone: "gold" as const } : {}) }]}
          />
        </div>
      ) : data.clayRev === CLAY_REV_DEPTH || data.clayRev === CLAY_REV_WIDE ? (
        // The Speed overhaul (15 Nov 2026): the two numbers that matter mid-shot as pills (clays hit, the hit
        // streak) with the clay pips between them, all on one 22 px row (the height the old line and pips took,
        // so the sky keeps its box); gold, birds and doubles are on the reveal. clayRev 9 and 10 alike (display only).
        <div className="clay-hud-row">
          <HudPills testId="clayshoot" className="clay-hud-pills" items={[{ id: "clays", label: "Clays", value: `${hud.hits}/${clayTotal}`, tone: "gold" }]} />
          <div className="clay-hud-pips"><Pips status={hud.status} kind={state.current.schedule.kind} /></div>
          <HudPills
            testId="clayshoot-streak"
            className="clay-hud-pills"
            items={[{ id: "streak", label: "Streak", value: `×${hud.streak}`, ...(hud.streak > 1 ? { tone: "gold" as const } : {}) }]}
          />
        </div>
      ) : (
        <>
          <p className="shrink-0 text-center font-mono text-xs font-semibold leading-none text-foreground">
            <span className="text-primary">{hud.hits}</span> / {clayTotal} · {hud.orangeHits} orange · {hud.goldHits} gold · {hud.birdHits} birds
          </p>
          <div className="shrink-0"><Pips status={hud.status} kind={state.current.schedule.kind} /></div>
        </>
      )}
      {/* The sky at its own aspect, largest fit, top-anchored (15 Oct 2026, display only; clayTapWorld maps through this box). */}
      <ArcadeArenaSlot width={CLAY_W} height={clayWorldHFor(data?.clayRev)} scene={agreed ? rangeArenaScene : barrel ? clay3dArenaScene : clayArenaScene} sceneKey={agreed ? `signed-${rangeReady}` : barrel ? "range" : skyReady ? "sky" : "drawn"}>
      <div
        ref={board}
        data-play-area
        data-game-arena="canvas" className={`relative min-h-0 w-full flex-1${agreed ? " pull-sky" : ""}`}
        {...(agreed && field.soft ? { "data-soft": "" } : {})}
        style={{ touchAction: "none" }}
        aria-label={`${gameDisplayName("clayshoot")} sky`}
        onPointerDown={(event) => {
          event.preventDefault();
          if (locked || submitted.current || game.isOver(state.current)) return;
          const slot = board.current?.getBoundingClientRect();
          if (!slot) return;
          // clayRev 13: a touch on the gun starts the reload gesture (a swipe down reloads; a tap there still shoots).
          if (barrel && event.clientY - slot.top >= slot.height * CLAY_GUN_ZONE) {
            gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, reloaded: false };
            return;
          }
          const box = agreed ? signedSky(board.current!) : slot;
          const shot = clayTapWorld(box, event.clientX, event.clientY, clayWorldHFor(data?.clayRev));
          if (!shot) return;
          pending.current.push({ t: 0, k: CLAY_INPUT_SHOT, a: shot.wx, b: shot.wy, c: 0, d: 0 });
        }}
        onPointerMove={moveGun}
        onPointerUp={endGun}
        onPointerCancel={() => (gesture.current = null)}
      >
        {three.canvas ? <canvas ref={three.canvas} data-arena-3d="" className="pointer-events-none absolute inset-0 h-full w-full" /> : null}
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        {barrel && !agreed ? (
          <>
            {/* The one big live figure, on the sky (the gallery's round 4). */}
            <div data-clay-figure="" className="clay-figure">
              <span className="speed-count">Clays {hud.hits}/{clayTotal}</span>
            </div>
            {runOver && (
              <span className="speed-verdict" role="status" data-miss={!hud.hits || undefined}>
                {hud.hits === clayTotal && !hud.birdHits ? "Clean sweep" : "Time ran out"}
              </span>
            )}
            <div data-clay-shells={gun.sh} className="clay-shells">
              {Array.from({ length: CLAY_SHELLS }, (_, i) => <ClayShell key={i} full={i < gun.sh && gun.reloadFrom < 0} />)}
              <span>{gun.reloadFrom >= 0 ? "Reloading" : `${gun.sh} of ${CLAY_SHELLS}`}</span>
            </div>
            {!runOver && gun.sh === 0 && gun.reloadFrom < 0 ? (
              <div data-clay-reload-cue="" className="clay-reload-cue" aria-hidden="true">
                <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><path d="M32 16 v28 M22 36 l10 11 l10 -11" /></svg>
              </div>
            ) : null}
            {!runOver && gun.reloadFrom >= 0 ? (
              <div data-clay-reloading="" className="clay-reload-cue is-loading" aria-hidden="true">
                <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><circle className="clay-reload-ring" cx="32" cy="32" r="29" pathLength="100" /></svg>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      </ArcadeArenaSlot>
      {agreed ? (
        <RangeFore><div ref={fore} className="pull-fore">
          <div style={{ top: field.top }}>
            {field.h ? <>
              <RangeMarks sides={runOver || end ? "0" : !hud.next.includes(": ") ? "" : hud.next.split(": ")[1]!.split(", ").map((side) => (side === "left" ? 0 : 1)).join("")} top={field.marks} />
              <RangeGun height={field.h} open={gun.reloadFrom >= 0} kick={gun.kick} empty={!runOver && gun.sh === 0} />
              <RangeShells loaded={gun.reloadFrom >= 0 ? 0 : gun.sh} count={CLAY_SHELLS} height={field.h} />
            </> : null}
            {end ? <RangeEnd close={hud.hits === clayTotal - 1} from={() => {
              const at = lastClayAt(state.current), box = board.current ? signedSky(board.current) : null;
              return at && box ? { x: box.left + (at.x / CLAY_W) * box.width, y: box.top + (at.y / clayWorldHFor(data.clayRev)) * box.height, w: (rangeSizes(state.current).clay * box.width) / CLAY_W } : null;
            }} /> : null}
          </div>
        </div></RangeFore>
      ) : barrel && <SpeedFoot><div className="range-foreground" aria-hidden="true">
        <ClayGun width={gun.w} height={gun.h} open={gun.reloadFrom >= 0} kick={gun.kick} />
      </div></SpeedFoot>}
      {tally ? (
        <FinishTally
          tone="speed"
          picture={<ShotSky state={state.current} />}
          head={hud.hits ? `${hud.hits} ${hud.hits === 1 ? "clay" : "clays"}` : "No clays hit"}
          sub={hud.hits ? `of ${clayTotal}` : `0 of ${clayTotal}`}
          moment={hud.doubles > 0 ? perfectMomentName("clayshoot") : null}
        />
      ) : null}
      {dev ? <p className="whitespace-pre-wrap break-all font-mono text-[10px] text-muted-foreground">{dev}</p> : null}
    </div>
  );
}

/** Pull!'s finish picture: the sky with a gold shard where each clay was hit and a hollow ring where one got away. */
function ShotSky({ state }: { state: ClayState }) {
  const w = CLAY_W;
  const h = clayWorldH(state);
  const edge = 16;
  const marks: { x: number; y: number; hit: boolean; i: number }[] = [];
  for (let i = 0; i < state.status.length; i++) {
    const st = state.status[i];
    if (st !== CLAY_HIT && st !== CLAY_MISSED) continue;
    marks.push({
      x: Math.min(w - edge, Math.max(edge, (state.x[i] ?? 0) / 256)),
      y: Math.min(h - edge, Math.max(edge, (state.y[i] ?? 0) / 256)),
      hit: st === CLAY_HIT,
      i: marks.length,
    });
  }
  return (
    <svg data-finish-sky="" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <rect x="0" y="0" width={w} height={h} rx="14" data-finish-sky-bg="" />
      {marks.map((m) =>
        m.hit ? (
          <g key={m.i} data-shot="hit" transform={`translate(${m.x} ${m.y})`} style={{ ["--fm-i" as string]: m.i }}>
            <path d="M0 -14 L4 -4 L14 -3 L6 4 L9 14 L0 8 L-9 14 L-6 4 L-14 -3 L-4 -4 Z" />
          </g>
        ) : (
          <g key={m.i} data-shot="miss" transform={`translate(${m.x} ${m.y})`} style={{ ["--fm-i" as string]: m.i }}>
            <circle r="10" />
          </g>
        ),
      )}
    </svg>
  );
}

/** One short summary (4 Nov 2026): the shots, the costs and the depth points are the breakdown's rows. */
/** Stage 12's shared finish: the clays hit ("12 of 18 clays"), from the reveal's own replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "clayshoot") return null;
  const result = replayClayRun(puzzle.seed, answer, puzzle.clayRev, puzzle.pullLevel);
  return count(result.hits, result.total, "clays");
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "clayshoot") return null;
  const result = replayClayRun(puzzle.seed, myAnswer ?? "", puzzle.clayRev, puzzle.pullLevel);
  const groups = puzzle.pullLevel?.groups;
  const groupCount = result.state.ag ? result.state.ag.groups.filter((g) => g.length > 1).length : (groups?.length ?? CLAY_DOUBLES);
  const groupLabel = result.state.ag ? (groups?.includes(3) ? "Pairs and triples" : "Pairs") : groups?.includes(3) ? (groups.includes(2) ? "Groups" : "Triples") : "Doubles";
  // The Speed overhaul (Joe, 15 Nov 2026; display only): every clay in launch order (orange or gold filled when
  // hit, hollow when it got away), then the figures that explain the score.
  const s = result.state;
  const pips = s.status.map((st, i) => (st === CLAY_HIT ? (s.schedule.kind[i] === CLAY_KIND_GOLD ? ("gold" as const) : ("hit" as const)) : ("miss" as const)));
  const doubles = s.dp || (s.ag && groupCount) ? clayDoublesHit(s) : null;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <RevealPanel title="Every clay" testId="clayshoot">
        <RevealPips testId="clayshoot" label={`${result.hits} of ${result.total} clays hit`} pips={pips} groups={s.ag ? 0 : groupCount} />
        <RevealCaption>{result.hits} hits · {result.total - result.hits} missed · Hollow marks show misses</RevealCaption>
      </RevealPanel>
      <RevealNumbers
        testId="clayshoot"
        items={[
          // Only what the stored breakdown above doesn't already say.
          s.dp ? { id: "streak", label: "Best streak", value: s.dp.best, ...(s.dp.best > 0 ? { tone: "gold" as const } : {}) } : null,
          doubles !== null ? { id: "doubles", label: groupLabel, value: `${doubles}/${groupCount}` } : null,
          s.ag ? { id: "wasted", label: "Wasted shots", value: clayOffShots(s), ...(clayOffShots(s) ? { tone: "warn" as const } : {}) } : null,
          { id: "birds", label: "Birds hit", value: result.birdHits, ...(result.birdHits ? { tone: "warn" as const } : result.hits ? { tone: "good" as const } : {}) },
        ]}
      />
    </div>
  );
}

/** The launch schedule comes from the round's seed; the run is replayed on the server. */
export const clayShootPuzzle: PuzzleDefinition = {
  // The Speed overhaul's levels: what the level changes, in one line on the round intro (Normal: none).
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  key: "clayshoot",
  name: gameDisplayName("clayshoot"),
  category: "speed",
  arcadeRun: true,
  timeLimitMs: CLAYSHOOT_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "clayshoot", seed: 1, clayRev: CLAY_REV }) satisfies ClayShootPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The signed round end (December 2026). Pull! has no finish line, so a round is won at 150 or more (Joe, 24 Dec 2026).
  roundEnd: puzzleRoundEnd({
    outcome: runScoreOutcome,
    finishMs: { win: 3_600, loss: 3_400 },
    Box: PullBox,
    boxParts: ["Clays", "Reactions", "Accuracy"],
    line: ({ score, extra: { hits, missed, total } }) => {
      if (typeof hits !== "number" || typeof missed !== "number" || typeof total !== "number") return null;
      return score >= WIN_SCORE || hits + missed < total ? `${hits} of ${total} clays hit` : `${hits} ${hits === 1 ? "hit" : "hits"}, ${missed} ${missed === 1 ? "clay" : "clays"} flew past`;
    },
  }),
};

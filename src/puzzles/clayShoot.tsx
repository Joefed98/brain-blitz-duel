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
import { reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState } from "react";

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
  CLAY_ORANGE,
  CLAY_W,
  clayWorldHFor,
  clayDoublesHit,
  clayStreakMultiplier,
  CLAY_DOUBLES,
  CLAY_REV_DEPTH,
  CLAY_REV_WIDE,
  CLAY_AGREED,
  CLAY_REV_AGREED,
  CLAY_REV_BARREL,
  clayNextGroup,
  clayOffShots,
  CLAY_INPUT_RELOAD,
  CLAY_RELOAD_TICKS,
  CLAY_SHELLS,
  clayBarrelOf,
  type ClayState,
} from "@/lib/arcade/clayShoot";
import { CLAY_GUN_ZONE, ClayGun, ClayShell } from "@/components/puzzles/ClayGun";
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

function IntroBird({ x, y, up }: { x: number; y: number; up: boolean }) {
  const tipY = up ? -9 : 8;
  return (
    <g transform={`translate(${x} ${y})`} stroke="rgba(14,20,32,0.85)" strokeWidth="1" strokeLinejoin="round">
      <path d={`M2 -1 Q0 ${tipY * 0.7} -6 ${tipY} Q-3 ${tipY * 0.45} -3 0Z`} fill="#C9D0DA" transform="translate(1.5 -0.5)" />
      <path d="M-6 -1.5 L-13 -3.2 L-11.2 0.5 L-13 3.5 L-6 2.2Z" fill="#F8F9FB" />
      <ellipse cx="0" cy="0.5" rx="7.5" ry="3.8" fill="#F8F9FB" />
      <circle cx="7.4" cy="-1.3" r="3.1" fill="#F8F9FB" />
      <path d="M10 -2.3 L13.6 -0.8 L10 0.2Z" fill="#EFA531" strokeWidth="0.6" />
      <circle cx="8.2" cy="-2.1" r="0.9" fill="#0B0B0F" stroke="none" />
      <path d={`M2 -1 Q0 ${tipY * 0.7} -6 ${tipY} Q-3 ${tipY * 0.45} -3 0Z`} fill="#FFFFFF" />
    </g>
  );
}

/** Intro: one clay crosses, one tap shatters it. */
function IntroExample() {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (t >= 60) return;
    const id = window.setTimeout(() => setT((v) => v + 1), 33);
    return () => window.clearTimeout(id);
  }, [t]);
  const p = Math.min(t, 40) / 60;
  const x = 10 + p * 180;
  const y = 100 - 320 * p * (1 - p);
  const shot = t >= 40;
  return (
    <svg viewBox="0 0 200 110" width={300} height={165} aria-hidden="true" className="rounded-lg">
      <defs>
        <linearGradient id="clay-intro-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1C4774" />
          <stop offset="0.6" stopColor="#3A78AE" />
          <stop offset="0.9" stopColor="#9CC4E0" />
        </linearGradient>
        <linearGradient id="clay-intro-clay" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFA766" />
          <stop offset="0.5" stopColor={CLAY_ORANGE} />
          <stop offset="1" stopColor="#A9481A" />
        </linearGradient>
      </defs>
      <rect width={200} height={110} fill="url(#clay-intro-sky)" />
      <circle cx={172} cy={18} r={18} fill="rgba(255,236,190,0.22)" />
      <circle cx={172} cy={18} r={7} fill="#FFF6DE" opacity={0.9} />
      <path d="M0 98 Q20 92 40 96 T80 95 T120 96 T160 94 T200 96 V110 H0Z" fill="#2D573B" />
      <rect y={101} width={200} height={9} fill="#4A7436" />
      <path d="M10 100 Q100 -60 190 100" fill="none" stroke="rgba(255,255,255,0.3)" strokeDasharray="4 4" />
      {!shot ? (
        <g>
          <ellipse cx={x} cy={y} rx={9} ry={5} fill="url(#clay-intro-clay)" stroke="rgba(90,30,5,0.55)" strokeWidth={0.7} />
          <ellipse cx={x - 2.5} cy={y - 1.7} rx={3.6} ry={1.3} fill="rgba(255,255,255,0.55)" />
        </g>
      ) : (
        [0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k * Math.PI) / 3;
          const d = 4 + (t - 40) * 1.2;
          return <rect key={k} x={x + Math.cos(a) * d - 2} y={y + Math.sin(a) * d - 1} width={4} height={3} fill={CLAY_ORANGE} opacity={1 - (t - 40) / 20} />;
        })
      )}
      {t >= 36 ? <circle cx={x} cy={y} r={14} fill="none" stroke="#F5B82E" strokeWidth={2} opacity={shot ? 1 - (t - 40) / 20 : 1} /> : null}
      <IntroBird x={154} y={32} up={t % 8 < 4} />
      <IntroBird x={130} y={50} up={(t + 3) % 8 < 4} />
    </svg>
  );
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
  const agreed = data?.clayRev === CLAY_REV_AGREED;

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

  // clayRev 13: the first-person 3D view (the 3D engine; off unless its switch is on), under the 2D canvas.
  const three = useArenaThreeView<ClayState>(barrel ? "clayshoot" : undefined, !!data, state);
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

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = time - last;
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
          if (!view3d) game.draw(ctx, s, { width, height });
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
  const tally = useFamilyFinish((runOver || locked) && game.score(state.current) < END_OF_RUN_FX_SCORE, "clayshoot", RUN_FINISH_MS, true, OWN_END_MS["clayshoot"] ?? 0);

  if (!data) return null;

  return (
    <div ref={wrap} data-stage-column="1" data-polish="clayshoot" className="relative flex min-h-0 w-full flex-1 flex-col gap-1 select-none" style={GAME_ROOT_STYLE}>
      {barrel ? (
        // clayRev 13: the clays' pips and the hit streak on the same 22 px row (the count is the big figure on the sky).
        <div className="clay-hud-row">
          <div className="clay-hud-pips"><Pips status={hud.status} kind={state.current.schedule.kind} /></div>
          <HudPills
            testId="clayshoot-streak"
            className="clay-hud-pills"
            items={[agreed ? { id: "accuracy", label: "Accuracy", value: `${hud.accuracy}/${CLAY_AGREED.accuracy}` } : { id: "streak", label: "Streak", value: `×${hud.streak}`, ...(hud.streak > 1 ? { tone: "gold" as const } : {}) }]}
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
      <ArcadeArenaSlot width={CLAY_W} height={clayWorldHFor(data?.clayRev)} scene={barrel ? clay3dArenaScene : clayArenaScene} sceneKey={barrel ? "range" : skyReady ? "sky" : "drawn"}>
      <div
        ref={board}
        data-play-area
        data-game-arena="canvas" className="relative min-h-0 w-full flex-1"
        style={{ touchAction: "none" }}
        aria-label={`${gameDisplayName("clayshoot")} sky`}
        onPointerDown={(event) => {
          event.preventDefault();
          if (locked || submitted.current || game.isOver(state.current)) return;
          const box = board.current?.getBoundingClientRect();
          if (!box) return;
          // clayRev 13: a touch on the gun starts the reload gesture (a swipe down reloads; a tap there still shoots).
          if (barrel && event.clientY - box.top >= box.height * CLAY_GUN_ZONE) {
            gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, reloaded: false };
            return;
          }
          const shot = clayTapWorld(box, event.clientX, event.clientY, clayWorldHFor(data?.clayRev));
          if (!shot) return;
          pending.current.push({ t: 0, k: CLAY_INPUT_SHOT, a: shot.wx, b: shot.wy, c: 0, d: 0 });
        }}
        onPointerMove={(event) => {
          const g = gesture.current;
          if (!g || g.id !== event.pointerId || g.reloaded) return;
          if (event.clientY - g.y >= 16) {
            g.reloaded = true;
            if (!locked && !submitted.current && !game.isOver(state.current)) pending.current.push({ t: 0, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 });
          }
        }}
        onPointerUp={(event) => {
          const g = gesture.current;
          gesture.current = null;
          if (!g || g.id !== event.pointerId || g.reloaded) return;
          if (Math.hypot(event.clientX - g.x, event.clientY - g.y) > 12 || locked || submitted.current || game.isOver(state.current)) return;
          const box = board.current?.getBoundingClientRect();
          const shot = box ? clayTapWorld(box, g.x, g.y, clayWorldHFor(data?.clayRev)) : null;
          if (shot) pending.current.push({ t: 0, k: CLAY_INPUT_SHOT, a: shot.wx, b: shot.wy, c: 0, d: 0 });
        }}
        onPointerCancel={() => (gesture.current = null)}
      >
        {three.canvas ? <canvas ref={three.canvas} data-arena-3d="" className="pointer-events-none absolute inset-0 h-full w-full" /> : null}
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        {barrel ? (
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
              {agreed ? (
                <div className="flex flex-col">
                  <span>{gun.reloadFrom >= 0 ? "Reloading" : `${gun.sh} of ${CLAY_SHELLS}`}</span>
                  {runOver ? null : hud.next.split(": ").map((line, i) => (
                    <span key={i} data-clay-next={i} style={{ fontSize: 11, lineHeight: "13px" }}>{line}</span>
                  ))}
                </div>
              ) : <span>{gun.reloadFrom >= 0 ? "Reloading" : `${gun.sh} of ${CLAY_SHELLS}`}</span>}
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
      {barrel && <SpeedFoot><div className="range-foreground" aria-hidden="true">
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
        <RevealCaption>{result.hits} of {result.total} hit · Filled for hits, hollow for misses</RevealCaption>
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
};

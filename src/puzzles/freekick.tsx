import type { CanvasSize } from "@/lib/arcade/engine";
import { useMemo, useRef } from "react";

import { useGameLookRef } from "@/lib/skins/equipped";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  FK_AIM,
  FK_BALL_R,
  FK_M,
  FREEKICK_AIM_MAX,
  FREEKICK_BG,
  FREEKICK_CHECKPOINT_INTERVAL,
  FREEKICK_CURL_MAX,
  FREEKICK_FOCAL,
  FREEKICK_HORIZON,
  FREEKICK_INPUT_KICK,
  FREEKICK_POWER_MAX,
  FREEKICK_REV_DEALT,
  FREEKICK_REV_3,
  FREEKICK_REV_4,
  FREEKICK_REV_5,
  FREEKICK_INPUT_SHOT,
  FREEKICK_INPUT_AIM,
  FREEKICK_INPUT_CURL,
  FREEKICK_INPUT_POWER,
  FREEKICK_INPUT_STRIKE,
  FREEKICK_WORLD_H,
  FREEKICK_WORLD_W,
  fkCamSpace,
  fkCamera,
  fkKickOf,
  fkLevelOf,
  fkProject,
  freekickCheckpoint,
  type FreekickState,
} from "@/lib/arcade/freekick";
import {
  FK_V3_PRESS_Y,
  freekickAimAt,
  freekickArtGameFor,
  withFreekickLook,
  freekickCurlFromDrag,
  freekickScene,
  freekickSceneKey,
  freekickDrawnShot,
  freekickStroke,
  freekickV3Ui,
  freekickV4Ui,
  freekickViewOn,
  freekickViewToWorld,
} from "@/lib/arcade/freekick.renderer";
import { encodeFreekickRun, freekickKickSummaries, replayFreekickRun, type FreekickKickSummary } from "@/lib/duel/freekick";
import { strikeFromStroke, STRIKE_LABEL } from "@/lib/arcade/freekickStroke";
import { FREEKICK_TIME_MS, type FreekickPuzzleData } from "@/lib/duel/types";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { LAND_SVG_STYLE, RevealStats, useLandInTurn } from "@/components/puzzles/SportsRevealParts";
import { freekickSounds } from "@/lib/fx/freekickSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { FreekickV8Stage } from "./freekickV8Stage";
import { FREEKICK_REV_10, FREEKICK_REV_8, fk8Settings, type Fk8State } from "@/lib/arcade/freekickV8";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { freekickRoundEnd } from "./freekickBox";

/** Fixed intro still: a real frame of today's game (freekickRev 10's night stadium; scripts/shots/looks-stills.ts). */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <img src="/intro/freekick-v10.webp" width={210} height={280} alt="" aria-hidden="true" decoding="async" style={{ width: 210, height: 280, borderRadius: 10, display: "block" }} />
      <p className="text-center text-xs text-muted-foreground">Draw your shot from the ball: it goes where the line ends. Bow the line to bend it.</p>
    </div>
  );
}

interface StrokePoint {
  x: number;
  y: number;
  t: number;
}

/** Stroke speed (world px a ms) that maps to no power and to full power. */
const SPEED_LOW = 0.35;
const SPEED_HIGH = 3.0;
/** The bow of a stroke (its widest sideways gap from the chord, as a share of the chord) that maps to full curl. */
const BOW_FULL = 0.25;

/**
 * A stroke's kick (a = aim, b = curl, c = power), or null when it does not go through the ball or up the screen.
 * Aim: the yaw a straight ball would need to cross the goal line where the stroke's first half points. Curl: the
 * ball bends the way the finger did (a stroke bowed to the right sends it out right and back left). Power: the
 * stroke's speed, measured on this phone; only the integers are recorded and replayed.
 */
export function freekickStrokeKick(state: FreekickState, pts: readonly StrokePoint[]): PointerPayload | null {
  if (pts.length < 2) return null;
  const k = fkKickOf(state);
  const cam = fkCamera(k);
  const ball = fkProject(cam, k.bx / FK_M, FK_BALL_R / FK_M, k.bz / FK_M);
  if (!ball) return null;
  const near = Math.max(30, 3 * (FK_BALL_R / FK_M) * ball.s);
  let passes = false;
  for (let i = 1; i < pts.length && !passes; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((ball.x - a.x) * dx + (ball.y - a.y) * dy) / l2));
    if (Math.hypot(a.x + dx * t - ball.x, a.y + dy * t - ball.y) <= near) passes = true;
  }
  if (!passes && Math.hypot(pts[0]!.x - ball.x, pts[0]!.y - ball.y) > near) return null;
  const s = pts[0]!;
  const e = pts[pts.length - 1]!;
  const cx = e.x - s.x;
  const cy = e.y - s.y;
  const len = Math.hypot(cx, cy);
  if (len < 30 || cy > -15) return null;
  // The first half of the stroke by length.
  let run = 0;
  let mid = e;
  for (let i = 1; i < pts.length; i++) {
    run += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
    if (run >= len / 2) {
      mid = pts[i]!;
      break;
    }
  }
  const dx = mid.x - s.x;
  const dy = mid.y - s.y;
  if (dy > -5) return null;
  // Where the direction points at the goal line's height on screen, back to camera space.
  const goal = fkCamSpace(cam, 0, 0, 0);
  const goalY = FREEKICK_HORIZON + (FREEKICK_FOCAL * 2.2) / goal.w;
  const sx = ball.x + (dx * (goalY - ball.y)) / dy;
  const u = ((sx - FREEKICK_WORLD_W / 2) * goal.w) / FREEKICK_FOCAL;
  const ballW = fkCamSpace(cam, k.bx / FK_M, 0, k.bz / FK_M).w;
  const a = Math.round(Math.atan2(u, goal.w - ballW) * 1000);
  // The bow: the widest signed gap from the chord, right of the chord positive.
  let bow = 0;
  for (const p of pts) {
    const cross = (cx * (p.y - s.y) - cy * (p.x - s.x)) / len;
    if (Math.abs(cross) > Math.abs(bow)) bow = cross;
  }
  const b = Math.round((-bow / len / BOW_FULL) * FREEKICK_CURL_MAX);
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  const ms = Math.max(16, e.t - s.t);
  const speed = length / ms;
  const c = Math.round(((speed - SPEED_LOW) / (SPEED_HIGH - SPEED_LOW)) * FREEKICK_POWER_MAX);
  return {
    k: FREEKICK_INPUT_KICK,
    a: Math.max(-FREEKICK_AIM_MAX, Math.min(FREEKICK_AIM_MAX, a)),
    b: Math.max(-FREEKICK_CURL_MAX, Math.min(FREEKICK_CURL_MAX, b)),
    c: Math.max(0, Math.min(FREEKICK_POWER_MAX, c)),
  };
}

/** A pointer that moved less than this (world px) is a tap (freekickRev 3: aim), further a drag (curl). */
const TAP_SLOP = 12;

/**
 * freekickRev 3's pointer: a tap on the goal aims (AIM, the goal-plane point in cm), a sideways drag sets the curl
 * (CURL, previewed live), a press on the power bar starts the meter (POWER) and its release strikes (STRIKE). Aim and
 * curl can be redone until the meter starts.
 */
function v3Pointer(
  gesture: { current: { x: number; y: number; power: boolean; drag: boolean } | null },
  state: FreekickState | null,
  kind: "down" | "move" | "up",
  x: number,
  y: number,
): PointerPayload | null {
  const aiming = state !== null && state.phase === FK_AIM;
  const metering = (state?.meterAt ?? -1) >= 0;
  if (kind === "down") {
    const power = aiming && y >= FK_V3_PRESS_Y && state.aimed === 1 && !metering;
    gesture.current = { x, y, power, drag: false };
    freekickV3Ui.curl = null;
    return power ? { k: FREEKICK_INPUT_POWER, a: 0, b: 0, c: 0 } : null;
  }
  const g = gesture.current;
  if (!g) return null;
  if (!g.power && Math.hypot(x - g.x, y - g.y) > TAP_SLOP) g.drag = true;
  if (kind === "move") {
    if (g.drag && aiming && !metering) freekickV3Ui.curl = freekickCurlFromDrag(x - g.x);
    return null;
  }
  gesture.current = null;
  freekickV3Ui.curl = null;
  if (g.power) return { k: FREEKICK_INPUT_STRIKE, a: 0, b: 0, c: 0 };
  if (!aiming || metering) return null;
  if (g.drag) return { k: FREEKICK_INPUT_CURL, a: 0, b: freekickCurlFromDrag(x - g.x), c: 0 };
  const at = freekickAimAt(state, x, y);
  return at ? { k: FREEKICK_INPUT_AIM, a: at.x, b: at.y, c: 0 } : null;
}

/**
 * freekickRev 4's pointer: a stroke drawn out from the ball sets the shot (SHOT: where it ends is the target, how it
 * bends is the curl; freekickDrawnShot), redrawn freely until the meter starts; a press on the power bar starts the
 * meter (POWER) and its release strikes (STRIKE). The drawn line stays faintly on screen until the strike.
 */
function v4Pointer(
  gesture: { current: { x: number; y: number; power: boolean; drag: boolean } | null },
  stroke: { current: { x: number; y: number }[] },
  state: FreekickState | null,
  kind: "down" | "move" | "up",
  x: number,
  y: number,
): PointerPayload | null {
  const aiming = state !== null && state.phase === FK_AIM;
  const metering = (state?.meterAt ?? -1) >= 0;
  // The stroke in the camera's world px: freekickRev 4's view is zoomed (display only), the power bar is not.
  const at = state && freekickViewOn(state) ? freekickViewToWorld(x, y) : { x, y };
  if (kind === "down") {
    const power = aiming && y >= FK_V3_PRESS_Y && state.aimed === 1 && !metering;
    gesture.current = { x, y, power, drag: false };
    if (power) return { k: FREEKICK_INPUT_POWER, a: 0, b: 0, c: 0 };
    if (aiming && !metering && y < FK_V3_PRESS_Y) {
      stroke.current = [at];
      freekickV4Ui.live = [at];
    }
    return null;
  }
  const g = gesture.current;
  if (!g) return null;
  if (!g.power && stroke.current.length > 0) {
    const last = stroke.current[stroke.current.length - 1]!;
    if (Math.hypot(at.x - last.x, at.y - last.y) >= 2) stroke.current.push(at);
    if (stroke.current.length > 160) stroke.current.splice(1, 1);
    freekickV4Ui.live = stroke.current.slice();
  }
  if (kind === "move") return null;
  gesture.current = null;
  if (g.power) return { k: FREEKICK_INPUT_STRIKE, a: 0, b: 0, c: 0 };
  const pts = stroke.current;
  stroke.current = [];
  freekickV4Ui.live = null;
  if (!aiming || metering || !state) return null;
  const shot = freekickDrawnShot(state, pts);
  if (!shot) return null;
  freekickV4Ui.line = { k: state.k, pts: pts.slice() };
  // freekickRev 5: the stroke's shape picks the strike (a flick at the end dips, a straight line drives, a bend curls).
  if (state.freekickRev >= FREEKICK_REV_5) return { k: FREEKICK_INPUT_SHOT, a: shot.x, b: shot.y, c: shot.b, d: strikeFromStroke(pts, shot.b) };
  return { k: FREEKICK_INPUT_SHOT, a: shot.x, b: shot.y, c: shot.b };
}

/**
 * freekickRev 4's keys (computer layout): the mouse draws the shot as a finger; ← → ↑ ↓ nudge the drawn shot's target
 * (20 cm, Shift 5 cm; with nothing drawn the first press aims at the goal's centre), A / D its bend (10 a press), Space
 * held starts the meter and its release strikes.
 */
function v4Key(kind: "down" | "up", key: string, send: (p: PointerPayload) => void, state: FreekickState, event: KeyboardEvent): boolean {
  const k = key.length === 1 ? key.toLowerCase() : key;
  const v5 = state.freekickRev >= FREEKICK_REV_5;
  const handled = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", " ", ...(v5 ? ["s"] : [])].includes(k);
  if (!handled) return false;
  if (state.phase !== FK_AIM) return true;
  // freekickRev 5: S steps through the strike (curler, driven, dipping) on the shot drawn.
  if (v5 && k === "s") {
    if (kind === "down" && (state.meterAt ?? -1) < 0 && state.aimed === 1) send({ k: FREEKICK_INPUT_SHOT, a: state.aimX ?? 0, b: state.aimY ?? 120, c: state.curl ?? 0, d: ((state.strike ?? 0) + 1) % 3 });
    return true;
  }
  const metering = (state.meterAt ?? -1) >= 0;
  if (k === " ") {
    if (kind === "down" && !event.repeat && !metering && state.aimed === 1) send({ k: FREEKICK_INPUT_POWER, a: 0, b: 0, c: 0 });
    else if (kind === "up" && metering) send({ k: FREEKICK_INPUT_STRIKE, a: 0, b: 0, c: 0 });
    return true;
  }
  if (kind !== "down" || metering) return true;
  const first = state.aimed !== 1;
  let x = first ? 0 : (state.aimX ?? 0);
  let y = first ? 120 : (state.aimY ?? 120);
  let b = state.curl ?? 0;
  const step = event.shiftKey ? 5 : 20;
  if (k === "a" || k === "d") b = Math.max(-100, Math.min(100, b + (k === "a" ? -10 : 10)));
  else if (!first) {
    x += k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0;
    y += k === "ArrowUp" ? step : k === "ArrowDown" ? -step : 0;
  }
  freekickV4Ui.line = null;
  send({ k: FREEKICK_INPUT_SHOT, a: Math.max(-372, Math.min(372, x)), b: Math.max(11, Math.min(250, y)), c: b, ...(v5 ? { d: state.strike ?? 0 } : {}) });
  return true;
}

/**
 * freekickRev 3's keys (computer layout): ← → ↑ ↓ move the aim (20 cm, Shift 5 cm; the first press aims at the goal's
 * centre), A / D bend the curl left / right (10 a press), Space held starts the meter and its release strikes.
 */
function v3Key(kind: "down" | "up", key: string, send: (p: PointerPayload) => void, state: FreekickState, event: KeyboardEvent): boolean {
  const k = key.length === 1 ? key.toLowerCase() : key;
  const handled = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", " "].includes(k);
  if (!handled) return false;
  if (state.phase !== FK_AIM) return true;
  const metering = (state.meterAt ?? -1) >= 0;
  if (k === " ") {
    if (kind === "down" && !event.repeat && !metering && state.aimed === 1) send({ k: FREEKICK_INPUT_POWER, a: 0, b: 0, c: 0 });
    else if (kind === "up" && metering) send({ k: FREEKICK_INPUT_STRIKE, a: 0, b: 0, c: 0 });
    return true;
  }
  if (kind !== "down" || metering) return true;
  if (k === "a" || k === "d") {
    send({ k: FREEKICK_INPUT_CURL, a: 0, b: Math.max(-100, Math.min(100, (state.curl ?? 0) + (k === "a" ? -10 : 10))), c: 0 });
    return true;
  }
  const step = event.shiftKey ? 5 : 20;
  const x0 = state.aimed === 1 ? (state.aimX ?? 0) : 0;
  const y0 = state.aimed === 1 ? (state.aimY ?? 120) : 120;
  const first = state.aimed !== 1;
  const nx = first ? x0 : x0 + (k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0);
  const ny = first ? y0 : y0 + (k === "ArrowUp" ? step : k === "ArrowDown" ? -step : 0);
  send({ k: FREEKICK_INPUT_AIM, a: Math.max(-372, Math.min(372, nx)), b: Math.max(11, Math.min(250, ny)), c: 0 });
  return true;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: FreekickPuzzleData | null = puzzle.type === "freekick" ? puzzle : null;
  const latest = useRef<FreekickState | null>(null);
  // The player's own equipped football (wave 2; display only, src/lib/skins/equipped.ts).
  const [, lookRef] = useGameLookRef("freekick");
  const game = useMemo(() => {
    const art = freekickArtGameFor(data?.freekickRev, undefined, data?.level);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, s: FreekickState, size: CanvasSize) => drawingLive(() => withFreekickLook(lookRef.current, () => art.draw(ctx, s, size))) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.freekickRev, data?.level]);
  const stroke = useRef<StrokePoint[]>([]);
  const gesture = useRef<{ x: number; y: number; power: boolean; drag: boolean } | null>(null);
  const v3 = (data?.freekickRev ?? 1) >= FREEKICK_REV_3;
  const v4 = (data?.freekickRev ?? 1) >= FREEKICK_REV_4;
  const drawn = useRef<{ x: number; y: number }[]>([]);
  const now = () => (typeof performance === "undefined" ? 0 : performance.now());
  return (
    <ArcadeCanvasStage
      diagKey="freekick"
      label={gameDisplayName("freekick")}
      background={FREEKICK_BG}
      fitWorld
      scene={freekickScene}
      sceneKey={freekickSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={FREEKICK_WORLD_W}
      worldH={FREEKICK_WORLD_H}
      endHoldMs={() => finishPlaqueHoldMs("freekick")}
      game={game}
      sounds={freekickSounds}
      checkpoint={freekickCheckpoint}
      interval={FREEKICK_CHECKPOINT_INTERVAL}
      encodeRun={encodeFreekickRun}
      discrete
      inputKind={FREEKICK_INPUT_KICK}
      tickInput={(state) => {
        latest.current = state;
        return null;
      }}
      {...(v3 ? { keys: (kind: "down" | "up", key: string, send: (p: PointerPayload) => void, state: FreekickState, event: KeyboardEvent) => (v4 ? v4Key : v3Key)(kind, key, send, state, event) } : {})}
      pointer={(kind, x, y) => {
        const state = latest.current;
        if (v4) return v4Pointer(gesture, drawn, state, kind, x, y);
        if (v3) return v3Pointer(gesture, state, kind, x, y);
        if (kind === "down") {
          stroke.current = [{ x, y, t: now() }];
          freekickStroke.pts = [{ x, y }];
          freekickStroke.releasedAt = null;
          return null;
        }
        if (stroke.current.length === 0) return null;
        stroke.current.push({ x, y, t: now() });
        if (stroke.current.length > 120) stroke.current.splice(1, 1);
        freekickStroke.pts = stroke.current.map((p) => ({ x: p.x, y: p.y }));
        if (kind === "move") return null;
        freekickStroke.releasedAt = now();
        const pts = stroke.current;
        stroke.current = [];
        if (!state || state.phase !== FK_AIM) return null;
        return freekickStrokeKick(state, pts);
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

const KICK_WORD: Record<number, string> = { 1: "Goal", 2: "Saved", 3: "Wall", 4: "Missed", 5: "Short", 6: "No kick", 7: "Mistimed" };

/**
 * Each crossing as a dot on the picture, nudged apart (a few relaxation passes) so no number hides another. A goal's dot
 * stays inside the goal mouth (posts, bar and line, less its radius) and a miss's inside the picture, so kicks that went
 * in at the same spot never get pushed out past a post.
 */
function spread(kicks: readonly FreekickKickSummary[]) {
  const K = 44;
  const R = 9;
  // The goal mouth in picture px: posts at ±3.66 m, the bar 2.44 m up, the line at y 140.
  const mouth = { x0: 190 - 3.66 * K + R, x1: 190 + 3.66 * K - R, y0: 140 - 2.44 * K + R, y1: 140 - R };
  const pts = kicks
    .map((k, i) => {
      if (!k.at) return null;
      const b = k.out === 1 ? mouth : { x0: 10, x1: 370, y0: 10, y1: 150 };
      const clamp = (p: { x: number; y: number }) => {
        p.x = Math.max(b.x0, Math.min(b.x1, p.x));
        p.y = Math.max(b.y0, Math.min(b.y1, p.y));
      };
      const p = { k, i, x: 190 + k.at.x * K, y: 140 - k.at.y * K, clamp };
      clamp(p);
      return p;
    })
    .filter((p): p is { k: FreekickKickSummary; i: number; x: number; y: number; clamp: (p: { x: number; y: number }) => void } => p !== null);
  for (let pass = 0; pass < 30; pass++)
    for (const a of pts)
      for (const b of pts) {
        if (a === b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= 19) continue;
        const push = (19 - d) / 2;
        const ux = d > 0.01 ? dx / d : b.i > a.i ? 1 : -1;
        const uy = d > 0.01 ? dy / d : 0.3;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        a.clamp(a);
        b.clamp(b);
      }
  return pts;
}

/** freekickRev 5's reveal picture: the goal frame with every kick where it crossed the line, numbered. */
function KicksOnGoal({ kicks, corner }: { kicks: readonly FreekickKickSummary[]; corner?: number | undefined }) {
  const land = useLandInTurn();
  const K = 44;
  const W = 380;
  const H = 170;
  const gx = (x: number) => W / 2 + x * K;
  const gy = (y: number) => 140 - y * K;
  const half = 3.66;
  if (corner)
    return (
      // freekickRev 10's own goal: the night stadium's hexagon net, its two corner targets, and the kicks as its lamps.
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: 440, maxHeight: "24vh", borderRadius: "var(--jz-radius-sm)" }} role="img" aria-label="Where each kick crossed the goal line">
        <defs>
          <pattern id="fk-net" width={11} height={16} patternUnits="userSpaceOnUse">
            <path d="M0 0 5.5 4 11 0M5.5 4V8L0 12V16M5.5 8 11 12V16" fill="none" stroke="#DCE6FF" strokeOpacity={0.34} strokeWidth={0.9} />{/* design-lint-ignore: game art (the net) */}
          </pattern>
          <linearGradient id="fk-night" x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} stopColor="#16244A" />{/* design-lint-ignore: game art (the night) */}
            <stop offset={1} stopColor="#0A1230" />{/* design-lint-ignore: game art (the night) */}
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#fk-night)" />
        <rect y={100} width={W} height={28} fill="#142A6E" />{/* design-lint-ignore: game art (the boards) */}
        <rect y={128} width={W} height={H - 128} fill="#2C7A35" />{/* design-lint-ignore: game art (the grass) */}
        <rect y={139} width={W} height={2} fill="#E9F0EE" fillOpacity={0.8} />{/* design-lint-ignore: game art (chalk) */}
        <rect x={gx(-half)} y={gy(2.44)} width={2 * half * K} height={2.44 * K} fill="url(#fk-net)" />
        {[-1, 1].map((sd) => (
          <circle key={sd} cx={gx(sd * (half - corner - 0.04))} cy={gy(2.44 - corner - 0.04)} r={corner * K} fill="#FFCD60" fillOpacity={0.13} stroke="#FFD670" strokeOpacity={0.75} strokeWidth={2} /> // design-lint-ignore: game art (the corner targets)
        ))}
        <path d={`M${gx(-half)},141 L${gx(-half)},${gy(2.44)} L${gx(half)},${gy(2.44)} L${gx(half)},141`} fill="none" stroke="#F4F7FC" strokeWidth={5} strokeLinejoin="round" />{/* design-lint-ignore: game art (the posts) */}
        {spread(kicks).map(({ k, i, x, y }) => {
          const goal = k.out === 1;
          return (
            <g key={i} ref={land(i)} data-reveal-mark="" style={LAND_SVG_STYLE}>
              <circle cx={x} cy={y} r={9} fill={goal ? (k.target ? "#FFC24A" : "#FFFFFF") : "#1A2444"} stroke={goal ? (k.target ? "#FFE3A0" : "#C9D8FF") : "#8FA0CC"} strokeWidth={1.6} />{/* design-lint-ignore: game art (the kick lamps) */}
              <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={900} fill={goal ? "#0A1230" : "#E7EDFF"}>{/* design-lint-ignore: game art (the kick lamps) */}
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
    );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: 440, maxHeight: "24vh" }} role="img" aria-label="Where each kick crossed the goal line">
      <rect x={0} y={140} width={W} height={30} fill="var(--jz-surface-2)" />
      <rect x={gx(-half)} y={gy(2.44)} width={2 * half * K} height={2.44 * K} fill="var(--jz-surface)" />
      {/* The net: a fine mesh behind the frame. */}
      {Array.from({ length: 23 }, (_, i) => (
        <line key={`v${i}`} x1={gx(-half) + (i + 1) * 14} y1={gy(2.44)} x2={gx(-half) + (i + 1) * 14} y2={140} stroke="var(--jz-line)" strokeWidth={1} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`h${i}`} x1={gx(-half)} y1={gy(2.44) + (i + 1) * 13.4} x2={gx(half)} y2={gy(2.44) + (i + 1) * 13.4} stroke="var(--jz-line)" strokeWidth={1} />
      ))}
      <path d={`M${gx(-half)},140 L${gx(-half)},${gy(2.44)} L${gx(half)},${gy(2.44)} L${gx(half)},140`} fill="none" stroke="var(--jz-white)" strokeWidth={5} />
      {spread(kicks).map(({ k, i, x, y }) => {
        const goal = k.out === 1;
        return (
          <g key={i} ref={land(i)} data-reveal-mark="" style={LAND_SVG_STYLE}>
            <circle cx={x} cy={y} r={9} fill={goal ? "var(--jz-gold)" : "var(--jz-bg)"} stroke={goal ? "var(--jz-on-gold)" : "var(--jz-red)"} strokeWidth={2} />
            {/* 12.2 units: 10 px on a 375 px phone. */}
            <text x={x} y={y + 4.4} textAnchor="middle" fontSize={12.2} fontWeight={900} letterSpacing={i >= 9 ? -0.6 : 0} fill={goal ? "var(--jz-on-gold)" : "var(--jz-text)"}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LayeredReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "freekick") return null;
  const result = replayFreekickRun(puzzle.seed, myAnswer ?? "", puzzle.freekickRev, puzzle.level);
  const kicks = freekickKickSummaries(puzzle.seed, myAnswer ?? "", puzzle.freekickRev, puzzle.level);
  const skill = kicks.filter((k) => k.out === 1 && k.skill).length;
  const ten = (puzzle.freekickRev ?? 0) >= FREEKICK_REV_10;
  return (
    <div className="flex w-full flex-col items-center justify-start gap-2" data-freekick-reveal>
      <KicksOnGoal kicks={kicks} corner={ten ? fk8Settings(fkLevelOf(puzzle.level), puzzle.freekickRev).hoopR / 1000 : undefined} />
      <RevealStats
        stats={[
          { label: "Goals", value: result.goals, gold: true },
          { label: "Best run", value: result.best },
          { label: (puzzle.freekickRev ?? 1) >= FREEKICK_REV_8 ? "Under the wall" : "Skill shots", value: skill },
        ]}
      />
      <div className="grid w-full grid-cols-5 gap-1.5" data-kick-strip>
        {Array.from({ length: 10 }, (_, i) => {
          const k = kicks[i];
          const goal = k?.out === 1;
          return (
            <div
              key={i}
              className="flex flex-col items-center py-1"
              style={{ borderRadius: "var(--jz-radius-sm)", background: "var(--jz-surface)", border: `2px solid ${goal ? "var(--jz-gold)" : "transparent"}` }}
            >
              <span className="font-black" style={{ fontSize: 15, color: goal ? "var(--jz-gold)" : "var(--jz-text)" }}>
                {i + 1}
              </span>
              <span className="font-bold" style={{ fontSize: 11, color: "var(--jz-text-2)" }}>
                {k ? KICK_WORD[k.out] ?? "" : "—"}
              </span>
              {k && goal ? (
                <span className="font-semibold" style={{ fontSize: 10, color: "var(--jz-text-3)" }}>
                  {(puzzle.freekickRev ?? 1) >= FREEKICK_REV_8 ? (k.strike ? "Pass" : "Direct") : STRIKE_LABEL[k.strike]}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  const { puzzle, myAnswer } = props;
  if (puzzle.type !== "freekick") return null;
  if ((puzzle.freekickRev ?? 1) >= FREEKICK_REV_5) return <LayeredReveal {...props} />;
  const result = replayFreekickRun(puzzle.seed, myAnswer ?? "", puzzle.freekickRev, puzzle.level);
  // What the run did, part by part (the points are the stored score's, shown by the arcade reveal above).
  const lines = result.parts.map((part) => `${part.label}: ${part.detail}`);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.goals} of 10 scored · best {result.best} in a row
      </p>
      {lines.map((line) => (
        <p key={line} className="shrink-0 text-center font-mono text-sm text-foreground">
          {line}
        </p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same ten free kicks for everyone</p>
    </div>
  );
}

/** freekickRev 8 (comebacks build 2) plays on its own stage; every older stamp on the stage it always had. */
function StageFor(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "freekick" ? (props.puzzle.freekickRev ?? 1) : 1;
  return rev >= FREEKICK_REV_8 ? <FreekickV8Stage {...props} /> : <Stage {...props} />;
}

/** The seed is dealt on the server (freekickDeal.server.ts); every run is replayed there for scoring. */
export const freekickPuzzle: PuzzleDefinition = {
  key: "freekick",
  name: gameDisplayName("freekick"),
  category: "arcade",
  timeLimitMs: FREEKICK_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "freekick", seed: 1, freekickRev: FREEKICK_REV_DEALT }) satisfies FreekickPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage: StageFor,
  Reveal,
  roundEnd: arcadeRoundEnd<Fk8State>(freekickRoundEnd),
};

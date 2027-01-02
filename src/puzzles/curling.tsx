import { withArcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote } from "@/lib/levels/levelNotes";
import { useGameLookRef } from "@/lib/skins/equipped";
import { lookKey } from "@/lib/arcade/skins/look";
import { curlingFxFor } from "@/lib/arcade/sportsFx.renderer";
import { useEffect, useMemo, useRef, useState } from "react";

import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import {
  curlingCheckpoint,
  curlingGameFor,
  curlingStdParts,
  CURL_AIM,
  CURL_INPUT_PUSH,
  CURL_INPUT_SWEEP,
  CURL_INPUT_TAP,
  CURL_START_MAX,
  CURL_INPUT_THROW,
  CURL_TRAVEL,
  CURL_WEIGHT_MAX,
  CU,
  CURL10_PAUSE_MS,
  CURL7_PUSH_MAX,
  CURL7_PUSH_MIN,
  CURLING_REV_V10,
  CURLING_RUN_TICKS,
  CURLING_H_V5,
  CURLING_W,
  curlingWorldHFor,
  curlingScore,
  curlStonesFor,
  curlAidsFor,
  curlAimPath,
  curlDrawZone,
  curlGhostStart,
  curlPushWeight,
  curlWeightFromSwipeV3,
  HOG_NEAR,
  HOUSE_R,
  TEE_NEAR,
  type CurlingState,
} from "@/lib/arcade/curling";
import {
  curlingAmbient,
  curlingBeyond,
  curlingScene,
  curlFarHouse,
  curlStateView,
  curlUnproject,
  CURL_VIEW_AIM,
  curlInsetToSheet,
  curlMeterWeightAt,
  curlOnMeterV4,
  curlProject,
  curlViewFor,
  drawCurling,
  drawCurlingFx,
  CURLING_BG,
  CURL_PX_PER_CM_FAR,
  CURL_PRESENT,
  CURL_VIEW_V4,
  drawCurlingHudV5,
  drawCurlHallHud,
  drawCurlingFinishV5,
  type CurlAim,
} from "@/lib/arcade/curling.renderer";
import { curlAimShown } from "@/lib/arcade/curlingView";
import { BrushMeter, CURL7_PUSH_CM_PX, CURL7_PUSH_OFF_PX, CURL7_PUSH_THROW_PX, CURL7_RAIL_K, CURL7_STONE_ROW, curlHook } from "@/lib/arcade/curlingHand";
import { CurlGuideMaker, curl9AidsFor, PUSH9, push9Lift, type CurlHold } from "@/lib/arcade/curlingGuide";
import { FlickMeter, type FlickPoint } from "@/lib/arcade/flick";
import { devWarp } from "@/lib/arcade/devWarp";
import { TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { SPORTS_CHECKPOINT_INTERVAL } from "@/lib/arcade/sportsKit";
import { curlingSounds } from "@/lib/fx/gameSounds";
import { CurlFxTracker, curlEndHoldMs } from "@/lib/arcade/curlingFx";
import { demoHushed, playSlotOr } from "@/lib/sound";
import { encodeCurlingRun, replayCurlingRun } from "@/lib/duel/curling";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { CURLING10_TIME_MS, type CurlingPuzzleData } from "@/lib/duel/types";

import { CURL_FINISH_MS, CURL_HALL_PICTURES } from "@/lib/arcade/curlingHall.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeRoundEnd, scoreOutcome, WIN_SCORE } from "@/lib/roundEnd/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { storedWords } from "@/lib/roundEnd/storedWords";
import { CurlingBox } from "@/puzzles/curlingBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/**
 * Weight from a swipe's speed up the lane (world px a ms; every revision, the sim's curlWeightFromSwipeV3): about 0.95
 * is a draw to the button on curlRev 1 and 2, about 0.96 to the tee on curlRev 3's gentler line.
 */
export const curlWeightFromSwipe = curlWeightFromSwipeV3;
/** The keyboard's weight step on curlRev 3's meter (Shift: five times). */
const KEY_WEIGHT_STEP = 10;
/** curlRev 9: the ghost goes this far for each px of the finger, so a fine move is finer than the finger. */
const AIM9_GAIN = 0.75;

/** A rub's strength 1…100 from the finger's speed (world px a ms). */
function rubStrength(pxPerMs: number): number {
  return Math.max(1, Math.min(100, Math.round(pxPerMs * 45)));
}

/** Fixed intro still: the signed arena as the stone slides out (scripts/three-art/curling/README.md). */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <img src="/sports/curling-hall/intro.webp" alt="" width={132} height={150} decoding="async" className="rounded-[10px]" />
      <p className="text-center text-xs text-muted-foreground">Drag to move the ghost stone where yours should stop, then push up from below to the white mark and let go. Hold the ice to sweep through the frost: the ring shows where the stone will stop.</p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: CurlingPuzzleData | null = puzzle.type === "curling" ? puzzle : null;
  // The stored stamp picks the rules, the world's height and the controls (curlRev 2: slide the start, side brushing).
  const rev = data?.curlRev ?? 1;
  /** The level it was dealt at (none: Normal) and that level's aids: the HOUSE zone and how much aim line shows. */
  const level = data?.level;
  const aids = curlAidsFor(rev >= 4 ? level : null);
  const v2 = rev >= 2;
  /** curlRev 3: the weight meter with the draw zone and the faint aim line. */
  const v3 = rev >= 3;
  /** curlRev 4: the weight is set on the power bar (tap or drag) and the Throw button releases it; no swipe. */
  const v4 = rev >= 4;
  /**
   * curlRev 5 (the signed redesign): sweep taps anywhere on the ice while your stone runs, the red team throwing between
   * your stones, the signed HUD (STONE chip and house view top left, the power bar down the right, In / Out / Throw along
   * the bottom while aiming) and the 3D view (`view3d`, behind the 3D switch; the 2D renderer draws otherwise).
   */
  const v5 = rev >= 5;
  /** curlRev 7 (natural controls): the stone is pushed up the ice, and brushed with strokes across it. */
  const v7 = rev >= 7;
  /** curlRev 9 (the sports feel pass): drag to aim a ghost stone, push up by distance, hold to sweep; the guide says what to do. */
  const v9 = rev >= 9;
  const aids9 = curl9AidsFor(level);
  const guide9 = useMemo(() => new CurlGuideMaker(curl9AidsFor(level)), [level]);
  const hold9 = useRef<CurlHold>({ ghost: { x: 0, y: 0 }, startX: 0, turn: 0, pushPx: null, nudge: 0 });
  /** The finger: what it holds, where it landed, and what that held then. */
  const hand9 = useRef<{ mode: "aim" | "stone" | "slide" | "push" | "sweep"; x: number; y: number; from: { sx: number; sy: number }; start: number; pts: { px: number; t: number }[] } | null>(null);
  const stone9 = useRef(0);
  /** curlRev 4: the weight set on the bar (null until the first set; it stays set from throw to throw). */
  const [setWeight, setSetWeight] = useState<number | null>(null);
  /** The last aid worked out (curlRev 3): a key for the sheet and aim it was worked out for. */
  const aidKey = useRef("");
  const view = curlViewFor(rev);
  const worldH = curlingWorldHFor(rev);
  const farHouse = useMemo(() => curlFarHouse(view), [view]);
  /** Screen px a cm across on the near hog line (the start slide's step). */
  const hogK = useMemo(() => curlProject(0, HOG_NEAR, view).k, [view]);
  const aim = useRef<CurlAim>({ broomX: 0, broomY: 0, turn: 0, swipe: null, startX: 0 });
  const [turn, setTurn] = useState(0);
  /** The sim state the last frame drew (presentation only: where the moving stone is, for sweeping). */
  const seen = useRef<CurlingState | null>(null);
  /** Whether the sim is waiting for a throw (curlRev 4's Throw is greyed out while a stone travels); set on a change only. */
  const [aiming, setAiming] = useState(true);
  const aimingRef = useRef(true);
  const gesture = useRef<{ mode: "broom" | "inset" | "pending" | "slide" | "swipe" | "sweep" | "power" | "none"; x: number; y: number; bx: number; by: number; samples: { y: number; t: number }[]; lastAt: number; lastX: number; lastY: number } | null>(null);

  // The sim as rooms deal it; its draw shows the arena, the stones and what the stage holds (broom, turn, swipe, start).
  // The player's own equipped skin and world theme (wave 2; display only, src/lib/skins/equipped.ts).
  const [, lookRef] = useGameLookRef("curling");
  /** The effects observer (stage 2, display only): contacts, strokes, verdicts and the end's count (curlingFx.ts). */
  const fxTracker = useRef(new CurlFxTracker());
  const overlay3d = useRef<((ctx: CanvasRenderingContext2D, state: CurlingState, size: { width: number; height: number }) => void) | null>(null);
  const game = useMemo<ArcadeGame<CurlingState, ArcadeInputEvent | null>>(() => {
    // devWarp: development only (review shots, scripts/shots/curling-prepare-shots.ts); production plays the game as is.
    const base = devWarp("curling", curlingGameFor(rev, level));
    const fx = curlingFxFor(rev);
    const prepare = (state: CurlingState, now: number) => {
      seen.current = state;
      if ((state.phase === CURL_AIM) !== aimingRef.current) {
        aimingRef.current = state.phase === CURL_AIM;
        // curlRev 7: the power shows from the push to the release, and each push sets its own.
        if (rev >= 7 && aimingRef.current) aim.current.keyWeight = null;
        setAiming(aimingRef.current);
      }
      if (rev >= 9) {
        const h = hold9.current;
        if (state.phase === CURL_AIM && state.thrown !== stone9.current) {
          // Each stone starts from the button (curlRev 10: out to one side, so a line has to be chosen), its push from nothing;
          // the turn and the start stay as they were left.
          stone9.current = state.thrown;
          h.ghost = curlGhostStart(state);
          h.pushPx = null;
          h.nudge = 0;
        }
        const a = aim.current;
        a.aids9 = aids9;
        const g = guide9.make(state, h);
        a.guide = g;
        a.startX = h.startX;
        a.turn = h.turn;
        a.broomX = g.call.broomX;
        a.broomY = 0;
      } else if (rev >= 3 && state.phase === CURL_AIM) {
        // The meter's draw zone and the aim line, worked out again only when the sheet or the aim changes.
        const a = aim.current;
        const sx = Math.round(a.startX ?? 0);
        const bx = Math.round(a.broomX);
        const by = Math.round(a.broomY);
        const key = `${state.thrown}:${state.restTick}:${sx}:${bx}:${by}:${a.turn}`;
        if (key !== aidKey.current) {
          aidKey.current = key;
          // A level without the HOUSE zone (Expert) shows none, and its aim line only as far as the level allows
          // (Easy the whole path, Expert none); the line follows the zone's tee weight as today.
          const zone = curlDrawZone(sx, bx, by, a.turn, rev);
          a.zone = aids.houseZone ? zone : null;
          const part = aids.aimPart;
          const w = zone?.tee ?? 316;
          // curlRev 5 on: the level's share of the path the raised camera shows (curlingView.ts).
          a.path = !part ? null : rev >= 5 ? curlAimShown(curlAimPath(state, sx, bx, by, w, a.turn, 1), part) : curlAimPath(state, sx, bx, by, w, a.turn, part);
        }
      }
      fxTracker.current.observe(state, now);
      // The end's count: a tick as each counting stone lights, a step higher each time.
      const tracker = fxTracker.current;
      tracker.cues.forEach(() => {
        if (!demoHushed()) playSlotOr("curling.countTick", "tick", 0.7, 1 + 0.06 * (tracker.lit - 1));
      });
    };
    // The 3D view's 2D layer (curling3d.ts calls it as its overlay; shared through CURL_PRESENT while mounted): the same
    // aids, observer and HUD as the 2D frame.
    overlay3d.current = (ctx, state, size) => {
      const now = performance.now();
      prepare(state, now);
      ctx.save();
      ctx.scale(size.width / CURLING_W, size.height / worldH);
      withArcadeFx(fx, (c, st: CurlingState) => {
        if (st.rev >= 7) {
          // curlRev 7: the hanging screen and the push's power; the round's end has no words over it.
          const end = roundEndNow("curling");
          drawCurlHallHud(c, st, aim.current, { end, endMs: !end ? 0 : end.phase === "finish" ? now - end.startedAt : 1e6 });
          return;
        }
        drawCurlingHudV5(c, st, aim.current, now);
        if (fxTracker.current.end) drawCurlingFinishV5(c, st, fxTracker.current, now, CURL_PRESENT.shotAt);
        curlingBeyond(st, lookRef.current);
      })(ctx, state, { width: CURLING_W, height: worldH });
      ctx.restore();
    };
    return {
      ...base,
      draw: (ctx, state) => {
        const now = performance.now();
        prepare(state, now);
        const tracker = fxTracker.current;
        withArcadeFx(fx, (c, st: CurlingState) => {
          drawCurling(c, st, aim.current, lookRef.current);
          if (rev >= 5) curlingBeyond(st, lookRef.current);
          // The effects over the world (stage 2), under the success layer's labels.
          drawCurlingFx(c, st, tracker, now);
        })(ctx, state, { width: CURLING_W, height: worldH });
      },
    };
  }, [rev, worldH, level, aids, aids9, guide9]);
  useEffect(() => {
    if (v7) preloadSportsSprites("curling-hall", [...CURL_HALL_PICTURES]);
  }, [v7]);
  // The 3D view's hooks belong to the mounted stage only (curlRev 5).
  useEffect(() => {
    if (!v5) return;
    CURL_PRESENT.aim = aim.current;
    CURL_PRESENT.fx = fxTracker.current;
    CURL_PRESENT.overlay = (ctx, state, size) => overlay3d.current?.(ctx, state, size);
    return () => {
      if (CURL_PRESENT.aim === aim.current) {
        CURL_PRESENT.aim = null;
        CURL_PRESENT.fx = null;
        CURL_PRESENT.overlay = null;
      }
    };
  }, [v5]);

  const setStart = (x: number) => {
    aim.current.startX = Math.max(-CURL_START_MAX, Math.min(CURL_START_MAX, x));
  };
  const throwPayload = (weight: number): PointerPayload => {
    aim.current.lastRelease = weight;
    // curlRev 4: the power bar's marker stays where it was set.
    if (!v4) aim.current.keyWeight = null;
    return throwPayloadOf(weight);
  };
  /**
   * curlRev 4: the power marker clicks into place (stage 2): the marker's snap and the notch tone, the brighter one with
   * the marker in the gold HOUSE zone. On a tap or the end of a drag on the bar, and each − / + press.
   */
  const notch = () => {
    const a = aim.current;
    if (a.keyWeight == null) return;
    a.snapAt = performance.now();
    const inHouse = !!a.zone && a.keyWeight >= a.zone.lo && a.keyWeight <= a.zone.hi;
    if (inHouse) playSlotOr("curling.powerNotchHouse", "tick", 1, 1.25);
    else playSlotOr("curling.powerNotch", "tick", 0.55);
  };
  /** curlRev 4: set the bar's weight (the marker, the meter's fill and the Throw button follow it). */
  const setBar = (w: number) => {
    const weight = Math.max(1, Math.min(CURL_WEIGHT_MAX, Math.round(w)));
    aim.current.keyWeight = weight;
    setSetWeight(weight);
  };
  const throwPayloadOf = (weight: number): PointerPayload => ({
    k: CURL_INPUT_THROW,
    a: Math.round(aim.current.broomX),
    b: Math.round(aim.current.broomY),
    c: weight * 2 + aim.current.turn,
    ...(v2 ? { d: Math.round(aim.current.startX ?? 0) } : {}),
  });

  const setBroom = (x: number, y: number) => {
    aim.current.broomX = Math.max(-200, Math.min(200, x));
    aim.current.broomY = Math.max(-183, Math.min(183, y));
  };

  /** curlRev 7's finger: what it holds, where it landed, and the push or stroke so far. */
  const hand = useRef<{ mode: "target" | "inset" | "stone" | "slide" | "push" | "brush"; x: number; y: number; bx: number; by: number; pts: FlickPoint[]; sent: number; at: number; rub: BrushMeter } | null>(null);
  const meter = useRef(new FlickMeter()).current;
  /** The turn picked before the push (a hook changes it only while it lasts). */
  const picked = useRef(0);
  const letGo = (): PointerPayload => {
    aim.current.pushing = false;
    aim.current.keyWeight = null;
    pickTurn(picked.current);
    return { k: CURL_INPUT_PUSH, a: 0, b: Math.round(aim.current.startX ?? 0), c: 0 };
  };
  const pointer7 = (kind: "down" | "move" | "up", x: number, y: number, at: number): PointerPayload | null => {
    const s = seen.current;
    if (!s) return null;
    if (kind === "down") {
      hand.current = null;
      const start = { x, y, bx: 0, by: 0, pts: [{ x, y, t: at }], sent: 0, at, rub: new BrushMeter(x, y) };
      if (s.phase === CURL_TRAVEL) {
        hand.current = { ...start, mode: "brush" };
        aim.current.brush = { x, y, at: performance.now() };
      } else if (s.phase === CURL_AIM) {
        const inset = curlInsetToSheet(x, y, rev);
        if (inset) {
          setBroom(inset.x, inset.y);
          hand.current = { ...start, mode: "inset" };
        } else if (y < CURL7_STONE_ROW) {
          // On the target it comes with the finger; elsewhere in the house it goes there.
          const b = curlProject(aim.current.broomX, aim.current.broomY, CURL_VIEW_AIM);
          const near = Math.hypot(b.sx - x, b.sy - y) <= 44;
          hand.current = { ...start, mode: "target", bx: near ? b.sx - x : 0, by: near ? b.sy - y : 0 };
        } else {
          meter.start(x, y, at);
          hand.current = { ...start, mode: "stone", bx: aim.current.startX ?? 0 };
        }
      }
    }
    const g = hand.current;
    if (!g) return null;
    if (g.mode === "brush") {
      if (s.phase !== CURL_TRAVEL || s.active < 0) return null;
      aim.current.brush = kind === "up" ? null : { x, y, at: performance.now() };
      // Only a stroke on the ice ahead of the stone brushes.
      const ahead = y <= curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, curlStateView(s)).sy + 12;
      if (!g.rub.move(x, y, ahead) || !s.live[s.active]) return null;
      return { k: CURL_INPUT_TAP, a: 1, b: 0, c: 0 };
    }
    if (s.phase !== CURL_AIM) return null;
    if (g.mode === "inset") {
      const p = curlInsetToSheet(x, y, rev);
      if (p) setBroom(p.x, p.y);
    } else if (g.mode === "target") {
      const p = curlUnproject(x + g.bx, y + g.by, CURL_VIEW_AIM);
      if (p) setBroom(p.x, p.y);
    } else {
      if (kind !== "down") {
        meter.move(x, y, at);
        const end = g.pts.at(-1)!;
        if (end.x !== x || end.y !== y) g.pts.push({ x, y, t: at });
        while (g.pts.length > 2 && at - g.pts[1]!.t > 400) g.pts.shift();
      }
      if (g.mode === "stone" && Math.hypot(x - g.x, y - g.y) >= CURL7_PUSH_OFF_PX) {
        if (Math.abs(x - g.x) > Math.abs(y - g.y)) g.mode = "slide";
        else if (y < g.y) {
          g.mode = "push";
          aim.current.pushing = true;
          picked.current = aim.current.turn;
        }
      }
      if (g.mode === "slide") setStart(g.bx + (x - g.x) / CURL7_RAIL_K);
      if (g.mode === "push") {
        const push = meter.lift(at);
        const up = push && push.vy < 0 && push.speed >= CURL7_PUSH_MIN && g.y - y >= CURL7_PUSH_THROW_PX;
        const hook = up ? curlHook(g.pts) : null;
        const turnNow = hook ?? picked.current;
        if (turnNow !== aim.current.turn) pickTurn(turnNow);
        // The power is the push's own, as it stands: what the bar shows as the finger lifts is what is thrown.
        const weight = up ? curlPushWeight(push.speed) : null;
        aim.current.keyWeight = weight ?? 1;
        if (kind === "up") {
          hand.current = null;
          if (weight === null) return letGo();
          aim.current.pushing = false;
          return throwPayload(weight);
        }
        const out = Math.max(1, Math.min(CURL7_PUSH_MAX, Math.round((g.y - y) * CURL7_PUSH_CM_PX)));
        if (out !== g.sent && at - g.at >= (g.sent ? 33 : 0)) {
          g.sent = out;
          g.at = at;
          return { k: CURL_INPUT_PUSH, a: out, b: Math.round(aim.current.startX ?? 0), c: 0 };
        }
      }
    }
    if (kind === "up") hand.current = null;
    return null;
  };

  /* -------------------------------- curlRev 9's hand -------------------------------- */
  const throw9 = (): PointerPayload | null => {
    const h = hold9.current;
    const weight = guide9.weight(h);
    h.pushPx = null;
    if (weight === null) return null;
    return { k: CURL_INPUT_THROW, a: guide9.calls(h).broomX, b: 0, c: weight * 2 + h.turn, d: h.startX };
  };
  const ghostTo = (x: number, y: number) => {
    hold9.current.ghost = { x: Math.round(Math.max(-170, Math.min(170, x))), y: Math.round(Math.max(-150, Math.min(260, y))) };
  };
  const pointer9 = (kind: "down" | "move" | "up", x: number, y: number, at: number): PointerPayload | null => {
    const s = seen.current;
    if (!s) return null;
    const h = hold9.current;
    if (kind === "down") {
      const from = curlProject(h.ghost.x, h.ghost.y, CURL_VIEW_AIM);
      const mode = s.phase === CURL_AIM ? (y < CURL7_STONE_ROW ? "aim" : "stone") : "sweep";
      hand9.current = { mode, x, y, from, start: h.startX, pts: [] };
      return mode === "sweep" && s.phase === CURL_TRAVEL ? { k: CURL_INPUT_TAP, a: 1, b: 0, c: 0 } : null;
    }
    const g = hand9.current;
    if (!g) return null;
    if (kind === "up") hand9.current = null;
    if (g.mode === "sweep") {
      if (s.phase !== CURL_TRAVEL) return null;
      if (kind === "up") return { k: CURL_INPUT_TAP, a: 0, b: 0, c: 0 };
      // A finger already down as the stone is let go sweeps from there.
      return s.sweep === 0 && s.travelTicks < 20 ? { k: CURL_INPUT_TAP, a: 1, b: 0, c: 0 } : null;
    }
    if (s.phase !== CURL_AIM) {
      h.pushPx = null;
      return null;
    }
    if (g.mode === "aim") {
      // The ghost goes the way the finger goes, a little less far, from wherever it lands: it never jumps to it.
      const p = curlUnproject(g.from.sx + (x - g.x) * AIM9_GAIN, g.from.sy + (y - g.y) * AIM9_GAIN, CURL_VIEW_AIM);
      if (p) ghostTo(p.x, p.y);
      return null;
    }
    const up = g.y - y;
    const across = Math.abs(x - g.x);
    if (g.mode === "stone" && Math.hypot(across, up) >= CURL7_PUSH_OFF_PX) g.mode = across > 1.6 * Math.abs(up) ? "slide" : "push";
    if (g.mode === "slide") h.startX = Math.round(Math.max(-CURL_START_MAX, Math.min(CURL_START_MAX, g.start + (x - g.x) / CURL7_RAIL_K)));
    if (g.mode !== "push") return null;
    const was = h.pushPx;
    h.pushPx = Math.max(0, Math.min(PUSH9.most, up));
    // The mark is felt: one tick as the push comes onto it.
    const on = (px: number | null) => px !== null && Math.abs(px - PUSH9.call) <= PUSH9.hold;
    if (kind === "move") {
      if (on(h.pushPx) && !on(was)) playSlotOr("curling.powerNotchHouse", "tick", 1, 1.25);
      g.pts.push({ px: h.pushPx, t: at });
      if (g.pts.length > 40) g.pts.shift();
      return null;
    }
    h.pushPx = push9Lift(g.pts, h.pushPx, at);
    return throw9();
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number, at: number): PointerPayload | null => {
    if (v9) return pointer9(kind, x, y, at);
    if (v7) return pointer7(kind, x, y, at);
    const s = seen.current;
    const now = performance.now();
    if (!s) return null;
    if (kind === "down") {
      if (v5 && s.phase === CURL_TRAVEL) {
        // curlRev 5: a sweep tap (anywhere on the ice: the stage cannot know where a 3D camera shows the stone, so every
        // tap counts the same in 2D and 3D); its ripple opens where the finger landed.
        const taps = (aim.current.taps ??= []);
        taps.push({ x, y, at: now });
        if (taps.length > 8) taps.shift();
        gesture.current = { mode: "none", x, y, bx: 0, by: 0, samples: [], lastAt: now, lastX: x, lastY: y };
        return s.live[s.active] ? { k: CURL_INPUT_TAP, a: 1, b: 0, c: 0 } : null;
      }
      if (s.phase === CURL_TRAVEL) {
        gesture.current = { mode: "sweep", x, y, bx: 0, by: 0, samples: [], lastAt: now, lastX: x, lastY: y };
        return null;
      }
      if (s.phase !== CURL_AIM) return null;
      const inInset = curlInsetToSheet(x, y, rev);
      if (v4 && curlOnMeterV4(x, y, rev)) {
        // curlRev 4: a tap or drag on the power bar sets the weight.
        setBar(curlMeterWeightAt(y, rev));
        gesture.current = { mode: "power", x, y, bx: 0, by: 0, samples: [], lastAt: now, lastX: x, lastY: y };
      } else if (inInset) {
        setBroom(inInset.x, inInset.y);
        gesture.current = { mode: "inset", x, y, bx: 0, by: 0, samples: [], lastAt: now, lastX: x, lastY: y };
      } else if (!v5 && y <= farHouse.bottom) {
        // A drag near the far house moves the broom (across at the house's own scale; along it coarser).
        gesture.current = { mode: "broom", x, y, bx: aim.current.broomX, by: aim.current.broomY, samples: [], lastAt: now, lastX: x, lastY: y };
      } else {
        // curlRev 2: sideways first slides the stone along the hog line; upwards first is the throw's swipe.
        gesture.current = { mode: v2 ? "pending" : "swipe", x, y, bx: aim.current.startX ?? 0, by: 0, samples: [{ y, t: now }], lastAt: now, lastX: x, lastY: y };
      }
      return null;
    }
    const g = gesture.current;
    if (!g) return null;
    if (g.mode === "pending") {
      g.samples.push({ y, t: now });
      const dx = x - g.x;
      const dy = y - g.y;
      // curlRev 4 has no swipe: only a sideways drag (the start slide) does anything here.
      if (Math.hypot(dx, dy) >= 10) g.mode = Math.abs(dx) > Math.abs(dy) ? "slide" : v4 ? "none" : "swipe";
    }
    if (g.mode === "power") {
      if (s.phase === CURL_AIM) setBar(curlMeterWeightAt(y, rev));
    } else if (g.mode === "slide") {
      setStart(g.bx + (x - g.x) / hogK);
    } else if (g.mode === "inset") {
      const p = curlInsetToSheet(x, y, rev);
      if (p) setBroom(p.x, p.y);
    } else if (g.mode === "broom") {
      setBroom(g.bx + (x - g.x) / CURL_PX_PER_CM_FAR, g.by + (y - g.y) * 6);
    } else if (g.mode === "swipe") {
      if (g.samples[g.samples.length - 1]?.t !== now) g.samples.push({ y, t: now });
      while (g.samples.length > 2 && now - g.samples[0]!.t > 140) g.samples.shift();
      const first = g.samples[0]!;
      const v = (first.y - y) / Math.max(8, now - first.t);
      aim.current.swipe = g.y - y > 12 ? curlWeightFromSwipe(v) : null;
    } else if (g.mode === "sweep") {
      // curlRev 1: rubbing ahead of the moving stone. curlRev 2: rubbing anywhere, on its left or its right (the side
      // bends it that way). A stroke every 70 ms while the finger moves, its strength the finger's speed.
      const stone = s.active >= 0 ? curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, view) : null;
      const dt = now - g.lastAt;
      if (s.phase === CURL_TRAVEL && stone && (v2 || y < stone.sy) && dt >= 70) {
        const speed = Math.hypot(x - g.lastX, y - g.lastY) / dt;
        g.lastAt = now;
        g.lastX = x;
        g.lastY = y;
        if (speed > 0.05) return { k: CURL_INPUT_SWEEP, a: rubStrength(speed), b: v2 ? (x < stone.sx ? -1 : 1) : 0, c: 0 };
      }
    }
    if (kind === "up") {
      gesture.current = null;
      if (g.mode === "power" && s.phase === CURL_AIM) notch();
      if (g.mode === "swipe") {
        const w = aim.current.swipe;
        aim.current.swipe = null;
        if (w !== null && g.y - y >= 40 && s.phase === CURL_AIM) return throwPayload(w);
      }
    }
    return null;
  };

  const pickTurn = (t: number) => {
    aim.current.turn = t;
    setTurn(t);
  };

  const turn9 = (t: number) => {
    hold9.current.turn = t;
    pickTurn(t);
  };

  return (
    <div data-stage-column="2" className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <ArcadeCanvasStage
        diagKey="curling"
        label={gameDisplayName("curling")}
        background={CURLING_BG}
        fitWorld
        scene={(ctx, sceneView) => curlingScene(ctx, sceneView, rev, lookRef.current)}
        sceneKey={() => lookKey(lookRef.current)}
        {...(v5 ? { ambient: curlingAmbient } : {})}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={CURLING_W}
        worldH={worldH}
        game={game}
        view3d={v5 ? "curling" : undefined}
        look3d={lookRef}
        view3dFill={v7}
        sounds={curlingSounds}
        endHoldMs={curlEndHoldMs}
        checkpoint={curlingCheckpoint}
        // curlRev 6: the clock is the player's own; it stands still while the red team throws.
        clockTick={rev >= 6 ? (s) => s.clock ?? s.tick : undefined}
        interval={SPORTS_CHECKPOINT_INTERVAL}
        encodeRun={encodeCurlingRun}
        discrete
        pointer={pointer}
        // The phone took the touch: a push is let go of, never thrown; a sweep stops.
        cancelPointer={() => {
          const sweeping = hand9.current?.mode === "sweep", pushing = hand.current?.mode === "push";
          hand9.current = null;
          hand.current = null;
          gesture.current = null;
          hold9.current.pushPx = null;
          return sweeping ? { k: CURL_INPUT_TAP, a: 0, b: 0, c: 0 } : pushing ? letGo() : null;
        }}
        keys={(kind, key, send, state, event) => {
          // Desktop: ←/→ move the broom (while a stone travels, brush its left / right side on curlRev 2), A / D slide
          // the start (curlRev 2), I / O pick the turn, Enter throws a draw weight, S sweeps.
          // curlRev 3: − / + set the weight on the meter (from the draw zone's mark), Enter throws it.
          // curlRev 4: − / + set the power bar's weight (from the draw zone's mark the first time), Enter throws it.
          // curlRev 7: the same keys; Space or S is one brush stroke.
          // curlRev 9: the arrows move the ghost stone, − / + the push either side of its mark, Enter throws, Space or S held sweeps.
          if (v9) {
            const h = hold9.current;
            const sweeps = key === " " || key === "s";
            if (sweeps && state.phase === CURL_TRAVEL && (kind === "down") !== state.sweep > 0) send({ k: CURL_INPUT_TAP, a: kind === "down" ? 1 : 0, b: 0, c: 0 });
            if (kind === "down" && state.phase === CURL_AIM) {
              const far = event.shiftKey ? 15 : 4;
              if (key === "ArrowLeft" || key === "ArrowRight") ghostTo(h.ghost.x + (key === "ArrowLeft" ? -far : far), h.ghost.y);
              else if (key === "ArrowUp" || key === "ArrowDown") ghostTo(h.ghost.x, h.ghost.y + (key === "ArrowUp" ? -far : far));
              else if (key === "a" || key === "d") h.startX = Math.max(-CURL_START_MAX, Math.min(CURL_START_MAX, h.startX + (key === "a" ? -1 : 1) * (event.shiftKey ? 20 : 5)));
              else if (key === "i" || key === "o") turn9(key === "i" ? 0 : 1);
              else if (key === "-" || key === "=" || key === "+") h.nudge = Math.max(-300, Math.min(684, h.nudge + (key === "-" ? -1 : 1) * KEY_WEIGHT_STEP * (event.shiftKey ? 5 : 1)));
              else if (key === "Enter") {
                const t = throw9();
                if (t) send(t);
              }
            }
            return sweeps || ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "i", "o", "a", "d", "-", "=", "+"].includes(key);
          }
          // curlRev 5: Space or S taps the ice while your stone runs (a sweep tap); ← / → only move the target.
          if (v5 && kind === "down" && (key === " " || key === "s") && state.phase === CURL_TRAVEL) {
            send({ k: CURL_INPUT_TAP, a: 1, b: 0, c: 0 });
            return true;
          }
          if (kind !== "down") return [" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "i", "o", "s", ...(v2 ? ["a", "d"] : []), ...(v3 ? ["-", "=", "+"] : [])].includes(key);
          if (v2 && !v5 && (key === "ArrowLeft" || key === "ArrowRight") && state.phase === CURL_TRAVEL) send({ k: CURL_INPUT_SWEEP, a: 60, b: key === "ArrowLeft" ? -1 : 1, c: 0 });
          else if (key === "ArrowLeft" || key === "ArrowRight") setBroom(aim.current.broomX + (key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 10 : 2), aim.current.broomY);
          else if (key === "ArrowUp" || key === "ArrowDown") setBroom(aim.current.broomX, aim.current.broomY + (key === "ArrowUp" ? -5 : 5));
          else if (v2 && (key === "a" || key === "d")) setStart((aim.current.startX ?? 0) + (key === "a" ? -1 : 1) * (event.shiftKey ? 20 : 5));
          else if (key === "i" || key === "o") pickTurn(key === "i" ? 0 : 1);
          else if (v3 && (key === "-" || key === "=" || key === "+") && state.phase === CURL_AIM) {
            const from = aim.current.keyWeight ?? aim.current.zone?.tee ?? 316;
            const next = Math.max(1, Math.min(CURL_WEIGHT_MAX, from + (key === "-" ? -1 : 1) * KEY_WEIGHT_STEP * (event.shiftKey ? 5 : 1)));
            if (v4) {
              setBar(next);
              notch();
            } else aim.current.keyWeight = next;
          } else if (v7 && key === "Enter" && state.phase === CURL_AIM) {
            if (!aim.current.pushing) send(throwPayload((aim.current.keyWeight ??= aim.current.zone?.tee ?? 316)));
          } else if (key === "Enter" && state.phase === CURL_AIM) send(throwPayload(v3 ? (aim.current.keyWeight ?? aim.current.zone?.tee ?? 316) : 306));
          else if (key === "s" && !v5 && state.phase === CURL_TRAVEL) send({ k: CURL_INPUT_SWEEP, a: 60, b: 0, c: 0 });
          else return false;
          return true;
        }}
        footer={v4 ? undefined : () => turnButtons(null)}
        overlay={
          // curlRev 7 has no row: the push throws, and the hook at its end picks the turn.
          v9
            ? () => (aiming ? curlButton9() : null)
            : v7
            ? undefined
            : v5
            ? (send) =>
                // curlRev 5 (the signed mockup): In, Out and Throw along the bottom of the arena, 12 px in, while aiming
                // only (a tap on the ice while the stone runs is a sweep tap; the row would catch it). The row ends at
                // least 12 px above env(safe-area-inset-bottom), as curlRev 4's.
                aiming ? (
                  <div className="pointer-events-none absolute inset-x-3" style={{ top: CURL_TURN_ROW_TOP_V5 }}>
                    {turnButtonsV5(send)}
                  </div>
                ) : null
            : v4
            ? (send) => (
                // curlRev 4: In, Out and Throw over the ice below the near hog line, drawn in the arena so the world reaches
                // the bottom. Since 3 Nov 2026 (Joe's phone note: too close to the red line) the row is centred between the
                // hog line (world y 470) and the near house's blue ring (world y 590, drawn by the scene below the 540-row
                // world): its top is CURL_TURN_ROW_MID of the world's height (the slot is a size container, the world
                // top-anchored at the slot's scale) less half the row, and never lower than the slot's bottom less the row
                // and the home-bar lift (the row ends at least 12 px above env(safe-area-inset-bottom): the arena ends 16 px
                // above the screen's bottom, so the lift is the inset less 4 px). Only the buttons take a touch; a rub beside
                // them reaches the canvas (brushing).
                <div className="pointer-events-none absolute inset-x-1" style={{ top: CURL_TURN_ROW_TOP }}>
                  {turnButtons(send)}
                </div>
              )
            : undefined
        }
        overlayBelowWorld={v4 && !v9}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </div>
  );

  /** curlRev 9: which way the stone curls, one press to change it; the way on the ice answers at once. */
  function curlButton9() {
    return (
      <div className="pointer-events-none absolute left-3" style={{ top: CURL_TURN_ROW_TOP_V5 }}>
        <button
          type="button"
          aria-label={turn === 0 ? "Curls right. Press to curl left" : "Curls left. Press to curl right"}
          disabled={locked}
          onPointerDown={(event) => {
            event.preventDefault();
            turn9(turn === 0 ? 1 : 0);
          }}
          data-game-controls="turn"
          className="pointer-events-auto h-[44px] touch-none select-none rounded-[14px] border-2 border-[var(--jz-gold)] bg-[var(--jz-bg)]/90 px-3 text-sm font-extrabold text-[var(--jz-text)]"
        >
          {turn === 0 ? "Curls right ↷" : "↶ Curls left"}
        </button>
      </div>
    );
  }

  /** curlRev 5's row (the signed mockup): 52 px buttons, 8 px apart; In gold-edged when picked, Throw in gold. */
  function turnButtonsV5(send: (payload: PointerPayload) => void) {
    const live = curlThrowLive(setWeight, aiming);
    return (
      <div data-game-controls="turn" className={`grid h-[52px] shrink-0 touch-none select-none grid-cols-3 gap-2`}>
        {(["In", "Out"] as const).map((label, t) => (
          <button
            key={label}
            type="button"
            aria-pressed={turn === t}
            aria-label={`${label}-turn`}
            disabled={locked}
            onPointerDown={(event) => {
              event.preventDefault();
              pickTurn(t);
            }}
            className={`pointer-events-auto h-[52px] rounded-[14px] border-2 text-base font-extrabold tracking-wide ${
              turn === t ? "border-[var(--jz-gold)] bg-[var(--jz-bg)]/90 text-[var(--jz-text)]" : "border-white/15 bg-[var(--jz-surface)]/80 text-[var(--jz-text)]"
            }`}
          >
            {label === "In" ? "↻ In" : "↺ Out"}
          </button>
        ))}
        <button
          type="button"
          aria-label="Throw"
          data-throw-state={curlThrowState(setWeight, aiming)}
          disabled={locked || !live}
          onPointerDown={(event) => {
            event.preventDefault();
            const s = seen.current;
            const w = aim.current.keyWeight;
            if (s && s.phase === CURL_AIM && w != null) send(throwPayload(w));
          }}
          className={`pointer-events-auto h-[52px] rounded-[14px] text-base font-extrabold tracking-wide ${
            live ? "bg-[image:var(--jz-gold-metal)] text-[var(--jz-on-gold)]" : "border border-white/10 bg-[var(--jz-surface)]/80 text-white/40"
          }`}
        >
          Throw
        </button>
      </div>
    );
  }

  function turnButtons(send: ((payload: PointerPayload) => void) | null) {
    return (
          // The polish plan's C4.9 (20 Nov 2026): on curlRev 4, where the row sits over the ice, a dark backing strip
          // behind it, so the buttons read off the sheet.
          <div
            data-game-controls="turn"
            className={`grid h-12 shrink-0 touch-none select-none ${v4 ? "grid-cols-3 rounded-2xl" : "grid-cols-2"} gap-3 px-1`}
            style={v4 ? { background: "color-mix(in srgb, var(--jz-bg) 58%, transparent)" } : undefined}
          >
            {(["In", "Out"] as const).map((label, t) => (
              <button
                key={label}
                type="button"
                aria-pressed={turn === t}
                aria-label={`${label}-turn`}
                disabled={locked}
                onPointerDown={(event) => {
                  event.preventDefault();
                  pickTurn(t);
                }}
                className={`pointer-events-auto h-12 rounded-xl border text-base font-bold tracking-wide transition-colors ${
                  // curlRev 4 draws the row over the ice: solid dark buttons so the labels read on white.
                  turn === t
                    ? v4
                      ? "border-[#E8B53A] bg-[#0B1222]/90 text-[#FFE29A]"
                      : "border-[#E8B53A] bg-[#E8B53A]/20 text-[#FFE29A]"
                    : v4
                      ? "border-white/20 bg-[#0B1222]/80 text-white/80"
                      : "border-white/15 bg-black/40 text-white/70"
                }`}
              >
                {label === "In" ? "↻ In" : "↺ Out"}
              </button>
            ))}
            {v4 && send && (
              <button
                type="button"
                aria-label="Throw"
                data-throw-state={curlThrowState(setWeight, aiming)}
                disabled={locked || !curlThrowLive(setWeight, aiming)}
                onPointerDown={(event) => {
                  event.preventDefault();
                  const s = seen.current;
                  const w = aim.current.keyWeight;
                  if (s && s.phase === CURL_AIM && w != null) send(throwPayload(w));
                }}
                className={`pointer-events-auto h-12 rounded-xl border text-base font-bold tracking-wide transition-colors ${
                  // Greyed out (the Sports overhaul): a flat grey face while a stone travels or before a weight is set.
                  !curlThrowLive(setWeight, aiming) ? "border-white/10 bg-[#2A3140]/90 text-white/40" : "border-[#E8B53A] bg-[#E8B53A] text-[#1A1205]"
                }`}
              >
                Throw
              </button>
            )}
          </div>
    );
  }
}

/** curlRev 4's Throw is live only with a weight set and the sim waiting for a throw (greyed out while a stone travels). */
export function curlThrowLive(setWeight: number | null, aiming: boolean): boolean {
  return setWeight !== null && aiming;
}

/** What the Throw button reads as (data-throw-state): "travel" while a stone runs, "unset" before a weight is set, else "live". */
export function curlThrowState(setWeight: number | null, aiming: boolean): "live" | "travel" | "unset" {
  if (!aiming) return "travel";
  return setWeight === null ? "unset" : "live";
}

/** curlRev 4's turn row (display only): its centre between the near hog line and the near house, as a share of the world's height. */
export const CURL_TURN_ROW_MID = (curlProject(0, HOG_NEAR, CURL_VIEW_V4).sy + curlProject(0, TEE_NEAR - HOUSE_R, CURL_VIEW_V4).sy) / 2 / CURL_VIEW_V4.h;
/** The row's top: the world's height (min(100cqh, 100cqw × h ÷ w)) at CURL_TURN_ROW_MID less half the 48 px row, clamped above the slot's bottom. */
export const CURL_TURN_ROW_TOP = `min(calc(min(100cqh, 100cqw * ${CURL_VIEW_V4.h} / ${CURL_VIEW_V4.w}) * ${CURL_TURN_ROW_MID.toFixed(4)} - 24px), calc(100cqh - 48px - max(0px, calc(env(safe-area-inset-bottom, 0px) - 4px))))`;

/**
 * curlRev 5's row: its top 52 px above the world's bottom (the world is top-anchored at min(100cqh, 100cqw × 720 ÷ 390)), so
 * it sits along the arena's bottom edge on every phone and never in the slot below a shorter world; never lower than the
 * slot's bottom less the row and the home-bar lift.
 */
export const CURL_TURN_ROW_TOP_V5 = `min(calc(min(100cqh, 100cqw * ${CURLING_H_V5} / ${CURLING_W}) - 52px), calc(100cqh - 52px - max(0px, calc(env(safe-area-inset-bottom, 0px) - 4px))))`;

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "curling") return null;
  const result = replayCurlingRun(puzzle.seed, myAnswer ?? "", puzzle.curlRev, puzzle.level);
  const parts = curlingStdParts(result.state) ?? [];
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.thrown} of {curlStonesFor(puzzle.curlRev)} thrown · {(puzzle.curlRev ?? 1) >= 6 ? `${result.onButton} on the button · ${result.house} nearer than every red` : `${(puzzle.curlRev ?? 1) >= 4 ? `${result.counted} counted · ` : ""}${result.onButton} on the button · ${result.takeouts} of ${result.opponents} taken out`}
      </p>
      {parts.map((part) => `${part.label}: ${part.detail}`).map((line) => (
        <p key={line} className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {line}
        </p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same sheet for everyone</p>
    </div>
  );
}

/**
 * The box's line, from the stored result: a time-out with stones still to throw, or a red left nearest the button. A win
 * keeps the answer reveal's line, because where the last stone stopped is not stored.
 */
function curlingResultLine({ extra }: StoredRun): string | null {
  if (extra["flagged"]) return null;
  if (Number(extra["corePts"]) + Number(extra["housePts"]) >= WIN_SCORE) return null;
  const thrown = Number.parseInt(storedWords(extra, "Stones") ?? "", 10);
  const stones = curlStonesFor(Number(extra["curlRev"] ?? 1));
  if (thrown < stones) return "Time ran out before release";
  return thrown === stones && extra["holding"] === 0 && Number(extra["takeouts"]) < Number(extra["opponents"]) ? "Red held the button" : null;
}

/** The seed is dealt on the server from the proven bank; every run is replayed there for scoring. */
export const curlingPuzzle: PuzzleDefinition = {
  key: "curling",
  name: gameDisplayName("curling"),
  category: "arcade",
  timeLimitMs: (CURLING_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "curling", seed: 1, curlRev: CURLING_REV_V10, pauseMs: CURL10_PAUSE_MS, timeLimitMs: CURLING10_TIME_MS }) satisfies CurlingPuzzleData,
  check: () => false,
  revealHeading: "Your stones",
  // A level other than Normal says what it changes on the intro (levelNotes.ts; the "?" help shows the same line).
  introLine: (puzzle) => levelNote("curling", puzzleLevel(puzzle)),
  IntroExample,
  Stage,
  Reveal,
  // The December 2026 finish and box (curlRev 7; an older round ends as it was played).
  roundEnd: arcadeRoundEnd<CurlingState>({
    outcome: (s) => (s.rev < 7 ? null : scoreOutcome(curlingScore(s), s.thrown < curlStonesFor(s.rev) ? "clock" : "outdrawn")),
    finishMs: CURL_FINISH_MS,
    Box: CurlingBox,
    boxParts: ["Stones", "Final house"],
    line: curlingResultLine,
  }),
};

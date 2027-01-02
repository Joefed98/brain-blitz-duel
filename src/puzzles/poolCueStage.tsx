/**
 * Cue Ball's one cue action (poolRev 9, 23 Dec 2026, docs/gameplay/games/pool.md): aim, pull back and push through, from
 * behind the white or from above. This is input mapping and the plain pieces round the table; what is logged is one shot
 * (direction, power, tip) on the tick the tip reaches the white, as poolRev 8 logged it. The feel's figures are
 * POOL9_TRIAL (src/lib/arcade/poolCue.ts).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { arenaPointer, arenaSize } from "@/components/puzzles/tapMapping";
import type { PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { POOL9_TRIAL, PoolAimDrag, PoolCueHand, poolWrapAngle } from "@/lib/arcade/poolCue";
import { POOL_AIM, POOL_CUE, POOL_ROLL, POOL_SPIN_SAFE, POOL_W, poolSpinClamp, type PoolState } from "@/lib/arcade/pool";
import { poolEndView, poolForBlack } from "@/lib/arcade/poolEnd";
import { poolLightNow } from "@/lib/arcade/poolEnd.renderer";
import { drawPoolGauge, drawPoolMap, drawPoolTray, POOL_MAP_H, POOL_MAP_W } from "@/lib/arcade/poolV9.renderer";
import { POOL_PRESENT } from "@/lib/arcade/poolV6.renderer";

export interface PoolTip {
  x: number;
  y: number;
}

interface CueRefs {
  on: boolean;
  /** The state last drawn, and whether a shot may be played on it. */
  state: () => PoolState | null;
  ready: () => boolean;
  angle: (s: PoolState) => number | null;
  setAngle: (s: PoolState, angle: number) => void;
  /** The arrow keys' power (0…1). */
  keyPull: { current: number };
  tip: PoolTip;
  setTip: (tip: PoolTip) => void;
  /** The shot's payload; the stage puts the tip back to the middle as it goes. */
  shoot: (angle: number, power: number) => PointerPayload;
  /** Live Cue Ball only: while true the camera stays over the whole table (the other player's turn, the white in hand). */
  above?: (s: PoolState) => boolean;
  /** Live Cue Ball only: the view button was pressed. */
  onView?: () => void;
}

const T = POOL9_TRIAL;
const now = () => (typeof performance !== "undefined" ? performance.now() : 0);

interface Held {
  kind: "aim" | "cue";
  /** Where it began and is now (CSS px on the table's layer). */
  x0: number;
  y0: number;
  x: number;
  y: number;
  at: number;
  moved: number;
  drag: PoolAimDrag;
  /** From above: the finger's angle round the white. */
  round: number;
  /** The cue's back direction on the screen (unit) while it is held. */
  bx: number;
  by: number;
}

/** A canvas sized to its box and handed to `paint` in CSS px. */
function paintInto(node: HTMLCanvasElement | null, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): void {
  if (!node) return;
  const w = node.clientWidth;
  const h = node.clientHeight;
  if (w < 2 || h < 2) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
    node.width = Math.round(w * ratio);
    node.height = Math.round(h * ratio);
  }
  const ctx = node.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  paint(ctx, w, h);
}

export function usePoolCue(refs: CueRefs) {
  const latest = useRef(refs);
  latest.current = refs;
  const root = useRef<HTMLDivElement | null>(null);
  const held = useRef<Held | null>(null);
  const hand = useRef<PoolCueHand | null>(null);
  const pinch = useRef<{ x: number; y: number; from: number } | null>(null);
  /** A tap's swing: the camera turns to the new aim from here. */
  const swing = useRef<{ from: number; at: number } | null>(null);
  const tray = useRef<HTMLCanvasElement | null>(null);
  const gauge = useRef<HTMLCanvasElement | null>(null);
  const map = useRef<HTMLCanvasElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const drawn = useRef("");
  const cam = POOL_PRESENT.cam;

  const arena = () => root.current?.querySelector<HTMLElement>("[data-game-arena]") ?? null;
  /** CSS px a world px of the table's layer. */
  const scale = () => (arenaSize(arena())?.width ?? POOL_W) / POOL_W;

  const cancel = () => {
    hand.current?.cancel();
    hand.current = null;
    held.current = null;
  };

  /** The white on the table's layer (CSS px), through whichever camera draws. */
  const whiteAt = (s: PoolState, k: number) => {
    const b = s.balls.find((q) => q.id === POOL_CUE && !q.down);
    if (!b) return null;
    const p = POOL_PRESENT.toView ? POOL_PRESENT.toView(b.x / 256, b.y / 256) : { x: b.x / 256, y: b.y / 256 };
    return { x: p.x * k, y: p.y * k };
  };
  /** The table point (world px) at a layer point, or null (off the cloth's plane: the hall). */
  const tableAt = (x: number, y: number, k: number) => (POOL_PRESENT.toSim ? POOL_PRESENT.toSim(x / k, y / k) : { x: x / k, y: y / k });

  /** How far a pull can run from a point before the screen's edge (CSS px). */
  const roomFrom = (x: number, y: number, bx: number, by: number, k: number): number => {
    const el = arena();
    if (!el || typeof window === "undefined") return Infinity;
    const side = (cx: number, cy: number) => {
      const p = arenaPointer(el, cx, cy);
      return p.box ? { x: ((p.x - p.box.left) / p.box.width) * POOL_W * k, y: ((p.y - p.box.top) / p.box.width) * POOL_W * k } : null;
    };
    const a = side(0, 0);
    const b = side(window.innerWidth, window.innerHeight);
    if (!a || !b) return Infinity;
    const run = (p: number, d: number, lo: number, hi: number) => (d > 1e-3 ? (hi - p) / d : d < -1e-3 ? (lo - p) / d : Infinity);
    return Math.min(run(x, bx, Math.min(a.x, b.x), Math.max(a.x, b.x)), run(y, by, Math.min(a.y, b.y), Math.max(a.y, b.y))) - 14;
  };

  const strike = (s: PoolState, power: number): PointerPayload | null => {
    const a = latest.current.angle(s);
    cancel();
    latest.current.keyPull.current = 0;
    if (a === null || !latest.current.ready()) return null;
    return latest.current.shoot(a, power);
  };

  const pointer = (kind: "down" | "move" | "up", wx: number, wy: number, at: number): PointerPayload | null => {
    const s = latest.current.state();
    const k = scale();
    const x = wx * k;
    const y = wy * k;
    if (pinch.current) {
      if (kind === "move") pinchTo(x, y, null);
      return null;
    }
    if (!s || !latest.current.ready()) {
      cancel();
      return null;
    }
    // A cue let go on the push is on its way: nothing else is taken up until it lands.
    if (hand.current?.carrying) return null;
    const white = whiteAt(s, k);
    const aim = latest.current.angle(s);
    if (!white || aim === null) return null;
    const above = cam.above();
    if (kind === "down") {
      // The cue on the screen: straight down from the white behind it, back along the aim from above.
      const bx = above ? -Math.cos(aim) : 0;
      const by = above ? -Math.sin(aim) : 1;
      const along = (x - white.x) * bx + (y - white.y) * by;
      const across = Math.abs((x - white.x) * by - (y - white.y) * bx);
      const cue = along >= (above ? 0 : -10) && along <= (above ? 300 * k : Infinity) && across <= T.gripPx;
      held.current = { kind: cue ? "cue" : "aim", x0: x, y0: y, x, y, at, moved: 0, drag: new PoolAimDrag(at), round: Math.atan2(y - white.y, x - white.x), bx, by };
      if (cue) {
        latest.current.keyPull.current = 0;
        hand.current = new PoolCueHand(along, at, roomFrom(x, y, bx, by, k));
      }
      return null;
    }
    // A finger that came down while the balls still rolled takes hold as they stop.
    if (!held.current && kind === "move") return pointer("down", wx, wy, at);
    const h = held.current;
    if (!h) return null;
    h.moved += Math.hypot(x - h.x, y - h.y);
    const dx = x - h.x;
    h.x = x;
    h.y = y;
    const cue = hand.current;
    if (h.kind === "cue" && cue) {
      const along = (x - white.x) * h.bx + (y - white.y) * h.by;
      const power = cue.move(along, at);
      if (power !== null) return strike(s, power);
      if (kind === "up") {
        cue.release(at);
        held.current = null;
        if (!cue.carrying) hand.current = null;
        if (h.moved < T.tapPx && at - h.at < T.tapMs) tapBall(s, x, y, k);
        return null;
      }
      // Mostly across the cue, and hardly back: the hand is turning the aim, not pulling.
      const off = Math.abs((x - h.x0) * h.by - (y - h.y0) * h.bx);
      if (off >= T.gripTurnPx && off > 1.5 * cue.length) {
        cancel();
        held.current = { ...h, kind: "aim", drag: new PoolAimDrag(at), round: Math.atan2(y - white.y, x - white.x) };
      }
      return null;
    }
    if (kind === "move") {
      if (above) {
        const round = Math.atan2(y - white.y, x - white.x);
        const dist = Math.hypot(x - white.x, y - white.y);
        // On top of the white the angle is unsteady.
        if (dist > 12) latest.current.setAngle(s, poolWrapAngle(aim + h.drag.above(poolWrapAngle(round - h.round), dist, at)));
        h.round = round;
      } else if (dx) latest.current.setAngle(s, poolWrapAngle(aim + h.drag.behind(dx, at)));
      return null;
    }
    held.current = null;
    if (h.moved < T.tapPx && at - h.at < T.tapMs && !tapBall(s, x, y, k)) {
      const q = tableAt(x, y, k);
      if (q) pointAt(s, q.x, q.y);
    }
    return null;
  };

  /** Points the cue at a table spot; behind the white the view swings round to it. */
  const pointAt = (s: PoolState, tx: number, ty: number) => {
    const b = s.balls.find((q) => q.id === POOL_CUE && !q.down);
    const aim = latest.current.angle(s);
    if (!b || aim === null) return;
    const dx = tx - b.x / 256;
    const dy = ty - b.y / 256;
    if (Math.hypot(dx, dy) < 12) return;
    swing.current = { from: facing(now()) ?? aim, at: now() };
    latest.current.setAngle(s, Math.atan2(dy, dx));
  };
  /** A tap on a ball (or close by it) points at its middle. */
  const tapBall = (s: PoolState, x: number, y: number, k: number): boolean => {
    let best: { x: number; y: number } | null = null;
    let near = 22;
    for (const b of s.balls) {
      if (b.down || b.id === POOL_CUE) continue;
      const w = { x: b.x / 256, y: b.y / 256 };
      const p = POOL_PRESENT.toView ? POOL_PRESENT.toView(w.x, w.y) : w;
      const d = Math.hypot(p.x * k - x, p.y * k - y);
      if (d < near) {
        near = d;
        best = w;
      }
    }
    if (best) pointAt(s, best.x, best.y);
    return best !== null;
  };

  const facing = (t: number): number | null => {
    const s = latest.current.state();
    if (!s || s.phase !== POOL_AIM) return null;
    const a = latest.current.angle(s);
    const w = swing.current;
    if (a === null || !w) return a;
    const e = (t - w.at) / T.swingMs;
    if (e >= 1) {
      swing.current = null;
      return a;
    }
    return w.from + poolWrapAngle(a - w.from) * (1 - (1 - e) * (1 - e));
  };

  const pinchTo = (x: number | null, y: number | null, second: { x: number; y: number } | null) => {
    const p = pinch.current;
    if (!p) return;
    if (x !== null && y !== null) {
      p.x = x;
      p.y = y;
    }
    if (second) lastSecond.current = second;
    const q = lastSecond.current;
    if (q) cam.pinch(Math.max(20, Math.hypot(q.x - p.x, q.y - p.y)) / p.from, now());
  };
  const lastSecond = useRef<{ x: number; y: number } | null>(null);

  /** A second finger puts the cue down (it never shoots) and pinches between the views. */
  const second = (kind: "down" | "move" | "up", wx: number, wy: number) => {
    const k = scale();
    const at = { x: wx * k, y: wy * k };
    if (kind === "down") {
      const h = held.current;
      if (hand.current?.carrying) return;
      cancel();
      if (!h) return;
      pinch.current = { x: h.x, y: h.y, from: Math.max(20, Math.hypot(at.x - h.x, at.y - h.y)) };
      lastSecond.current = at;
    } else if (kind === "move") pinchTo(null, null, at);
    else endPinch();
  };
  const endPinch = () => {
    if (!pinch.current) return;
    pinch.current = null;
    lastSecond.current = null;
    cam.pinchEnd(now());
  };

  /** Each tick: a cue held still is read, and a cue let go on the push runs on to the white. */
  const tick = (s: PoolState): PointerPayload | null => {
    const h = hand.current;
    if (!h) return null;
    if (s.over || s.phase !== POOL_AIM) {
      cancel();
      return null;
    }
    const power = h.tick(now());
    return power === null ? null : strike(s, power);
  };

  /** What the hand is doing to the cue, for the views: the power, and how far back it is held (world px of the layer). */
  const pull = (): { power: number; back: number } => {
    const h = hand.current;
    if (h && !h.done) return { power: Math.min(1, h.pull.power), back: (h.pull.back * h.full) / scale() };
    const p = latest.current.keyPull.current;
    return { power: p, back: (p * T.pullPx) / scale() };
  };

  const watch = useRef({ shot: -1, hold: false });

  /** Once a drawn frame: the camera follows the table, and the pieces round it are painted. */
  const painted = (s: PoolState, t: number) => {
    // The shot for the black is watched from where it was struck, and the finish stays on that view (the signed finish);
    // the view turns to its pocket when that is out of sight (pool3d); any other shot lifts the camera to show the roll.
    if (!s.over && cam.behindOk) {
      if (s.phase === POOL_ROLL && watch.current.shot !== s.shots) watch.current = { shot: s.shots, hold: poolForBlack(s) };
      cam.follow((s.phase === POOL_ROLL && !watch.current.hold) || (latest.current.above?.(s) ?? false), t);
    }
    const up = cam.k(t);
    const power = pull().power;
    const down = s.balls.map((b) => b.down).join("");
    // The win's light reaches the tray and the map's pockets; a loss leaves them as they are.
    const v = poolEndView(s, t);
    const lit = v.light?.win ? poolLightNow(v.light, v.still).flare : 0;
    const key = `${s.seed}:${s.set}:${down}:${tray.current?.clientWidth}:${lit.toFixed(2)}`;
    if (key !== drawn.current) {
      drawn.current = key;
      paintInto(tray.current, (ctx, w, h) => drawPoolTray(ctx, w, h, s, lit));
    }
    paintInto(gauge.current, (ctx, w, h) => drawPoolGauge(ctx, w, h, power));
    const b = button.current;
    if (b) {
      // Nothing to rise from without the view behind the white; it stays in the bar, resting, while the balls roll.
      const show = cam.behindOk && s.phase === POOL_AIM && !s.over;
      b.style.display = cam.behindOk ? "" : "none";
      if (b.disabled === show) b.disabled = !show;
      const face = cam.above() ? "above" : "behind";
      if (b.dataset["view"] !== face) {
        b.dataset["view"] = face;
        b.setAttribute("aria-label", face === "above" ? "Down behind the cue ball" : "Up to the whole table");
      }
    }
    const m = map.current;
    if (m) {
      const shown = cam.behindOk ? Math.max(0, 1 - up * 4) : 0;
      m.style.opacity = String(shown);
      if (shown > 0) {
        fitMap(m);
        paintInto(m, (ctx, w, h) => drawPoolMap(ctx, w, h, v.s, s.over ? null : POOL_PRESENT.aim, lit));
      }
    }
  };
  /** The map sits in the play area's bottom left corner (the final mockup), past the world box where the view is wider than it. */
  const fitMap = (m: HTMLCanvasElement) => {
    const a = arena();
    const slot = a?.closest<HTMLElement>("[data-arena-slot]");
    if (!a || !slot) return;
    const width = Math.round(Math.min(96, Math.max(70, Math.min(slot.clientWidth * 0.23, slot.clientHeight * 0.146))));
    const key = `${a.clientWidth}:${slot.clientWidth}:${slot.clientHeight}`;
    if (m.dataset["fit"] === key) return;
    m.dataset["fit"] = key;
    const ab = a.getBoundingClientRect();
    const sb = slot.getBoundingClientRect();
    m.style.left = `${Math.round(sb.left - ab.left) + 10}px`;
    const height = Math.round((width * POOL_MAP_H) / POOL_MAP_W);
    m.style.top = `${Math.round(sb.bottom - ab.top) - height - 10}px`;
    m.style.width = `${width}px`;
    m.style.height = `${height}px`;
  };

  if (refs.on) {
    POOL_PRESENT.facing = facing;
    POOL_PRESENT.painted = painted;
  }
  useEffect(() => {
    if (!refs.on) return;
    return () => {
      POOL_PRESENT.facing = null;
      POOL_PRESENT.painted = null;
    };
  }, [refs.on]);

  const toggleView = () => {
    latest.current.onView?.();
    cam.toggle(now());
  };
  /** Live Cue Ball gives its own `rail`: the words in the tray's place, a taller bar, and no controls when it is not this player's shot. */
  const footer = (rail?: { lead: ReactNode; controls: boolean }): ReactNode => (
    <div
      data-home-bar-clear="8"
      data-game-controls="power"
      data-pool-foot=""
      className={`relative z-[1] flex ${rail ? "h-[60px]" : "h-[52px]"} w-full shrink-0 touch-none select-none items-center gap-2 px-2.5`}
      style={{ background: "linear-gradient(#5F3E33, #4A2D24 45%, #2A1914)", borderTop: "1px solid rgba(226,170,100,0.55)", boxShadow: "0 32px 0 0 #2A1914" }}
    >
      {rail ? rail.lead : <canvas ref={tray} role="img" aria-label="Your balls and the black" className="h-[34px] min-w-0 flex-1" />}
      {rail && !rail.controls ? null : (
        <>
      <button
        ref={button}
        type="button"
        data-pool-view=""
        aria-label="Up to the whole table"
        className="press group flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full"
        style={{ background: "#120C0A", border: "1px solid rgba(226,170,100,0.8)", opacity: 1 }}
        onClick={() => {
          cancel();
          toggleView();
        }}
      >
        <svg viewBox="0 0 32 32" width={30} height={30} aria-hidden="true" fill="none" stroke="#F2C75C" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="group-data-[view=above]:rotate-180">
          <path d="M11 9l5-4 5 4M11 15l5-4 5 4" />
          <path d="M5 23l11-4 11 4-11 4z" />
        </svg>
      </button>
      <canvas ref={gauge} role="img" aria-label="Power: pull the cue back, push it through" className="h-[34px] w-[13.4vw] max-w-[62px] shrink-0" />
      <TipTarget tip={refs.tip} setTip={refs.setTip} />
        </>
      )}
    </div>
  );

  const overlay = refs.on ? <canvas ref={map} data-pool-map="" aria-hidden="true" className="pointer-events-none absolute" style={{ opacity: 0, zIndex: 1 }} /> : null;

  return { root, pointer, second, cancel: () => { cancel(); endPinch(); }, tick, pull, footer, overlay, toggleView };
}

/**
 * The small cue ball: touch it where the tip should strike. A drag then moves the tip finely, and while it is held a bigger
 * copy shows above the finger.
 */
function TipTarget({ tip, setTip }: { tip: PoolTip; setTip: (tip: PoolTip) => void }) {
  const [big, setBig] = useState(false);
  const from = useRef<{ id: number; x: number; y: number; tip: PoolTip } | null>(null);
  /** The safe circle's radius on the 48 px ball. */
  const SAFE = 17;
  const near = (v: number) => (Math.abs(v) < 7 ? 0 : v);
  const put = (x: number, y: number) => {
    const p = poolSpinClamp(Math.round(x), Math.round(y));
    setTip(p);
    return p;
  };
  const words = [tip.y > 0 ? "follow" : tip.y < 0 ? "draw" : "", tip.x > 0 ? "right side" : tip.x < 0 ? "left side" : ""].filter(Boolean).join(", ") || "centre";
  const face = (size: number) => (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx={24} cy={24} r={23.2} fill="#0E0A08" stroke="#C9985A" strokeWidth={1.4} />
      <circle cx={24} cy={24} r={20.6} fill="#F1E7CF" />
      <circle cx={24} cy={24} r={SAFE} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth={0.8} />
      <path d="M24 7v34M7 24h34" stroke="rgba(0,0,0,0.12)" strokeWidth={0.8} />
      <circle cx={24 + (tip.x / POOL_SPIN_SAFE) * SAFE} cy={24 - (tip.y / POOL_SPIN_SAFE) * SAFE} r={3.4} fill="#D8262C" />
    </svg>
  );
  const end = (event: React.PointerEvent) => {
    if (from.current?.id !== event.pointerId) return;
    from.current = null;
    setBig(false);
    setTip({ x: near(tip.x), y: near(tip.y) });
  };
  return (
    <div
      data-pool-tip=""
      role="img"
      aria-label={`Where the tip strikes: ${words}`}
      className="relative h-[48px] w-[48px] shrink-0"
      style={{ touchAction: "none" }}
      onPointerDown={(event) => {
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        const at = put(((event.clientX - box.left - box.width / 2) / SAFE) * POOL_SPIN_SAFE, ((box.top + box.height / 2 - event.clientY) / SAFE) * POOL_SPIN_SAFE);
        from.current = { id: event.pointerId, x: event.clientX, y: event.clientY, tip: at };
        event.currentTarget.setPointerCapture(event.pointerId);
        setBig(true);
      }}
      onPointerMove={(event) => {
        const f = from.current;
        if (f?.id !== event.pointerId) return;
        // Finer than the finger: across the whole safe circle in about 70 px.
        put(f.tip.x + ((event.clientX - f.x) / 35) * POOL_SPIN_SAFE, f.tip.y - ((event.clientY - f.y) / 35) * POOL_SPIN_SAFE);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {face(48)}
      {big ? <div className="pointer-events-none absolute bottom-[66px] right-0 z-10">{face(132)}</div> : null}
    </div>
  );
}

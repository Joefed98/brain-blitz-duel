/**
 * High Rise's thrown floor (skylineRev 16, 1 Jan 2027; display only), in the game's signed look: skyline15Look.renderer.ts's
 * city, crane, rooms, steel and street, with what the new rules need seen.
 *
 * What is the sim's: where every floor and its steel start and end across, the floor on the hook, the one in the air or
 * sliding, and how far the roof has swayed. The roof itself is always drawn where the sim has it: the tower bows BELOW it.
 * Heights, the camera, the crane, the bow and everything that falls are the picture's own. A floor's weight is what it is
 * made of: a light one is glass, a standard one the signed silver, a heavy one stone. There is no balance meter: an
 * overhang's time is the tower's lean, and the crack and the sparks where it hangs.
 */
import { cutSince } from "./demoFeed";
import { actionArtVersion, actionGlow, actionHash, actionImage, clamp01, mix, ramp } from "./actionArt";
import { kept } from "./actionFlat.renderer";
import { reducedMotion } from "./art.renderer";
import type { CanvasSize } from "./engine";
import type { SkylineState } from "./skyline";
import {
  sk15Backdrop, sk15Cam, sk15Cone, sk15Deck, sk15Dust, sk15Floor, sk15Frame, sk15Haze, sk15Jib, sk15Lamps, sk15Sock, sk15Sparks, sk15Stage, sk15Steel, sk15Street, sk15Trolley,
  SK15_FLOOR as FH, SK15_SOCK_X, type Sk15Cam, type Sk15Frame,
} from "./skyline15Look.renderer";
import { THR, throwGust, throwHookX, throwRoof, throwSway, throwTrue, throwWeight, throwWidth, THROW_HEAVY, THROW_LIGHT, THROW_WARN, type SkylineThrow, type ThrowFloor } from "./skylineThrow";

type Ctx = CanvasRenderingContext2D;
const P = 256;
const SILVER_RIM = "#eef4ff";
/** Each weight's deck from above while it is the roof or in the air, its rim, its cables and how far it pulls the jib down. */
const DECK = ["#7fc6e0", "#82849a", "#9a8f92"] as const;
const ROOF = ["#2f6c8c", "#34386a", "#5b5162"] as const;
const RIM = ["#e9fbff", "#c9cfe8", "#d8cfcd"] as const;
const CABLES = [1, 2, 4] as const;
const DIP = [0.5, 2, 5] as const;
/** What a landing does to the tower, by weight (px a second of the roof, straight down). */
const THUD = [20, 46, 92] as const;

/* ---- a floor by its weight ---- */

function paintWeight(g: Ctx, i: number, w: number, k: number, lit: boolean): void {
  sk15Floor(g, i, 0, 0, w, lit ? 1 : 0);
  if (k === THROW_LIGHT) {
    const q = g.createLinearGradient(0, 0, 0, FH);
    q.addColorStop(0, "rgba(150,236,255,.62)");
    q.addColorStop(0.45, "rgba(96,190,236,.34)");
    q.addColorStop(1, "rgba(120,220,255,.56)");
    g.fillStyle = q;
    g.fillRect(0, 2.5, w, FH - 5);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, FH);
    g.clip();
    g.fillStyle = "rgba(235,252,255,.34)";
    for (let a = -10; a < w + 20; a += 50) {
      const b = a + actionHash(i, a + 60) * 14;
      g.beginPath();
      g.moveTo(b + 16, 0);
      g.lineTo(b + 27, 0);
      g.lineTo(b + 9, FH);
      g.lineTo(b - 2, FH);
      g.fill();
    }
    g.restore();
    g.fillStyle = "#e9fbff";
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, FH - 2.4, w, 2.4);
    g.fillRect(0, 0, 1.6, FH);
    g.fillRect(w - 1.6, 0, 1.6, FH);
  } else if (k === THROW_HEAVY) {
    const n = Math.max(1, Math.round(w / 25));
    const b = w / n;
    const put = (x: number, y: number, pw: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, pw, h);
    };
    for (let j = 0; j <= n; j++) {
      const c = Math.max(0, Math.min(w - 8, j * b - 4));
      put(c, 6, 8, FH - 15, "#877a80");
      put(c, 6, 1.6, FH - 15, "#b9aeb0");
      put(c + 6.4, 6, 1.6, FH - 15, "#574c5c");
    }
    put(0, 0, w, 8, "#a99da0");
    put(0, 0, w, 2, "#d8cfcd");
    put(0, 7, w, 1.4, "#4d4254");
    put(0, FH - 11, w, 11, "#93868a");
    put(0, FH - 11, w, 1.8, "#cfc4c3");
    put(0, FH - 2, w, 2, "#51465a");
    for (let j = 0.5; j < n; j++) put(j * b + (actionHash(i, Math.floor(j) + 3) - 0.5) * 6, FH - 9, 1.2, 7, "rgba(60,48,66,.55)");
  }
}
/** A floor of the deal: its left edge at `x`, its top at `y`, `on` how far its rooms are lit. */
export function sk16Body(ctx: Ctx, i: number, x: number, y: number, w: number, k: number, on = 1): void {
  if (w <= 0.5) return;
  if (k !== THROW_LIGHT && k !== THROW_HEAVY) return sk15Floor(ctx, i, x, y, w, on);
  const lay = (lit: boolean) => kept(ctx, `sk16:${actionArtVersion()}:${i}:${k}:${w.toFixed(1)}:${lit ? 1 : 0}`, x, y, [0, 0, w, FH], (g) => paintWeight(g, i, w, k, lit));
  if (on < 1) lay(false);
  if (on > 0.01) {
    ctx.save();
    ctx.globalAlpha *= on;
    lay(true);
    ctx.restore();
  }
}

/* ---- what the picture remembers ---- */

export interface Sk16Memory {
  tick: number;
  /** The floor the two in waiting follow. */
  i: number;
  /** The camera's storeys, the trolley, the sock. */
  up: number;
  trolley: number;
  sock: number;
  /** The tower's lean (radians at the roof), the roof's dip under a landing, the jib's under a load (px): each a spring. */
  lean: number;
  leanV: number;
  thud: number;
  thudV: number;
  dip: number;
  dipV: number;
  slotAt: number;
}
const memories = new WeakMap<Ctx, Sk16Memory>();
export const sk16Memory = (ctx: Ctx): Sk16Memory | undefined => memories.get(ctx);
export const sk16Top = (t: SkylineThrow): number => t.floors.length - 1;
/** Seconds since a mark, or a long time for one that has not happened. */
const since = (tick: number, mark: number): number => (mark > 0 && tick >= mark ? (tick - mark) / 60 : 99);

/** The floor on the hook, if there is one. */
const onHook = (t: SkylineThrow): boolean => t.hang >= 0 && t.mode !== 1;

/** The floor the two in waiting come after: while the crane is away, the one it is fetching is still the first of them. */
const ahead = (t: SkylineThrow): number => t.i - (t.hang < 0 ? 1 : 0);

function advance(m: Sk16Memory, s: SkylineState, tick: number): void {
  const t = s.thr!;
  const dt = 1 / 60;
  const q = t.marks;
  // Slowly out over the overhang, then quicker; back with a swing when a pair settles it.
  let want = 0;
  let stiff = 95;
  let soft = 4.6;
  if (t.lean) {
    const age = clamp01((tick - t.lean.from) / t.lean.hold);
    want = t.lean.side * mix(0.011, 0.03, age * age) * Math.max(0.75, Math.min(1.35, 0.75 + Math.abs(t.lean.pull) / 1600));
    if (age > 0.72) want += Math.sin(tick * 0.78) * 0.0014;
    stiff = 34;
    soft = 7;
  }
  m.leanV += ((want - m.lean) * stiff - m.leanV * soft) * dt;
  m.lean += m.leanV * dt;
  if (tick === q.land) m.thudV += THUD[q.landK]!;
  m.thudV += (-m.thud * 420 - m.thudV * 20) * dt;
  m.thud += m.thudV * dt;
  // The jib takes a floor's weight, and springs up when it is let go.
  const load = onHook(t) ? DIP[throwWeight(t.plan, t.i)]! * ramp(0, 14, t.hang) : 0;
  m.dipV += ((load - m.dip) * 190 - m.dipV * 13) * dt;
  m.dip += m.dipV * dt;
  m.up += (sk16Top(t) - m.up) * 0.1;
  const x = throwHookX(t) / P;
  // While a floor falls the trolley is already off for the next one.
  m.trolley += (x - m.trolley) * (onHook(t) ? 0.45 : t.hang < 0 ? 0.03 : 0.2);
  const g = throwGust(t, s.placed, tick + THROW_WARN);
  const blow = g ? Math.sign(g) * Math.min(0.98, 0.42 + Math.abs(g) / 110) : 0.22 * (m.sock < 0 ? -1 : 1);
  m.sock += (blow - m.sock) * 0.12;
  if (m.i !== ahead(t)) {
    m.i = ahead(t);
    m.slotAt = tick;
  }
}
function remember(ctx: Ctx, s: SkylineState): Sk16Memory {
  const t = s.thr!;
  let m = memories.get(ctx);
  const gone = m ? s.tick - m.tick : 999;
  if (!m || cutSince(m) || gone < 0 || gone > 45) {
    const at = t.lean ? t.lean.side * 0.016 : 0;
    m = { tick: s.tick, i: ahead(t), up: sk16Top(t), trolley: throwHookX(t) / P, sock: 0.22, lean: at, leanV: 0, thud: 0, thudV: 0, dip: onHook(t) ? DIP[throwWeight(t.plan, t.i)]! : 0, dipV: 0, slotAt: -99 };
    memories.set(ctx, m);
    advance(m, s, s.tick);
    return m;
  }
  for (let n = m.tick + 1; n <= s.tick; n++) advance(m, s, n);
  m.tick = s.tick;
  return m;
}

/* ---- the tower ---- */

export interface Sk16Tower {
  /** The roof's lean (radians) and dip (px), and how far it has swayed (px). */
  lean?: number;
  thud?: number;
  sway?: number;
  /** The camera's storeys: steel two floors down has been walled in and its rooms are lit. */
  up: number;
  tick: number;
  /** How far over its place the top floor still is (the finish). */
  fall?: number;
  bright?: (n: number) => number;
}
const yOf = (cam: Sk15Cam, n: number): number => cam.ground - (n + 1) * FH;
/**
 * Draws storey `n` in its own place on the bowed, swaying tower. The lean is all in the top nine storeys, and is paid out
 * downwards from the roof, which stays where the sim has it.
 */
function storey(ctx: Ctx, t: SkylineThrow, cam: Sk15Cam, o: Sk16Tower, n: number, paint: () => void): void {
  const top = sk16Top(t);
  const lo = top - Math.min(9, top);
  const bow = (j: number) => (o.lean ?? 0) * (top === lo ? 0 : ramp(lo, top, j));
  let dx = 0;
  if (o.lean) for (let j = top; j > n && j > lo; j--) dx -= bow(j) * FH;
  const roof = throwRoof(t);
  const cx = (roof.l + roof.r) / 2 / P;
  const cy = yOf(cam, n) + FH / 2;
  const down = top - n < 12 ? (o.thud ?? 0) * (1 - (top - n) / 12) : 0;
  ctx.save();
  ctx.translate(cx + dx + (o.sway ?? 0) * Math.pow(clamp01(n / Math.max(1, top)), 1.5), cy + down - (n === top ? (o.fall ?? 0) : 0));
  ctx.rotate(bow(n));
  ctx.translate(-cx, -cy);
  paint();
  ctx.restore();
}

/** A setback: the building steps in. A planted terrace on the old roof, round a white stone base for the new one. */
function setback(ctx: Ctx, f: ThrowFloor, under: ThrowFloor, y: number, eye: number, a: number): void {
  const x = f.l / P;
  const w = (f.r - f.l) / P;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-400, y + FH - FH * a - 12, 1200, FH * a + 13);
  ctx.clip();
  const top = y + FH * (1 - a);
  sk15Deck(ctx, x, top, w, eye, "#4b4f82", "#ffffff");
  const g = ctx.createLinearGradient(0, top, 0, top + FH);
  g.addColorStop(0, "#f3f5ff");
  g.addColorStop(1, "#a9b2d2");
  ctx.fillStyle = g;
  ctx.fillRect(x, top, w, FH);
  ctx.fillStyle = "#6b7398";
  for (let r = 0; r < 4; r++) ctx.fillRect(x + 5, top + 8 + r * 6, w - 10, 2.6);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, top, w, 2.4);
  ctx.restore();
  for (const [x0, x1] of [[under.l / P, x], [x + w, under.r / P]] as const) {
    if (x1 - x0 < 4) continue;
    ctx.fillStyle = "#cfd6ea";
    ctx.fillRect(x0, y + FH - 6 * a, x1 - x0, 6 * a);
    for (let p = x0 + 5; p < x1 - 4; p += 9) {
      const r = (4 + actionHash(Math.floor(p), 3) * 3.5) * a;
      ctx.fillStyle = actionHash(Math.floor(p), 1) < 0.5 ? "#2f7a4a" : "#3f9a58";
      ctx.beginPath();
      ctx.arc(p, y + FH - 6 - r * 0.7, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,232,150,.5)";
      ctx.beginPath();
      ctx.arc(p - r * 0.3, y + FH - 6 - r, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintStorey(ctx: Ctx, t: SkylineThrow, cam: Sk15Cam, o: Sk16Tower, n: number): void {
  const b = t.floors[n]!;
  const y = yOf(cam, n);
  const l = b.l / P;
  const r = b.r / P;
  const x = b.x / P;
  const w = b.w / P;
  const top = sk16Top(t);
  if (n === 0) {
    const img = actionImage("skyline/lobby200");
    sk15Deck(ctx, x, y, w, cam.eye, "#3c3a63", "#aeb4d6");
    if (img) ctx.drawImage(img, x - 10, y - 4, w + 20, 42);
    else {
      ctx.fillStyle = "#cfd6ea";
      ctx.fillRect(x, y, w, FH);
      ctx.fillStyle = "#f2ad62";
      ctx.fillRect(x + 4, y + 6, w - 8, FH - 9);
    }
    return;
  }
  if (b.i < 0) return setback(ctx, b, t.floors[n - 1]!, y, cam.eye, ramp(0, 24, o.tick - b.born));
  const open = ramp(0, 12, o.tick - b.born);
  ctx.fillStyle = "rgba(20,8,48,.22)";
  ctx.fillRect(x, y + FH, w, 2.4);
  sk15Deck(ctx, x, y, w, cam.eye, n === top ? ROOF[b.k]! : "#2b2a56", RIM[b.k]!);
  const cut = b.cut / P;
  const whole = throwWidth(t.plan, b.i) / P;
  if (w > 0.5 && Math.abs(whole - w) > 0.01) {
    // A torn floor: what is left of it, its rooms where they always were.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y - 14, w, FH + 14);
    ctx.clip();
    sk16Body(ctx, b.i, x - cut, y, whole, b.k);
    ctx.restore();
  } else sk16Body(ctx, b.i, x, y, w, b.k);
  const done = clamp01((o.up - n - 1.4) / 1.2);
  for (const [sx, sw, id] of [[l + (x - l) * (1 - open), (x - l) * open, 300], [x + w, (r - x - w) * open, 600]] as const) {
    if (sw < 1) continue;
    if (done < 1) {
      sk15Deck(ctx, sx, y, sw, cam.eye, "#2e1248", "#c0561c");
      sk15Steel(ctx, sx, y, sw);
    }
    if (done > 0) {
      ctx.save();
      ctx.globalAlpha = done;
      sk15Deck(ctx, sx, y, sw, cam.eye, "#2b2a56", "#c9cfe8");
      sk15Floor(ctx, id + n, sx, y, sw, 1);
      ctx.restore();
    }
  }
  if (b.torn) {
    const e = b.torn > 0 ? r : l;
    ctx.fillStyle = "#1a1030";
    for (let j = 0; j < 6; j++) {
      const d = 2 + actionHash(b.i, j) * 7;
      ctx.beginPath();
      ctx.moveTo(e, y + j * 6);
      ctx.lineTo(e - b.torn * d, y + j * 6 + 3);
      ctx.lineTo(e, y + j * 6 + 6);
      ctx.fill();
    }
  }
}

export function sk16Tower(ctx: Ctx, s: SkylineState, f: Sk15Frame, cam: Sk15Cam, o: Sk16Tower): void {
  const t = s.thr!;
  const lowest = Math.max(0, Math.floor((cam.ground - f.H) / FH) - 1);
  for (let n = lowest; n <= sk16Top(t); n++) {
    const lit = o.bright?.(n) ?? 0;
    storey(ctx, t, cam, o, n, () => {
      paintStorey(ctx, t, cam, o, n);
      const b = t.floors[n]!;
      if (lit <= 0.01 || n === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, lit);
      if (b.i >= 0) sk15Floor(ctx, b.i, b.x / P, yOf(cam, n), b.w / P, 1);
      ctx.restore();
    });
  }
}

/* ---- the crane's load ---- */

/** The cables, hook and spreader for a weight, over a floor whose top is `hang` px under the hook. */
function rigging(ctx: Ctx, k: number, trolley: number, jib: number, x: number, hook: number, w: number, tilt: number, loaded: boolean): void {
  const n = CABLES[k]!;
  const big = k === THROW_HEAVY ? 1.45 : k === THROW_LIGHT ? 0.8 : 1;
  const bar = Math.min(w * 0.62, 110);
  ctx.strokeStyle = k === THROW_HEAVY ? "rgba(214,208,232,.95)" : "rgba(196,190,222,.8)";
  ctx.lineWidth = [1, 1.3, 2.2][k]!;
  ctx.beginPath();
  for (let j = 0; j < n; j++) {
    const d = (j - (n - 1) / 2) * (k === THROW_HEAVY ? 5.5 : 7);
    ctx.moveTo(trolley + d, jib + 22);
    ctx.lineTo(x + d, hook - 11);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(x, hook);
  ctx.rotate(tilt);
  ctx.fillStyle = "#ffb545";
  ctx.beginPath();
  ctx.roundRect(-7.5 * big, -12 * big, 15 * big, 9 * big, 2);
  ctx.fill();
  ctx.fillStyle = "#f0a02c";
  ctx.fillRect(-bar / 2, -2 * big, bar, 4 * big);
  ctx.fillStyle = "#ffc765";
  ctx.fillRect(-bar / 2, -2 * big, bar, 1.5 * big);
  ctx.strokeStyle = "rgba(222,218,240,.9)";
  ctx.lineWidth = [0.9, 1.1, 2][k]!;
  ctx.beginPath();
  for (const d of [-1, 1]) {
    const from = d * (bar / 2 - 2);
    ctx.moveTo(from, 2);
    ctx.lineTo(loaded ? d * Math.max(1, w / 2 - 4) : from + d * 4, loaded ? 37 : 20);
    if (loaded && k === THROW_HEAVY) {
      ctx.moveTo(from, 2);
      ctx.lineTo(d * w * 0.22, 37);
    }
  }
  ctx.stroke();
  ctx.restore();
}
/** A floor on its slings, its foot at `foot`: its edges are the sim's, so it hangs level whatever the cables do. */
export function sk16Hanging(ctx: Ctx, t: SkylineThrow, i: number, mid: number, foot: number, trolley: number, jib: number, eye: number, tilt: number, light = 1): void {
  const w = throwWidth(t.plan, i) / P;
  const k = throwWeight(t.plan, i);
  const top = foot - FH;
  rigging(ctx, k, trolley, jib, mid, top - 37, w, tilt, true);
  sk15Deck(ctx, mid - w / 2, top, w, eye, DECK[k]!, SILVER_RIM);
  sk16Body(ctx, i, mid - w / 2, top, w, k, light);
}
/** The next two floors, small, under the jib's left end: how wide they are, and how heavy. `shift` 1 to 0 as they move up. */
export function sk16Next(ctx: Ctx, t: SkylineThrow, i: number, jib: number, shift: number): void {
  const Z = 0.34;
  let x = 14;
  for (let n = 1; n <= 2; n++) {
    const w = (throwWidth(t.plan, i + n) / P) * Z;
    const k = throwWeight(t.plan, i + n);
    const at = x + (n === 1 ? shift * (w + 10) : 0);
    const foot = jib + 9 + 57 * (n === 2 ? 1 - shift * 0.7 : 1);
    ctx.save();
    ctx.globalAlpha *= n === 2 ? 1 - shift : 1;
    ctx.strokeStyle = "rgba(200,194,224,.75)";
    ctx.lineWidth = [0.7, 1, 2][k]!;
    ctx.beginPath();
    for (const d of k === THROW_HEAVY ? [-0.4, -0.14, 0.14, 0.4] : [-0.4, 0.4]) {
      ctx.moveTo(at + w * (0.5 + d), jib + 9);
      ctx.lineTo(at + w * (0.5 + d), foot - FH * Z);
    }
    ctx.stroke();
    ctx.translate(at, foot - FH * Z);
    ctx.scale(Z, Z);
    sk16Body(ctx, i + n, 0, 0, w / Z, k);
    ctx.restore();
    x += w + 10;
  }
}
/** A piece on its way down: `a` seconds after it came away, its middle and its top as it left. */
function falling(ctx: Ctx, a: number, x: number, y: number, w: number, k: number, i: number, dir: number, out: number): void {
  ctx.save();
  ctx.translate(x + dir * out * a, y + FH / 2 + 40 * a + 640 * a * a);
  ctx.rotate(dir * (a * 1.5 + a * a * 1.3));
  sk15Deck(ctx, -w / 2, -FH / 2, w, -FH / 2 - 130, "#4b5282", "#c9d1ea");
  sk16Body(ctx, i, -w / 2, -FH / 2, w, k, clamp01(1 - a * 2));
  ctx.restore();
}

/** The wind, in streaks over the roof: which way, and how hard. */
function wind(ctx: Ctx, cam: Sk15Cam, g: number, t: number): void {
  const d = Math.sign(g);
  const a = Math.min(1.6, 0.45 + Math.abs(g) / 62);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#dfe6ff";
  for (let i = 0; i < 24; i++) {
    const ph = (actionHash(i, 0) + t * (0.5 + actionHash(i, 1) * 0.5) * a) % 1;
    const x = d > 0 ? mix(-90, 470, ph) : mix(470, -90, ph);
    const y = cam.jib + 40 + actionHash(i, 2) * (cam.roof - cam.jib + 120) + Math.sin(ph * 9 + i) * 5;
    const l = 26 + actionHash(i, 3) * 60;
    ctx.globalAlpha = Math.min(0.8, 0.42 * a) * Math.sin(Math.PI * ph);
    ctx.lineWidth = 1 + actionHash(i, 4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - (d * l) / 2, y - 3, x - d * l, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A line of light along a join, with sparks at its ends: a floor laid true, or (`big`) a pair settling. */
function trueLine(ctx: Ctx, l: number, r: number, y: number, age: number, big: boolean, seed: number): void {
  const a = 1 - age / (big ? 0.8 : 0.45);
  if (a <= 0 || age < 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  ctx.fillStyle = "#ffe39a";
  const h = big ? 4 : 2.4;
  ctx.fillRect(l, y - h / 2, r - l, h);
  if (big) {
    ctx.globalAlpha = 0.35 * a;
    ctx.fillRect(l, y - FH, r - l, FH);
  }
  ctx.restore();
  for (const e of [l, r]) {
    actionGlow(ctx, e, y, big ? 52 : 26, "#ffd070", (big ? 0.95 : 0.6) * a);
    sk15Sparks(ctx, e, y, age, seed + Math.round(e), big ? 14 : 5, big ? 170 : 110);
  }
}

/* ---- play ---- */

export function drawSkyline16Play(ctx: Ctx, s: SkylineState, size: CanvasSize): void {
  const still = reducedMotion();
  let m: Sk16Memory | null = null;
  sk15Stage(ctx, size, (c, f) => {
    m ??= remember(ctx, s);
    scene(c, s, f, m, still, ctx);
  });
}

function scene(ctx: Ctx, s: SkylineState, f: Sk15Frame, m: Sk16Memory, still: boolean, home: Ctx): void {
  const t = s.thr!;
  const q = t.marks;
  const sec = still ? 0 : s.tick / 60;
  const top = sk16Top(t);
  const cam = sk15Cam(f, still ? top : m.up);
  const sway = throwSway(t, s.placed) / P;
  const roof = throwRoof(t);
  const roofMid = (roof.l + roof.r) / 2 / P;
  const jib = cam.jib + (still ? 0 : m.dip);
  sk15Backdrop(ctx, f, { ground: cam.ground, back: 0, z: 1, up: still ? top : m.up }, 0, home);
  const gust = throwGust(t, s.placed, s.tick);
  if (gust) wind(ctx, cam, gust, sec);
  sk15Cone(ctx, m.trolley, cam.jib + 22, cam.roof - cam.jib + 22, 1);
  sk15Street(ctx, f, cam, 0);

  // The tower. When a pair settles, light runs down through the floors it steadied.
  const calm = since(s.tick, q.level);
  const o: Sk16Tower = {
    lean: still ? (t.lean ? t.lean.side * 0.016 : 0) : m.lean,
    thud: still ? 0 : m.thud,
    sway,
    up: still ? top : m.up,
    tick: still ? s.tick + 99 : s.tick,
    bright: (n) => (n === top ? 0.12 : n === top - 1 ? 0.07 : 0) + (still || calm > 1.1 ? 0 : 0.55 * Math.exp(-(((top - n - calm * 13) / 1.6) ** 2)) * (1 - calm / 1.1)),
  };
  sk16Tower(ctx, s, f, cam, o);

  // The strain where it hangs over: the join opens, and sparks run out of it. It is the only sign of the time left.
  if (t.lean) {
    const L = t.lean;
    const age = clamp01((s.tick - L.from) / L.hold);
    storey(ctx, t, cam, o, L.at, () => {
      const x = (L.side > 0 ? L.r : L.l) / P;
      const y = yOf(cam, L.at) + FH;
      const grow = ramp(0.1, 1, age);
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(20,8,34,.92)";
      for (let j = 0; j < 3; j++) {
        ctx.lineWidth = 2.6 - j * 0.6;
        ctx.beginPath();
        let px = x + (j - 1) * 7;
        let py = y;
        ctx.moveTo(px, py);
        for (let n = 0; n < 5 * grow * (j ? 0.7 : 1.15); n++) {
          px += (actionHash(L.at, n + j * 9) - 0.5) * 11;
          py -= 7;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
      actionGlow(ctx, x, y, 16 + 26 * age, "#ff7a2a", 0.35 + 0.6 * age);
      if (still) return;
      for (let n = 0; n < 3; n++) {
        const per = mix(0.6, 0.22, age);
        const ph = sec + n * per * 0.37;
        const k = Math.floor(ph / per);
        if (actionHash(k, n) < 0.35 + age * 0.6) sk15Sparks(ctx, x, y, ph % per, k * 7 + n, 3 + Math.floor(age * 6), 60 + 80 * age, "#ffb060", 0.1);
      }
    });
  }

  // The floor in the air, then sliding on the roof and riding with it.
  if (t.mode > 0) {
    const w = throwWidth(t.plan, t.fly) / P;
    const k = throwWeight(t.plan, t.fly);
    const x = t.fx / P;
    const y = yOf(cam, top + 1);
    ctx.save();
    if (t.mode === 1) ctx.translate(0, -(1 - (t.ft / THR.fall) ** 2) * cam.hang);
    else {
      ctx.translate(sway + roofMid, y + FH / 2 + (o.thud ?? 0));
      ctx.rotate(o.lean ?? 0);
      ctx.translate(-roofMid, -y - FH / 2);
      const v = Math.abs(t.fv);
      const lead = x + (Math.sign(t.fv) * w) / 2;
      const tail = x - (Math.sign(t.fv) * w) / 2;
      // What it leaves behind it: sparks at speed, and dust for as long as it moves.
      if (!still && v > 190) {
        actionGlow(ctx, lead, y + FH, 20, "#ffc070", 0.8 * clamp01(v / 680));
        sk15Sparks(ctx, tail, y + FH, ((s.tick * 4) % 18) / 60, Math.floor(s.tick / 4), 6, 100, "#ffd98a", 0.2);
      }
      if (!still) sk15Dust(ctx, tail, y + FH - 2, 8 + v / 70, 0.3 * clamp01(v / 400), Math.floor(s.tick / 3));
    }
    sk15Deck(ctx, x - w / 2, y, w, cam.eye, DECK[k]!, SILVER_RIM);
    sk16Body(ctx, t.fly, x - w / 2, y, w, k);
    ctx.restore();
  }

  // What has come off it.
  if (!still) {
    const cut = since(s.tick, q.snap);
    if (cut < 1.7)
      for (let n = 0; n < q.cut.length; n += 5) {
        const up = q.cut[n]!;
        const x = q.cut[n + 1]! / P + sway;
        const w = q.cut[n + 2]! / P;
        const y = yOf(cam, up);
        falling(ctx, cut, x + w / 2, y, w, q.cut[n + 3]!, Math.max(0, q.cut[n + 4]!), q.snapSide, 34 + (up - q.snapAt) * 9);
        const e = q.snapSide > 0 ? x : x + w;
        sk15Sparks(ctx, e, y + FH / 2, cut, up, 12, 150, "#ffcf9a", 0.3);
        sk15Dust(ctx, e + q.snapSide * cut * 30, y + FH * 0.7 + cut * 60, 26 + cut * 60, 0.55 * (1 - cut / 0.8), up);
      }
    const gone = since(s.tick, q.lost);
    if (gone < 1.7) {
      const dir = q.lostX > (roof.l + roof.r) / 2 ? 1 : -1;
      falling(ctx, gone, q.lostX / P + sway, yOf(cam, top + 1), q.lostW / P, q.lostK, q.lostI, dir, 30 + Math.min(150, (Math.abs(q.lostV) * 60) / P / 2));
    }
  }
  sk15Street(ctx, f, cam, 0, true);

  // The landing, by weight; then a floor laid true, or a pair settled.
  if (!still) {
    ctx.save();
    ctx.translate(sway, 0);
    const land = since(s.tick, q.land);
    if (land < 0.6) {
      const big = [0.6, 1, 1.7][q.landK]!;
      // The floor may have settled since: the dust stays where it came down.
      const y = yOf(cam, q.settle >= q.land ? top : top + 1) + FH + (q.set >= q.land && q.set > 0 ? FH : 0);
      for (const d of [-1, 1]) sk15Dust(ctx, (q.landX + (d * q.landW) / 2) / P + d * (3 + land * 30 * big), y - 2, (13 + land * 34) * big, 0.42 * (1 - land / 0.6), q.land + d);
    }
    const own = t.floors[top]!.i < 0 ? top - 1 : top;
    const b = t.floors[own]!;
    for (const mark of [throwTrue(t) ? q.flush : 0, q.both]) trueLine(ctx, b.x / P, (b.x + b.w) / P, yOf(cam, own) + FH, since(s.tick, mark), false, mark);
    if (calm < 0.9) {
      trueLine(ctx, b.l / P, b.r / P, yOf(cam, own) + FH, calm, true, q.level);
      const low = t.floors[q.levelAt];
      if (low) trueLine(ctx, low.l / P, low.r / P, yOf(cam, q.levelAt) + FH, calm - 0.06, true, q.level + 9);
    }
    ctx.restore();
  }

  // The crane: the floor on its hook, or the empty hook swinging back up for another.
  const foot = cam.roof - cam.hang;
  const v = (t.reach / P / 133) * Math.sin((t.ph / 524_288) * Math.PI) * (t.pass % 2 === 0 ? t.side : -t.side);
  if (onHook(t)) {
    const lower = still ? 1 : ramp(0, 15, t.hang);
    sk16Hanging(ctx, t, t.i, throwHookX(t) / P, mix(Math.min(cam.jib + 158, foot), foot, lower), m.trolley, jib, cam.eye, v * -0.045);
  } else {
    const a = t.mode === 1 ? since(s.tick, q.drop) : since(s.tick, q.lost) + THR.fall / 60;
    const swing = (q.dropV * 60) / P;
    const x = q.dropX / P + swing * 0.33 * Math.sin(Math.min(a, 1) * 3);
    const y = foot - FH - 37 - 60 * ramp(0, 0.4, a);
    if (t.mode === 1 || a < 0.9) rigging(ctx, q.dropK, mix(m.trolley, x, 0.3), jib, mix(x, m.trolley, ramp(0.5, 0.9, a)), mix(y, jib + 60, ramp(0.35, 0.9, a)), 120, Math.sin(a * 9) * 0.13 * Math.exp(-a * 1.4), false);
  }
  sk16Next(ctx, t, ahead(t), jib, still ? 0 : 1 - ramp(0, 18, s.tick - m.slotAt));
  sk15Trolley(ctx, m.trolley, jib, 1);
  sk15Sock(ctx, SK15_SOCK_X, jib - 8, m.sock, sec);
  sk15Jib(ctx, f, jib, sk15Lamps(s, s.lostTick ?? -999, still));
  sk15Haze(ctx, f, cam);
}

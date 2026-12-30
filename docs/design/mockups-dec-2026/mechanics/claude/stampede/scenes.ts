/**
 * Stampede's three ideas in its own canyon: its road, buttes, flags, gates, wall and runners, drawn by its own functions in the order its
 * own picture draws them. One unit is 10 px of the sim: x across, y up the road from the squad's middle, z up.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { __priv as P } from "../../../../../../src/lib/arcade/stampede.renderer";
import { actionGlow, actionHash as h01, actionImage, actionSprite } from "../../../../../../src/lib/arcade/actionArt";
import { stPoint, stView, type StView } from "../../../../../../src/lib/arcade/stampedeLayout";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rgba } from "../_rig/kit";

type C = CanvasRenderingContext2D;
type V3 = [number, number, number];
/** A man: where his feet are, which way his head is from them, and his number. */
interface Man { x: number; y: number; z: number; k: number; up?: V3; cell?: number; still?: boolean; big?: number }

const poly = (c: C, v: StView, pts: V3[], fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); for (const [i, p] of pts.entries()) { const q = stPoint(v, ...p); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.closePath(); c.fill(); };
/** The game's own runners, standing, leaning or lying: the picture of him runs from his feet to where his head is. */
function men(c: C, v: StView, list: Man[], tick: number) {
  const sheet = P.litSheet(actionImage("stampede/crew")!);
  P.shade(c, list.filter((m) => m.z < 0.2 && !m.up).map((m) => stPoint(v, m.x, m.y)));
  for (const m of [...list].sort((a, b) => b.y - a.y || a.z - b.z)) {
    const bob = m.still ? 0 : 0.1 * Math.abs(Math.sin(tick * 0.26 + m.k * 1.7)), a = stPoint(v, m.x, m.y, m.z + bob), h = 2.7 * a.u * (m.big ?? 1), w = (h * 112) / 144;
    const cell = m.cell ?? (m.still ? m.k & 3 : (m.k * 7 + (tick >> 2)) & 3);
    c.save();
    c.translate(a.x, a.y);
    if (m.up) {
      const b = stPoint(v, m.x + m.up[0] * 2.9, m.y + m.up[1] * 2.9, m.z + m.up[2] * 2.9), dx = b.x - a.x, dy = b.y - a.y, len = Math.max(h * 0.55, Math.hypot(dx, dy) * 1.09);
      c.rotate(Math.atan2(dy, dx) + Math.PI / 2); c.scale(1, len / h);
    } else c.rotate((h01(m.k, 2) - 0.5) * 0.22);
    c.drawImage(sheet, cell * 112, 0, 112, 144, -w / 2, -h * 0.86, w, h);
    c.restore();
  }
}
/** A squad's own places: the sim's sunflower. */
const slots = (n: number, f: number) => { const s = P.slotsOf(n, f); return s.k.map((k: number, i: number) => ({ k, x: s.x[i] / 2560, y: s.y[i] / 2560 })) as { k: number; x: number; y: number }[]; };

/** The canyon and its road, `z` units up it; `gap` a stretch of road that has fallen in. */
function canyon(c: C, v: StView, z: number, gap?: [number, number]) {
  P.backdrop(c, v, 0); P.road(c, v, z); P.litter(c, v, z); P.haze(c, v, 0);
  if (gap) chasm(c, v, gap[0], gap[1], z);
  P.rocks(c, v, z);
  const post = actionImage("stampede/post");
  if (post) for (let j = Math.floor((z + 150) / 16); j * 16 - z > -17; j--) for (const side of [-1, 1]) {
    const y = j * 16 - z; if (gap && y > gap[0] - 1.5 && y < gap[1] + 1.5) continue;
    const at = stPoint(v, side * 17.6, y), h = 7 * at.u; c.drawImage(post, at.x - h / 8, at.y - h * 0.62, h / 4, h);
  }
}
/** A gorge across the road from y0 to y1: its far face in the canyon's own banded rock, going down into the dark. */
function chasm(c: C, v: StView, y0: number, y1: number, z: number) {
  if (y1 < -20) return;
  y0 = Math.max(-26, y0);
  const jag = (y: number, seed: number, d: number) => Array.from({ length: 33 }, (_, i): V3 => { const x = -40 + i * 2.5; return [x, y + (h01(i, seed) - 0.5) * d, 0]; });
  const near = jag(y0, 11, 1.3), far = jag(y1, 12, 1.1), path = () => { c.beginPath(); [...near, ...far.slice().reverse()].forEach((p, i) => { const q = stPoint(v, ...p); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); c.closePath(); };
  c.save(); path(); c.clip();
  const top = stPoint(v, 0, y1), foot = stPoint(v, 0, y1, -14), bottom = stPoint(v, 0, y0).y + 20;
  c.fillStyle = "#1c0906"; c.fillRect(0, top.y - 30, v.W, bottom - top.y + 60);
  const rock = actionImage("stampede/rock0");
  if (rock) {
    const h = foot.y - top.y, w = h * 0.95;
    for (let i = -4; i < 5; i++) { c.save(); c.translate(v.W / 2 - v.pan * top.u + i * w, top.y - 4); if (i & 1) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(rock, 140, 95, 170, 250, 0, 0, w + 1, h); c.restore(); }
  }
  const dark = c.createLinearGradient(0, top.y, 0, foot.y); dark.addColorStop(0, "rgba(60,14,6,.12)"); dark.addColorStop(0.35, "rgba(46,10,8,.5)"); dark.addColorStop(0.8, "rgba(18,5,8,.96)"); dark.addColorStop(1, "rgba(12,4,8,1)");
  c.fillStyle = dark; c.fillRect(0, top.y - 30, v.W, bottom - top.y + 60);
  c.restore();
  // The far lip catches the sun; the near one is a broken edge with its own thickness gone dark.
  const line = (pts: V3[], colour: string, w: number, dy = 0) => { c.strokeStyle = colour; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); pts.forEach((p, i) => { const q = stPoint(v, ...p); i ? c.lineTo(q.x, q.y + dy) : c.moveTo(q.x, q.y + dy); }); c.stroke(); };
  const uf = top.u, un = stPoint(v, 0, y0).u;
  line(far, "#ffcf96", 0.3 * uf); line(far, "rgba(110,40,16,.9)", 0.26 * uf, 0.3 * uf);
  line(near, "rgba(40,12,4,.85)", 0.5 * un); line(near, "#e39a62", 0.16 * un, 0.28 * un);
  for (let i = 0; i < 9; i++) { const x = -14 + 28 * h01(i, 31), d = 0.8 + 2.6 * h01(i, 32), r = 0.25 + 0.4 * h01(i, 33); for (const [yy, u] of [[y0 - d, un], [y1 + d, uf]] as const) { const p = stPoint(v, x + (yy === y1 + d ? 5 : 0), yy); c.fillStyle = "rgba(38,12,2,.45)"; c.beginPath(); c.ellipse(p.x + r * u * 0.7, p.y + r * u * 0.2, r * u * 1.2, r * u * 0.5, 0, 0, 7); c.fill(); c.fillStyle = i & 1 ? "#c47a4a" : "#a45a34"; c.beginPath(); c.ellipse(p.x, p.y - r * u * 0.2, r * u, r * u * 0.75, 0, 0, 7); c.fill(); } }
  void z;
}
/** Dust thrown up from a point on the road. */
const puff = (c: C, v: StView, x: number, y: number, z: number, age: number, n = 12, wide = 3, seed = 1) => { if (age < 0 || age > 0.9) return; for (let i = 0; i < n; i++) { const a = h01(i, seed) * 6.28, d = wide * (0.3 + h01(i, seed + 1)) * (1 - (1 - age / 0.9) ** 2.5), p = stPoint(v, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, z + d * 0.4 * h01(i, seed + 2)); actionGlow(c, p.x, p.y, (0.8 + 1.8 * age) * p.u, "#ffd9a0", 0.42 * (1 - age / 0.9)); } };
/** The words the game keeps on screen: the wall ahead, and how many you are. */
function words(c: C, v: StView, need: string, walls: number, n: number, x: number, under: number) {
  c.font = `800 15px 'Archivo', system-ui, sans-serif`;
  const w = c.measureText(need).width + 26;
  c.fillStyle = "rgba(44,18,8,0.9)"; c.beginPath(); c.roundRect(v.W / 2 - w / 2, 8, w, 26, 13); c.fill();
  P.say(c, need, v.W / 2, 21, 15, "#ffffff", "center", 800);
  P.dots(c, flat, walls);
  if (n) { const q = stPoint(v, x, 0); P.pill(c, clamp(q.x, 40, v.W - 40), stPoint(v, x, under).y + 25, String(n), 1, null); }
}
const gateRow = (g: any[]) => ({ t: 1, z: 0, gates: g, x: 0, amp: 0, ph: 0, v: 0, w: 0 });
/** The game's own camera, pushed in by `zoom` about the squad's row. */
const hook = (paint: (c: C, v: StView, tick: number, t: number) => void, pan: (t: number) => number, zoom: (t: number) => number): Scene["hooks"] => ({
  "stampede.paint": (_f, [c, s, size], t) => { const v = stView(size.width, size.height, pan(t)); flat = { ...v }; const z = zoom(t); v.cy = v.oy - (v.oy - v.cy) * z; v.k *= z; paint(c, v, s.tick, t); },
});
let flat: StView;
const edit = (s: any) => { s.acted = 1; s.pay = 500; s.men = 9; s.clean = 1; };

/* ------------------------------------------------------------------ A: stand on shoulders */
const LIP = 24, GAP = 13, STOP = 1.1, FALL = 2.4, DOWN = 2.86, GO = 2.98, RATE = 24, GATE_A = LIP + GAP + 21;
const roadA = (t: number) => (t < STOP ? 21 * (1 - (1 - t / STOP) ** 1.35) : 21 + Math.max(0, t - GO) * RATE - (t > GO ? 0.6 * (1 - Math.exp(-(t - GO) * 6)) : 0));
function sceneA(c: C, v: StView, tick: number, t: number) {
  const Z = roadA(t), lip = LIP - Z, far = lip + GAP;
  canyon(c, v, Z, [lip, far]);
  const gy = GATE_A - Z, cut = [-2 * 256 * 10 / 10], row = gateRow([{ k: "-", v: 20 }, { k: "x", v: 2, cap: 90 }]);
  void cut;
  const wy = GATE_A + 48 - Z; if (t > GO && wy < 150) { c.globalAlpha = ease(t, GO, GO + 0.5); P.wall(c, v, { v: 160 }, wy, 0, { number: "160", colour: "#ffffff", alpha: 1 }); c.globalAlpha = 1; }
  const through = gy <= 0, crew: Man[] = [], N = 90, all = slots(N, 0), H = 14;
  if (gy > 0) P.gates(c, v, row, [-60 * 256], gy, t > GO ? [0, N] : null, 0);
  // Forty-two make the tower: three to a layer. The rest wait, then cross.
  const theta = (h: number) => (Math.PI / 2) * clamp((t - FALL - h * 0.004) / (DOWN - FALL)) ** 2.3, foot = lip - 0.4;
  const climbers = [...all].sort((a, b) => b.y - a.y).slice(0, H * 3), rest = all.filter((m) => !climbers.includes(m)), big = slots(180, 0);
  const slotNow = (k: number, i: number) => { const a = all[i % N]!, b = big[k]!; const u = ease(t, 4.5, 4.85); return { x: mix(a.x, b.x * 1.35, u) + 4.5 * ease(t, 3.9, 4.4), y: mix(a.y, b.y, u) }; };
  climbers.forEach((m, i) => {
    const h = Math.floor(i / 3), side = (i % 3) - 1 + (h & 1 ? 0.28 : -0.28) * (h < H - 1 ? 1 : 0), a = theta(h), sway = 0.16 * Math.sin(t * 5) * (h / H) ** 2 * ease(t, 1.6, 2.2) * (1 - ease(t, FALL, DOWN)), bounce = t > DOWN ? Math.exp(-(t - DOWN) * 7) * Math.sin((t - DOWN) * 26) * 0.7 : 0;
    const spot: V3 = [side * mix(1.12, 1.0, h / H) + (h01(i, 5) - 0.5) * 0.25 + sway * 2, foot + h * 1.08 * Math.sin(a), h * 1.08 * Math.cos(a) - (Math.sin(a) ** 6) * 0.55 * Math.sin((Math.PI * h) / (H - 1)) + bounce * Math.sin((Math.PI * h) / (H - 1))];
    const from = 1.08 + h * 0.062 + (i % 3) * 0.02, p = ease(t, from, from + 0.34);
    const off = t > 3.78 + (H - h) * 0.012 ? ease(t, 3.78 + (H - h) * 0.012, 4.4) : 0;
    if (off > 0) { const s = slotNow(i, i); crew.push({ x: mix(spot[0], s.x, off), y: mix(spot[1], s.y, off), z: 0, k: m.k }); return; }
    const foot0 = clamp(p * 2.2), rise = clamp((p - 0.3) / 0.7);
    crew.push({ x: mix(m.x, spot[0], foot0), y: Math.min(mix(m.y, foot - 1.1, foot0), foot) + (p >= 1 ? spot[1] - (foot - 1.1) : rise * 1.1), z: spot[2] * rise, k: m.k, still: p >= 1, up: p >= 1 ? [sway, Math.sin(a), Math.cos(a)] : undefined });
  });
  rest.forEach((m, i) => {
    const file = ease(t, 2.4, GO + 0.05), row = Math.floor(i / 4), fx = ((i % 4) - 1.5) * 0.82, fy = 1.6 - row * 1.02, wide = ease(t, 3.75, 4.3), s = slotNow(42 + i, 42 + i);
    let x = mix(Math.abs(m.x) < 0.1 ? m.x : m.x * 1.15, fx, file), y = mix(Math.min(m.y, lip - 2.6) - (t < STOP ? 0 : 0.8), fy, file);
    if (wide > 0) { x = mix(x, s.x, wide); y = mix(y, s.y, wide); }
    const over = clamp((y - lip) / 0.6 + 0.6) * clamp((far + 1.6 - y) / 0.8);
    crew.push({ x, y, z: over > 0 ? 0.75 * over : 0, k: m.k, still: t > STOP + 0.15 && t < GO });
  });
  if (t > 4.5) { const u = ease(t, 4.5, 4.85); for (let i = 90; i < 180; i++) { const b = big[i]!, a = all[i % 90]!; crew.push({ x: mix(a.x, b.x * 1.35, u) + 4.5, y: mix(a.y, b.y, u), z: 0, k: b.k }); } }
  // The fallen tower's shadow on the far rock.
  if (t > FALL + 0.25 && t < 4.2) { const k = clamp((t - FALL - 0.25) / 0.2) * (1 - ease(t, 3.8, 4.1)); poly(c, v, [[-1.2, far - 0.3, 0], [2.6, far - 0.3, 0], [2.9, far + 1.5, 0], [-1.1, far + 1.5, 0]], `rgba(38,12,2,${0.35 * k})`); }
  if (t < STOP || t > GO) P.dust(c, v, stPoint(v, 0, 0), 4, 60, tick);
  men(c, v, crew, tick);
  puff(c, v, 0, far + 0.8, 0, t - DOWN, 16, 5, 4); puff(c, v, 0, lip - 1, 0, t - STOP, 10, 4, 9);
  if (through) { const p = clamp((t - tGateA) / 0.2); if (p < 1) P.gates(c, v, row, [-60 * 256], 0.2 - p * 1.4, null, 0.55 + 0.45 * p); }
  words(c, v, "Wall 1 needs 160", 0, t > tGateA ? 180 : 90, mix(0, 4.5, ease(t, 3.9, 4.4)), mix(-4.4, -10.5, ease(t, 2.5, 2.9) * (1 - ease(t, 4.0, 4.3))));
}
const tGateA = GO + (GATE_A - 21 + 0.6) / RATE;

/* ------------------------------------------------------------------ B: shove the post */
const AT_B = 26, REACH = 1.08, OPEN0 = 1.35, OPEN1 = 2.85, LEAVE = 2.92, NB = 54, WALL_B = 22;
const roadB = (t: number) => (t < REACH ? 19.4 * (t / REACH) : 19.4 + Math.max(0, t - LEAVE) * 20);
const cutB = (t: number) => keys(t, [[OPEN0, 7.4], [1.9, 3.6], [2.05, 3.2], [OPEN1, -7.5]]);
const throughB = LEAVE + (AT_B - 19.4) / 20, wallB = LEAVE + (AT_B - 19.4 + WALL_B) / 20;
function sceneB(c: C, v: StView, tick: number, t: number) {
  const Z = roadB(Math.min(t, wallB)), gy = AT_B - Z, wy = AT_B + WALL_B - Z, cut = cutB(t), moving = t > OPEN0 && t < OPEN1;
  canyon(c, v, Z);
  const cap = Math.max(16, Math.round((15 - cut) * 2.7 / 2) * 2), row = gateRow([{ k: "/", v: 2 }, { k: "x", v: 3, cap }]);
  P.wall(c, v, { v: 120 }, Math.max(0.4, wy), 0, { number: "120", colour: "#ffffff", alpha: t > wallB ? 1 - ease(t, wallB + 0.1, wallB + 0.3) : 1 });
  const cx = keys(t, [[0, 2], [REACH, 9], [OPEN0, 9.6], [OPEN1, -2], [throughB + 0.4, 0], [wallB, 0]]), crew: Man[] = [];
  if (gy > 0) {
    // The slot the post runs in, and its light.
    const a = stPoint(v, -15, gy), w = 30 * a.u;
    c.fillStyle = "#1c0a04"; c.fillRect(a.x, a.y - 0.3 * a.u, w, 0.62 * a.u);
    P.gates(c, v, row, [Math.round(cut * 10 * 256)], gy, gy < 24 ? [0, NB] : null, 0);
    c.fillStyle = "#ffd45e"; c.fillRect(a.x, a.y + 0.2 * a.u, w, Math.max(1, 0.1 * a.u));
    if (gy < 24) divider(c, v, cut, gy);
  }
  const all = slots(NB, 0), many = slots(162, 0), after = ease(t, throughB, throughB + 0.45);
  const pushers = [...all].sort((a, b) => b.y - a.y).slice(0, 20), at = ease(t, 0.95, 1.4) * (1 - ease(t, OPEN1 - 0.05, throughB));
  if (t < wallB) all.forEach((m) => {
    const p = pushers.indexOf(m), b = many[m.k]!, base = { x: mix(cx + m.x * mix(1, 0.8, at), clamp(cx + b.x, -14.5, 14.5), after), y: mix(m.y - 2.2 * at, b.y, after) };
    if (p < 0 || at <= 0) return void crew.push({ ...base, z: 0, k: m.k, still: t > REACH + 0.2 && t < OPEN0 });
    const col = Math.floor(p / 5), r = p % 5, step = moving ? 0.16 * Math.sin(t * 17 + p * 1.9) : 0;
    crew.push({ x: mix(base.x, cut + 1.25 + col * 1.15 + (r % 2) * 0.35 + step, at), y: mix(base.y, gy - 1.0 - r * 1.18, at), z: 0, k: m.k, still: !moving, up: at > 0.5 ? [-0.62 * at * (0.75 + 0.25 * ease(t, 1.3, 1.6)), 0.12, 0.78] : undefined });
  });
  if (after > 0 && t < wallB) for (let i = NB; i < 162; i++) { const b = many[i]!, a = all[i % NB]!; crew.push({ x: mix(cx + a.x, clamp(cx + b.x, -14.5, 14.5), after), y: mix(a.y, b.y, after), z: 0, k: b.k }); }
  if (t < REACH || t > LEAVE) P.dust(c, v, stPoint(v, cx, 0), 5, 60, tick);
  if (t < wallB) men(c, v, crew, tick);
  else {
    const k = clamp((t - wallB) / 0.95);
const pile: Man[] = slots(162, 0).sort((p, q) => q.y - p.y).map((m, i) => { const q = spots[i]!, u = ease(clamp(k * 1.6 - (i / 162) * 0.6), 0, 1); return { x: mix(m.x, q[0], u), y: mix(m.y, q[1], u), z: mix(0, q[2], u) + Math.sin(u * Math.PI) * 1.1, k: m.k }; });
    men(c, v, pile, tick);
    for (let i = 0; i < 7; i++) { const up = ease(k, 0.6 + i * 0.05, 0.72 + i * 0.05); if (up > 0) { const p = stPoint(v, (i - 3) * 2.4 * ease(up, 0.5, 1), 1.8, 13 * up); P.person(c, actionImage("stampede/crew"), 4, p.x, p.y, p.u * 1.12); } }
  }
  if (moving) {
    // The post grinds along: sparks at its foot, dust off the slot.
    const p = stPoint(v, cut, gy); actionGlow(c, p.x, p.y, 1.2 * p.u, "#ffb52e", 0.3);
    for (let i = 0; i < 16; i++) { const q = (t * 3.4 + h01(i, 3)) % 1, d = q * (1.2 + 2.6 * h01(i, 4)) * p.u; c.strokeStyle = rgba(i % 3 ? "#FFC25A" : "#FFFFFF", 1 - q); c.lineWidth = 2 * (1 - q) + 0.4; c.beginPath(); const sx = p.x + d * 0.9, sy = p.y - d * (0.9 - 1.1 * q) * (0.4 + h01(i, 5)); c.moveTo(sx, sy); c.lineTo(sx - 5, sy + 2); c.stroke(); }
    puff(c, v, cut + 1, gy - 3, 0, (t * 1.6) % 0.9, 8, 2, 6);
  }
  if (gy <= 0) { const p = clamp((t - throughB) / 0.2); if (p < 1) P.gates(c, v, row, [Math.round(cut * 2560)], 0.2 - p * 1.4, null, 0.55 + 0.45 * p); }
  words(c, v, "Wall 1 needs 120", 0, t < wallB ? (t > throughB ? 162 : NB) : 0, cx, t > REACH && t < LEAVE ? -6 : -4.6);
}
/** The pile against the wall, thirteen men high: broad at the foot, a few across at the lip. */
const spots: V3[] = (() => { const out: V3[] = []; for (let h = 0; h < 13; h++) { const w = Math.round(9 - h * 0.45), deep = h < 3 ? 3 : h < 7 ? 2 : 1; for (let d = deep - 1; d >= 0; d--) for (let i = 0; i < w; i++) out.push([(i - (w - 1) / 2) * 1.02 + (h01(out.length, 3) - 0.5) * 0.4 + (h & 1 ? 0.25 : -0.25), -1.1 - d * 1.05 - h01(out.length, 4) * 0.3, h * 0.98 + h01(out.length, 5) * 0.12]); } while (out.length < 162) { const i = out.length; out.push([(h01(i, 8) - 0.5) * 11, -4.2 - 2.5 * h01(i, 9), 0]); } return out; })();
/** The divider: a low brick spur that stands out from the foot of the post towards the crowd, with the gate's stone cap. */
function divider(c: C, v: StView, x: number, gy: number) {
  const w = 0.55, L = 6.6, H = 2.1, y0 = gy - L;
  poly(c, v, [[x + w, y0, 0], [x + w + 1.6, y0 + 0.4, 0], [x + w + 1.6, gy, 0], [x + w, gy, 0]], "rgba(38,12,2,.36)");
  const side = v.pan > x ? 1 : -1;
  poly(c, v, [[x + side * w, y0, 0], [x + side * w, gy, 0], [x + side * w, gy, H], [x + side * w, y0, H]], "#9c4524");
  for (let i = 0; i < 5; i++) for (const z of [0.7, 1.4]) { const a = stPoint(v, x + side * w, y0 + i * (L / 5), z), b = stPoint(v, x + side * w, y0 + (i + 1) * (L / 5), z); c.strokeStyle = "rgba(60,18,6,.6)"; c.lineWidth = 0.07 * a.u; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  poly(c, v, [[x - w, y0, 0], [x + w, y0, 0], [x + w, y0, H], [x - w, y0, H]], "#c9622f");
  for (const z of [0.7, 1.4]) { const a = stPoint(v, x - w, y0, z), b = stPoint(v, x + w, y0, z); c.strokeStyle = "rgba(70,22,8,.7)"; c.lineWidth = 0.08 * a.u; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  poly(c, v, [[x - w - 0.15, y0 - 0.15, H], [x + w + 0.15, y0 - 0.15, H], [x + w + 0.15, gy, H], [x - w - 0.15, gy, H]], "#f3cfa0");
  poly(c, v, [[x - w - 0.15, y0 - 0.15, H - 0.35], [x + w + 0.15, y0 - 0.15, H - 0.35], [x + w + 0.15, y0 - 0.15, H], [x - w - 0.15, y0 - 0.15, H]], "#d79a5f");
}

/* ------------------------------------------------------------------ C: runners ahead */
const SAW = 47, LEVER = SAW + 10, FLICK = 0.78, ARRIVE = 1.72, PULL = 2.02, SUNK = 2.5, RUN = 16, NC = 70, LX = 11.4;
const sawTurn = (t: number) => (t < PULL ? t * 13 : PULL * 13 + 13 * 0.32 * (1 - Math.exp(-(t - PULL) / 0.32)));
function sceneC(c: C, v: StView, tick: number, t: number) {
  const Z = RUN * t, sy = SAW - Z, ly = LEVER - Z, pull = ease(t, ARRIVE + 0.1, PULL) ** 1.6, sink = ease(t, PULL, SUNK) ** 1.4;
  canyon(c, v, Z);
  P.gates(c, v, gateRow([{ k: "x", v: 2, cap: 80 }, { k: "+", v: 25 }]), [60 * 256], LEVER + 30 - Z, null, 0);
  const ahead: Man[] = [0, 1, 2, 3, 4].map((i) => {
    // Away from the pack, past the saw's side, and up on to the arm.
    const u = clamp((t - FLICK - i * 0.04) / (ARRIVE - FLICK)), k = u ** 0.9, world = mix(RUN * Math.min(t, FLICK) + 2.6 - i * 0.8, LEVER - 0.9, k), px = lin(k, [[0, 2.5 + i * 0.6], [0.35, 9.9 + i * 0.55], [0.8, 10.6 + (i % 3) * 0.9], [1, LX - 1.4 + i * 0.4]]);
    const back = ease(t, SUNK + 0.5, SUNK + 0.9);
    if (t < ARRIVE + 0.04) return { x: px, y: world - Z, z: 0, k: 100 + i, up: u > 0 && u < 1 ? [0, 0.42, 0.86] as V3 : undefined };
    if (back > 0) return { x: mix(LX - 3 + i * 1.3, 5 + i, back), y: mix(ly - 1.2, 1.5 - i, back), z: 0, k: 100 + i };
    const arm = armAt(ly, pull, 0.5 + i * 0.11), hop = ease(t, ARRIVE + 0.04, ARRIVE + 0.16), off = ease(t, PULL + 0.12, PULL + 0.3);
    if (off > 0) return { x: LX - 3 + i * 1.3, y: ly - 1.1, z: 0, k: 100 + i, cell: 4, still: true, big: 1.08 };
    return { x: mix(LX - 1.4 + i * 0.4, arm[0], hop), y: ly - 0.6, z: Math.max(0, (arm[2] - 1.9) * hop), k: 100 + i, still: true, up: [0.25, 0, 0.95] as V3 };
  });
  const all = slots(NC, 0), cx = keys(t, [[0, 1.5], [1.2, 0], [2.6, -1], [3.6, 0]]), crew: Man[] = all.map((m) => ({ x: cx + m.x, y: m.y, z: 0, k: m.k }));
  if (t < FLICK) crew.push(...ahead.splice(0).map((m, i) => ({ ...m, x: cx + 2.5 + i * 0.6 })));
  if (ly > -17) lever(c, v, ly, pull, ahead.filter((m) => m.y > sy && t < SUNK + 0.5), tick);
  if (sy > -14) blade(c, v, -3.4, sy, 23, sawTurn(t), sink, t);
  P.dust(c, v, stPoint(v, cx, 0), 5, 70, tick);
  men(c, v, [...crew, ...ahead.filter((m) => m.y <= sy || t >= SUNK + 0.5)], tick);
  puff(c, v, -3, sy, 0, t - SUNK + 0.12, 18, 9, 8);
  words(c, v, "Wall 1 needs 120", 0, t < FLICK ? 75 : t < SUNK + 0.8 ? 70 : 75, cx, -4.6);
}
/** A point `k` along the lever's arm; it falls from left of upright to well right as it is pulled. */
const armAt = (y: number, pull: number, k: number): V3 => { const a = mix(-0.62, 0.62, pull); return [LX - 0.4 + Math.sin(a) * 7 * k, y, 1.6 + Math.cos(a) * 7 * k]; };
function lever(c: C, v: StView, y: number, pull: number, on: Man[], tick: number) {
  const x = LX - 0.4, w = 1.9, d = 1.3, h = 1.9;
  poly(c, v, [[x - w, y - d, 0], [x + w + 2, y - d + 0.5, 0], [x + w + 2, y + d, 0], [x - w, y + d, 0]], "rgba(38,12,2,.36)");
  poly(c, v, [[x - w, y - d, h], [x + w, y - d, h], [x + w, y + d, h], [x - w, y + d, h]], "#f3cfa0");
  poly(c, v, [[x - w, y - d, 0], [x + w, y - d, 0], [x + w, y - d, h], [x - w, y - d, h]], "#c9622f");
  for (const z of [0.5, 1]) { const a = stPoint(v, x - w, y - d, z), b = stPoint(v, x + w, y - d, z); c.strokeStyle = "rgba(70,22,8,.7)"; c.lineWidth = 0.08 * a.u; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  const p0 = armAt(y, pull, 0), p1 = armAt(y, pull, 1), a = stPoint(v, ...p0), b = stPoint(v, ...p1), r = 0.78 * b.u;
  const bar = (lw: number, colour: string, dx = 0) => { c.strokeStyle = colour; c.lineWidth = lw * a.u; c.lineCap = "round"; c.beginPath(); c.moveTo(a.x + dx * a.u, a.y); c.lineTo(b.x + dx * a.u, b.y); c.stroke(); };
  bar(0.62, "#4a2412"); bar(0.44, "#a5673a"); bar(0.14, "#e8b98a", -0.09);
  c.fillStyle = "#6d3a1c"; c.beginPath(); c.arc(a.x, a.y, 0.55 * a.u, 0, 7); c.fill(); c.fillStyle = "#ffd45e"; c.beginPath(); c.arc(a.x, a.y, 0.34 * a.u, 0, 7); c.fill();
  men(c, v, on, tick);
  const ball = c.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.1, b.x, b.y, r); ball.addColorStop(0, "#fff6cf"); ball.addColorStop(0.35, "#ffcf4a"); ball.addColorStop(1, "#a55a0c");
  c.fillStyle = ball; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fill();
  actionGlow(c, b.x, b.y, r * 2.4, pull > 0.9 ? "#3dff8f" : "#ff5a2a", 0.4);
}
/** The road's own saw, a great one: the look's blade on its red rail, winding down and dropping into its slot. */
function blade(c: C, v: StView, x: number, y: number, wide: number, turn: number, sink: number, t: number) {
  const base = stPoint(v, x, y), r = (wide / 2) * base.u, l = stPoint(v, -15, y), w = 30 * base.u, cy = base.y - r * 0.52 + sink * r * 1.7;
  c.fillStyle = "#1c0a04"; c.fillRect(l.x, l.y - 0.3 * base.u, w, 0.5 * base.u);
  const rail = sink > 0.95 ? "#8a5a3a" : "#ff4a34"; c.fillStyle = rail; c.fillRect(l.x, l.y - 0.34 * base.u, w, Math.max(1, 0.12 * base.u)); c.fillRect(l.x, l.y + 0.14 * base.u, w, Math.max(1, 0.12 * base.u));
  if (sink >= 1) return;
  actionGlow(c, base.x, base.y, r * 1.2, "#ff5a2a", 0.3 * (1 - sink));
  c.save(); c.beginPath(); c.rect(base.x - r * 1.2, base.y - r * 3, r * 2.4, r * 3); c.clip();
  const img = actionImage("stampede/saw"); if (img) actionSprite(c, img, base.x, cy, r * 2.16, turn);
  c.restore();
  if (sink < 0.5) for (let i = 0; i < 14; i++) { const q = (t * 2.6 + h01(i, 21)) % 1, a = -0.25 - 1.0 * h01(i, 22), d = q * (2 + 4 * h01(i, 23)) * base.u, side = i & 1 ? 1 : -1, px = base.x + side * r * 0.86 + side * Math.cos(a) * d, py = base.y + Math.sin(a) * d + 3 * q * q * base.u; c.strokeStyle = rgba(i % 3 ? "#FFB04A" : "#FFFFFF", (1 - q) * (1 - sink * 2)); c.lineWidth = 1.8 * (1 - q) + 0.3; c.beginPath(); c.moveTo(px, py); c.lineTo(px - side * 6, py + 3); c.stroke(); }
}

const base = 90;
export default [
  {
    id: "a", secs: 5.2, stills: [0.35, 1.5, 2.3, 2.93, 3.4, 4.95], tick: (t) => base + t * 60, edit: (s: any) => void (s.acted = 0), settle: 26, hooks: hook(sceneA, (t) => 1.6 * ease(t, 3.9, 4.5), (t) => 1 + 0.26 * ease(t, 1, 1.6) - 0.26 * ease(t, 3.7, 4.4)),
    art(g, t) { if (t < 0.9) g.thumb(204, 716, { down: false }); else if (t < FALL) g.thumb(204, 716); else if (t < FALL + 0.7) g.thumb(204, 716, { down: false }); else g.thumb(mix(204, 262, ease(t, 3.6, 4.2)), 716); },
  },
  {
    id: "b", secs: 5.4, stills: [0.4, 1.3, 1.85, 2.75, 3.75, 5.2], tick: (t) => base + t * 60, edit, settle: 26, hooks: hook(sceneB, (t) => keys(t, [[0, 1.5], [REACH, 5.4], [OPEN0, 5.4], [OPEN1, 0], [wallB, 0]]), (t) => 1 + 0.16 * ease(t, 0.9, 1.4) - 0.16 * ease(t, 2.8, 3.4)),
    art(g, t) { const x = keys(t, [[0.2, 215], [REACH, 306], [OPEN0, 306], [OPEN1, 196], [wallB, 200]]); if (t < 0.12 || t > wallB) g.thumb(x, 736, { down: false }); else g.thumb(x, 736, { from: t > OPEN0 && t < OPEN1 ? [2, 1].map((k) => [Math.min(306, x + k * 24), 736] as [number, number]) : undefined }); },
  },
  {
    id: "c", secs: 4.6, stills: [0.5, 1.1, 1.52, 1.96, 2.36, 3.4], tick: (t) => base + t * 60, edit, settle: 26, hooks: hook(sceneC, (t) => keys(t, [[0, 1], [1.1, 1], [1.9, 4.8], [2.6, 5], [3.4, 0.5]]), (t) => 1 + 0.24 * ease(t, 1.2, 1.9) - 0.24 * ease(t, 2.5, 3.3)),
    art(g, t) { const y = mix(738, 640, ease(t, FLICK - 0.12, FLICK + 0.06)); if (t < FLICK + 0.06) g.thumb(214, y, { from: y < 730 ? [[214, 738], [214, mix(738, y, 0.5)]] : undefined }); else if (t < 1.5) g.thumb(214, 640, { down: false, from: [[214, 738], [214, 705], [214, 672]] }); else g.thumb(204, 738); },
  },
] satisfies Scene[];

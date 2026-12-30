/** Iron Wall's three ideas on its real screen: its own tanks, gun and blasts; the ground itself is cut and repainted from the signed field picture, laid between the field and the tanks. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { __priv as F } from "../../../../../../src/lib/arcade/bastionField.renderer";
import { __priv as V } from "../../../../../../src/lib/arcade/bastionValley.renderer";
import { valleyRects } from "../../../../../../src/lib/arcade/bastionValley";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, worldMap, type G } from "../_rig/kit";

type C2 = CanvasRenderingContext2D;
interface Tank { i: number; kind: number; road: number; d: number; off?: number; tracks?: number; gun?: number; hp?: number; charge?: number; flash?: number; tilt?: number; sink?: number; dx?: number; dy?: number; side?: number; dir?: 1 | -1 }
interface Wreck { i: number; kind: number; road: number; d: number; off?: number; at: number }
interface Shot {
  tanks: (t: number) => Tank[]; aim: (t: number) => [number, number]; shots?: { from: number; at: number; x: number; y: number }[]; wrecks?: Wreck[]; mag: (t: number) => number;
  over?: (c: C2, t: number) => void; ground?: (c: C2, t: number, img: HTMLImageElement) => void; down: (t: number) => boolean; second?: (t: number) => boolean; armour?: (t: number) => number;
}
const map = worldMap(), TICK = 1200;
const tk = (t: number) => TICK + Math.round(t * 60);
let live: Tank[] = [];
const edit = (o: Shot) => (s: any, t: number) => {
  const [x, y] = o.aim(t);
  live = o.tanks(t);
  Object.assign(s, { aimX: Math.round(x), aimY: Math.round(y), aiming: 1, mag: o.mag(t), reloadAt: -1, reloadEnd: 0, reloadTap: 0, health: 100, hurtAt: 0, marks: [], ended: 0, through: [], destroyedHp: 14 });
  s.tanks = live.map((q) => ({ i: q.i, kind: q.kind, road: q.road, d: Math.round(q.d * 256), v: 0, hp: q.hp ?? [1, 3, 6][q.kind], tracks: q.tracks ?? 1, gun: q.gun ?? (q.kind ? 1 : 0), fireAt: q.charge ? s.tick + Math.round((1 - q.charge) * 180) : s.tick + 9000, wait: 0, way: 1, off: Math.round(q.off ?? 0), turned: 0, flash: q.flash ?? 0 }));
  s.shells = (o.shots ?? []).filter((q) => t >= q.from && t < q.at).map((q) => ({ x: q.x, y: q.y, from: tk(q.from), at: tk(q.at), size: 0 }));
};
const rects = (q: { kind: number; road: number; d: number; off?: number }) => valleyRects(q.kind, q.road, Math.round(q.d * 256), Math.round(q.off ?? 0));
const hooks = (o: Shot): Scene["hooks"] => ({
  "bastionValley.paintMark": (orig, a) => { map.read(a[0]); orig(...a); },
  "bastionValley.look": (_, [, s], t) => ({ seed: s.seed, tick: s.tick, last: new Map(), end: -1, wrecks: (o.wrecks ?? []).filter((w) => t >= w.at).map((w) => ({ r: rects(w), kind: w.kind, i: w.i, at: tk(w.at) })) }),
  "bastionValley.paintValleyTank": (orig, [c, r, kind, look]) => {
    const q = live.find((w) => { const z = rects(w); return z.cx === r.cx && z.ground === r.ground && w.kind === kind; });
    if (!q || (!q.tilt && !q.dx && !q.dy && q.side === undefined)) return orig(c, r, kind, look);
    c.save(); c.translate(r.cx + (q.dx ?? 0), r.ground + (q.dy ?? 0)); c.rotate(q.tilt ?? 0); c.translate(-r.cx, -r.ground);
    orig(c, { ...r, side: q.side ?? r.side, dir: q.dir ?? r.dir }, kind, look); c.restore();
  },
  "bastionValley.paintMarks": (orig, a, t) => { orig(...a); o.over?.(a[0], t); },
});
/** The ground, cut and repainted in the field picture's own px (two to one of the world's, 85 world px further left). */
let sheet: HTMLCanvasElement | null = null, tex: T.CanvasTexture | null = null;
const ground = (o: Shot) => (k: Three, t: number) => {
  const img = F.fieldImage("field") as HTMLImageElement | null;
  if (!img || !o.ground) return;
  if (!sheet) { sheet = document.createElement("canvas"); sheet.width = 1120; sheet.height = 1624; }
  const c = sheet.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1120, 1624); o.ground(c, t, img);
  tex?.dispose(); tex = new T.CanvasTexture(sheet); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
  const m = new T.Mesh(new T.PlaneGeometry(560, 812), new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  m.position.set(195, 720 - 406, 0); m.renderOrder = -9; m.frustumCulled = false; k.group.add(m);
};
const px = (x: number, y: number): [number, number] => [(x + 85) * 2, y * 2];
const shape = (c: C2, p: readonly (readonly [number, number])[]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const smooth = (c: C2, p: readonly (readonly [number, number])[], first = true) => { if (first) c.moveTo(...(p[0] as [number, number])); for (let i = 1; i < p.length - 1; i++) { const m = [(p[i]![0] + p[i + 1]![0]) / 2, (p[i]![1] + p[i + 1]![1]) / 2]; c.quadraticCurveTo(p[i]![0], p[i]![1], m[0]!, m[1]!); } c.lineTo(...(p.at(-1) as [number, number])); };

/* A: shape the valley. */
const HIT1 = 1.0, HIT2 = 3.3;
/** The middle bridge down in the river: the far road cut off at a raw bank, slabs on end in the water. */
function bridgeDown(c: C2, img: HTMLImageElement, a: number, t: number) {
  if (a < 0) return;
  c.save();
  shape(c, [[430, 636], [447, 627], [500, 634], [562, 624], [578, 632], [576, 694], [566, 704], [520, 712], [486, 724], [448, 732], [434, 700]]); c.clip();
  // The river runs through, as it does either side.
  c.drawImage(img, 20, 652, 210, 34, 424, 646, 160, 56);
  const deep = c.createLinearGradient(0, 640, 0, 706); deep.addColorStop(0, "rgba(38,34,28,.75)"); deep.addColorStop(0.3, "rgba(60,58,50,.12)"); deep.addColorStop(1, "rgba(40,34,26,.35)"); c.fillStyle = deep; c.fillRect(424, 626, 160, 110);
  // Raw earth, far bank and near bank.
  const far = c.createLinearGradient(0, 628, 0, 660); far.addColorStop(0, "#A08A66"); far.addColorStop(0.16, "#5B4030"); far.addColorStop(1, "#33241A"); c.fillStyle = far;
  shape(c, [[430, 622], [580, 618], [578, 648], [560, 652], [548, 646], [530, 656], [508, 649], [492, 657], [470, 650], [456, 658], [430, 652]]); c.fill();
  const near = c.createLinearGradient(0, 690, 0, 730); near.addColorStop(0, "#2F2219"); near.addColorStop(0.25, "#5A4030"); near.addColorStop(0.8, "#8A6F50"); near.addColorStop(1, "#B09870"); c.fillStyle = near;
  shape(c, [[430, 742], [430, 708], [446, 700], [458, 706], [480, 697], [498, 703], [520, 694], [540, 698], [560, 688], [580, 690], [580, 742]]); c.fill();
  c.restore();
  // Slabs: pieces of the bridge itself, fallen in.
  const slabs: [number, number, number, number, number, number, number, number][] = [[446, 642, 44, 30, 462, 676, 0.5, 0.9], [492, 644, 40, 32, 500, 664, -0.42, 0.85], [532, 640, 34, 40, 540, 682, 0.72, 0.95], [452, 678, 36, 26, 486, 692, -0.9, 0.8], [520, 672, 40, 20, 522, 700, 0.16, 0.8], [540, 644, 26, 18, 562, 662, 1.1, 0.9]];
  slabs.forEach(([sx, sy, w, h, x, y, r, s], i) => {
    const f = clamp(a / (0.28 + i * 0.05)), q = f * f, X = mix(sx + w / 2, x, q), Y = mix(sy + h / 2, y, q) - 26 * Math.sin(Math.PI * f) * (i % 2 ? 1 : 0.4), sink = f >= 1 ? 0.42 : 0;
    c.save(); c.translate(X, Y); c.rotate(r * q); c.scale(s, s);
    shape(c, [[-w / 2, -h / 2 + 3], [-w / 6, -h / 2], [w / 2 - 2, -h / 2 + 2], [w / 2, h / 6], [w / 4, h / 2 - 2], [-w / 2 + 4, h / 2]]);
    c.save(); c.translate(3, 6); c.fillStyle = "#26201A"; c.fill(); c.translate(-1, -2); c.fillStyle = "#6E6C64"; c.fill(); c.restore();
    c.save(); c.clip(); c.drawImage(img, sx, sy, w, h, -w / 2, -h / 2, w, h); const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, "rgba(255,246,222,.18)"); g.addColorStop(1, "rgba(24,20,18,.42)"); c.fillStyle = g; c.fillRect(-w, -h, 2 * w, 2 * h); c.restore();
    c.restore();
    if (sink) { c.save(); c.globalAlpha = 0.85; c.strokeStyle = "rgba(206,208,196,.75)"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(X, Y + h * s * 0.42, w * 0.5 + 2 * Math.sin(t * 4 + i), 4, 0, 0.1, 3.0); c.stroke(); c.restore(); }
  });
}
const LEFT: [number, number][] = [[256, 690], [274, 716], [297, 775], [321, 835], [302, 910], [284, 980], [262, 1060], [238, 1150], [234, 1190]], RIGHT: [number, number][] = [[402, 690], [412, 716], [442, 762], [464, 806], [467, 850], [456, 912], [444, 1000], [424, 1100], [404, 1190]];
const edgeAt = (p: [number, number][], y: number) => lin(y, p.map(([x, Y]) => [Y, x] as [number, number]));
const front = (a: number) => mix(694, 1150, clamp(1 - (1 - clamp(a / 1.25)) ** 1.7));
/** The river let in: down the cut road, brown and quick, foam at its head and along its banks. */
function flood(c: C2, img: HTMLImageElement, a: number) {
  if (a < 0) return;
  const y1 = front(a), wide = clamp(a / 0.35), L = (y: number) => mix(edgeAt(LEFT, y) + 50, edgeAt(LEFT, y) - 3, wide), R = (y: number) => mix(edgeAt(RIGHT, y) - 66, edgeAt(RIGHT, y) + 3, wide);
  const ys = Array.from({ length: 34 }, (_, i) => mix(676, y1, i / 33)), wob = (y: number, k: number) => 3.5 * Math.sin(y * 0.09 + k) + 2 * Math.sin(y * 0.21 - a * 6 + k), left = ys.map((y) => [L(y) + wob(y, 0), y] as [number, number]), right = ys.map((y) => [R(y) + wob(y, 2), y] as [number, number]);
  const nose = Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = mix(left.at(-1)![0], right.at(-1)![0], u); return [x, y1 + 30 * Math.sin(Math.PI * u) + 6 * Math.sin(u * 13 + a * 9)] as [number, number]; });
  const body = () => { c.beginPath(); smooth(c, left); smooth(c, nose, false); smooth(c, [...right].reverse(), false); c.closePath(); };
  // Wet earth round it.
  c.save(); body(); c.lineWidth = 15; c.strokeStyle = "rgba(38,24,14,.5)"; c.stroke(); c.restore();
  c.save(); body(); const g = c.createLinearGradient(0, 676, 0, 1190); g.addColorStop(0, "#747469"); g.addColorStop(0.3, "#7C776A"); g.addColorStop(1, "#8B7C68"); c.fillStyle = g; c.fill(); c.clip();
  // Banks deep and dark at the sides, and the current drawn out along the road.
  for (const [s, e] of [[left, 1], [right, -1]] as const) { c.beginPath(); smooth(c, s); c.lineWidth = 34; c.strokeStyle = "rgba(36,30,24,.3)"; c.stroke(); void e; }
  const r = rand(7);
  for (let i = 0; i < 120; i++) {
    const u = 0.04 + 0.92 * r(), v = (r() + a * (0.55 + 0.35 * r())) % 1, y = 680 + v * 520, len = 16 + 30 * r() * (0.6 + v), x0 = mix(L(y), R(y), u), x2 = mix(L(y + len), R(y + len), u), k = 0.5 + 0.8 * v, hi = r();
    if (y + len > y1 + 26) continue;
    c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + (r() - 0.5) * 9, y + len / 2, x2, y + len); c.strokeStyle = hi > 0.42 ? `rgba(214,212,196,${0.16 + 0.4 * hi})` : "rgba(52,46,38,.34)"; c.lineWidth = (hi > 0.8 ? 3 : 1.7) * k; c.lineCap = "round"; c.stroke();
  }
  c.restore();
  // Foam: along the edges, and thick at the head.
  const foam = (x: number, y: number, s: number, al: number) => { c.beginPath(); c.ellipse(x, y, s * 1.5, s * 0.8, 0, 0, 7); c.fillStyle = `rgba(232,228,212,${al})`; c.fill(); c.beginPath(); c.ellipse(x + s * 0.2, y + s * 0.45, s * 1.2, s * 0.42, 0, 0, 7); c.fillStyle = `rgba(150,138,118,${al * 0.7})`; c.fill(); };
  for (const s of [left, right]) s.forEach(([x, y], i) => { if (i % 1 === 0) for (let j = 0; j < 4; j++) foam(x + (r() - 0.5) * 12, y + (r() - 0.5) * 18, 0.8 + 2 * r() * r(), 0.2 + 0.4 * r()); });
  const still = 1 - clamp((a - 1.1) / 0.8) * 0.5;
  nose.forEach(([x, y]) => { for (let i = 0; i < 6; i++) foam(x + (r() - 0.5) * 34, y - 4 - r() * 20 + 3 * Math.sin(a * 14 + i), 3 + 5 * r(), 0.85 * still); });
  // Where the bank went: a raw notch.
  c.save(); const n = c.createRadialGradient(262, 694, 4, 262, 694, 40); n.addColorStop(0, "rgba(40,28,20,.0)"); n.addColorStop(0.7, "rgba(46,30,20,.55)"); n.addColorStop(1, "rgba(46,30,20,0)"); c.fillStyle = n; c.fillRect(216, 660, 60, 74); c.restore();
}
const swept = (a: number, y: number) => clamp((a - (y * 2 - 694) / 480 * 0.75) / 0.5);
const A: Shot = {
  mag: (t) => (t < 0.72 ? 5 : t < 3.02 ? 4 : 3), armour: (t) => (t < 4 ? 14 : 20),
  aim: (t) => [keys(t, [[0, 205], [0.5, 166], [1.5, 166], [2.4, 60], [2.9, 52], [5, 52]]), keys(t, [[0, 380], [0.5, 336], [1.5, 336], [2.4, 352], [2.9, 349], [5, 349]])],
  shots: [{ from: 0.72, at: HIT1, x: 166, y: 336 }, { from: 3.02, at: HIT2, x: 52, y: 349 }],
  down: (t) => t < 0.72 || (t > 1.7 && t < 3.02),
  tanks: (t) => [0, 1, 2].map((n) => {
    // Down to the brink on the bridge road, a halt, then over the open ground to the west road and through its bridge.
    const kind = [1, 2, 1][n]!, stop = [446, 372, 300][n]!, lag = n * 0.16, d = keys(t, [[0, stop - 74], [1.05 + lag * 0.5, stop]]), turn = ease(t, 1.45 + lag, 2.35 + lag);
    if (turn <= 0) return { i: n, kind, road: 0, d };
    const goal = [812, 706, 592][n]!, p = rects({ kind, road: 0, d }), e = 292 - n * 40;
    if (turn < 1) { const q = rects({ kind, road: 2, d: e }); return { i: n, kind, road: 0, d, dx: (q.cx - p.cx) * turn, dy: (q.ground - p.ground) * turn, side: 120, dir: -1 as const }; }
    const w = lin(t, [[2.35 + lag, e], [HIT2 + 0.12, goal]]), r = rects({ kind, road: 2, d: w }), a = t - HIT2, s = a > 0 ? swept(a, r.ground) : 0;
    return { i: n, kind, road: 2, d: w, hp: s > 0.7 ? 1 : undefined,  tilt: s * [0.07, -0.06, 0.08][n]!, dx: s * [-6, 9, -5][n]!, dy: s * ([15, 10, 8][n]! + 1.5 * Math.sin(t * 5 + n)), sink: s };
  }),
  ground(c, t, img) { bridgeDown(c, img, t - HIT1, t); flood(c, img, t - HIT2); },
  over(c, t) {
    const a = t - HIT1, b = t - HIT2;
    if (a >= 0) { F.boom(c, 166, 356, 150, a / 0.85); F.sparks(c, 166, 340, a / 0.5, 96, 20, 3); F.debris(c, 166, 340, a / 0.95, { names: ["bit3", "bit6", "bit4", "bit7"], n: 12, size: 19, out: 92, up: 96, seed: 4 }); F.smoke(c, 168, 344, a * 60, { r: 20, rise: 74, every: 7, life: 60, alpha: 0.42, dark: false, until: 40 }); }
    if (b >= 0) { F.boom(c, 50, 360, 132, b / 0.75); F.debris(c, 50, 346, b / 0.9, { names: ["bit6", "dust0", "bit4", "bit7"], n: 11, size: 18, out: 84, up: 92, seed: 9 }); splash(c, 58, 350, b, 62); splash(c, 88, 356, b - 0.12, 44); }
    // The water comes up over their tracks.
    for (const q of live) if (q.sink) { const r = rects(q), x = r.cx + (q.dx ?? 0), y = r.ground + (q.dy ?? 0), w = r.hull[2] - r.hull[0]; swamp(c, x, y, w, q.sink, t + q.i); if (b < 1.6) splash(c, x - w * 0.2, y - 6, b - (r.ground * 2 - 694) / 480 * 0.75 - 0.05, w * 0.62); }
  },
};
/** Water thrown up by a blow, in the river's own colour. */
function splash(c: C2, x: number, y: number, a: number, s: number) {
  if (a < 0 || a > 0.75) return;
  const u = a / 0.75, r = rand(Math.round(x));
  c.save(); c.lineCap = "round";
  for (let i = 0; i < 26; i++) { const k = (r() - 0.5) * 2, up = s * (0.6 + 0.9 * r()) * (1 - Math.abs(k) * 0.4), X = x + k * s * 0.9 * u ** 0.7, Y = y - up * 4 * u * (1 - u) * 0.95, z = (1.6 + 4.4 * r()) * (1 - u * 0.6); c.beginPath(); c.ellipse(X, Y, z * 0.75, z * 1.5, k * u, 0, 7); c.fillStyle = `rgba(${r() > 0.5 ? "214,211,196" : "150,144,128"},${0.85 * (1 - u)})`; c.fill(); }
  c.restore();
}
function swamp(c: C2, x: number, y: number, w: number, s: number, t: number) {
  const h = w * 0.15 * s; if (h < 1) return;
  c.save(); c.beginPath(); c.moveTo(x - w * 0.6, y + 3);
  for (let i = 0; i <= 12; i++) { const u = i / 12; c.lineTo(x + (u - 0.5) * w * 1.14, y - h * (0.86 + 0.14 * Math.sin(u * 9 + t * 6)) * Math.min(1, Math.sin(Math.PI * clamp(u, 0.03, 0.97)) * 1.7)); }
  c.lineTo(x + w * 0.6, y + 3); c.quadraticCurveTo(x, y + h * 0.55 + 4, x - w * 0.6, y + 3); c.closePath();
  const g = c.createLinearGradient(0, y - h, 0, y + 5); g.addColorStop(0, "#8D8878"); g.addColorStop(0.5, "#7F7868"); g.addColorStop(1, "rgba(130,120,102,.0)"); c.fillStyle = g; c.fill();
  const r = rand(Math.round(x * 3)); for (let i = 0; i < 20; i++) { const u = i / 19, X = x + (u - 0.5) * w * 1.12, Y = y - h * (0.86 + 0.14 * Math.sin(u * 9 + t * 6)) * Math.min(1, Math.sin(Math.PI * clamp(u, 0.03, 0.97)) * 1.7); c.beginPath(); c.ellipse(X, Y + r() * 3, 1.4 + 2.4 * r(), 0.6 + 0.8 * r(), 0, 0, 7); c.fillStyle = `rgba(226,221,204,${(0.25 + 0.5 * r()) * s})`; c.fill(); }
  c.restore();
}

/* B: burst it yourself. */
const FIREB = 0.85, BURST = 1.85, OVER: [number, number] = [192, 292];
const rowB = (t: number): Tank[] => { const d = lin(t, [[0, 640], [3.6, 726]]); return [{ i: 0, kind: 1, road: 0, d: d + 26, off: -112 }, { i: 1, kind: 2, road: 0, d: d - 22, off: -6 }, { i: 2, kind: 1, road: 0, d: d + 34, off: 80 }]; };
const flyB = (u: number): [number, number, number] => [lin(u, [[0, 199], [1, OVER[0]]]), mix(488, OVER[1], u) - 172 * Math.sin(Math.PI * u ** 0.92), mix(1.7, 0.72, Math.sin(Math.PI * 0.5 * u))];
const lands = [2.02, 2.1, 2.05];
const B: Shot = {
  mag: (t) => (t < FIREB ? 5 : 4), armour: (t) => (t < 2.1 ? 14 : 26), down: (t) => t < FIREB, second: (t) => t > BURST - 0.04 && t < BURST + 0.2,
  aim: (t) => [keys(t, [[0, 262], [0.6, 192]]), keys(t, [[0, 330], [0.6, 356]])],
  shots: [{ from: FIREB, at: FIREB + 0.02, x: 192, y: 356 }],
  tanks: (t) => rowB(Math.min(t, BURST + 0.2)).filter((q) => t < lands[q.i]! + (q.kind === 2 ? 9 : 0.02)).map((q) => ({ ...q, flash: t > BURST && t < lands[q.i]! ? 4 : 0, ...(q.kind === 2 && t >= lands[1]! ? { hp: 2, gun: 0, flash: Math.max(0, Math.round(8 - (t - lands[1]!) * 40)) } : {}) })),
  wrecks: rowB(BURST + 0.2).filter((q) => q.kind !== 2).map((q) => ({ i: q.i, kind: q.kind, road: q.road, d: q.d, off: q.off, at: lands[q.i]! })),
  over(c, t) {
    const m = t - FIREB; if (m >= 0 && m < 0.16) { const f = F.fieldMuzzle(192, 356); F.paintFieldFlash(c, f, m / 0.16); } if (m >= 0 && m < 0.8) { const f = F.fieldMuzzle(192, 356); F.smoke(c, f.x, f.y, m * 60, { r: 11, rise: 44, every: 3, life: 34, alpha: 0.5, dark: false, until: 12 }); }
    const u = (t - FIREB) / (BURST - FIREB);
    if (u > 0 && u < 1) {
      // The shell on its way: lobbed high, smoking, coming down over them.
      c.save(); for (let i = 1; i < 26; i++) { const q = u - i * 0.017; if (q < 0.02) break; const [x, y, s] = flyB(q); c.beginPath(); c.arc(x + 1.6 * Math.sin(i * 1.7), y, s * (1.6 + i * 0.13), 0, 7); c.fillStyle = `rgba(206,198,182,${0.34 * (1 - i / 26)})`; c.fill(); } c.restore();
      const [x, y, s] = flyB(u), [x2, y2] = flyB(Math.min(1, u + 0.02)); F.glow(c, x, y, 20 * s, "255,170,70", 0.75);
      c.save(); c.translate(x, y); c.rotate(Math.atan2(y2 - y, x2 - x)); c.scale(s * 1.7, s * 1.7); c.beginPath(); c.moveTo(-7, -3); c.lineTo(3, -3); c.quadraticCurveTo(8, -2, 10, 0); c.quadraticCurveTo(8, 2, 3, 3); c.lineTo(-7, 3); c.closePath(); c.fillStyle = "#2A2A26"; c.fill(); c.fillStyle = "#8D8A78"; c.fillRect(-6, -2.2, 10, 1.4); c.fillStyle = "#C98A3C"; c.fillRect(-5.4, -3, 2, 6); c.beginPath(); c.arc(-8, 0, 2.4, 0, 7); c.fillStyle = "#FFF3D2"; c.fill(); c.restore();
    }
    const a = t - BURST;
    if (a >= 0) {
      const [x, y] = OVER;
      F.glow(c, x, y, 150, "255,206,120", clamp(1 - a / 0.3)); F.glow(c, x, y, 60, "255,252,236", clamp(1 - a / 0.2));
      // Splinters, straight down in a cone.
      const r = rand(12); c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
      for (let i = 0; i < 74; i++) { const an = Math.PI / 2 + (r() - 0.5) * 2.05, len = 118 + 46 * r() + 34 * Math.abs(Math.cos(an)), v = clamp((a - 0.02 * r()) / 0.2), h = len * v, tail = Math.max(0, h - 46 * (1 - clamp((a - 0.2) / 0.16)) - 12), al = clamp(1 - (a - 0.22) / 0.16); if (al <= 0 || v <= 0) continue; const X = Math.cos(an), Y = Math.sin(an); c.beginPath(); c.moveTo(x + X * tail, y + Y * tail); c.lineTo(x + X * h, y + Y * h); c.strokeStyle = `rgba(255,${200 + Math.floor(50 * r())},${120 + Math.floor(100 * r())},${0.9 * al})`; c.lineWidth = 1 + 1.5 * r(); c.stroke(); }
      c.restore();
      // The puff it leaves hanging.
      for (let i = 0; i < 9; i++) { const q = clamp(a / 1.5), an = i * 0.7, d = 16 + 24 * Math.sqrt(q); F.kitSpin(c, i % 2 ? "puff0" : "steam0", x + Math.cos(an) * d * 1.25, y + Math.sin(an) * d * 0.62 - 12 * q, 40 + 34 * q, i + a, 0.75 * (1 - q) * clamp(a * 9)); }
      F.sparks(c, x, y, a / 0.35, 70, 18, 2);
      // It rakes the ground too.
      const g = rand(5); for (let i = 0; i < 20; i++) { const X = 88 + 214 * g(), Y = 398 + 74 * g(), q = (a - 0.17 - 0.07 * g()) / 0.55; if (q > 0 && q < 1) V.dust(c, X, Y, q, 6 + 3 * g()); }
      const h = rects(rowB(BURST + 0.2)[1]!); F.boom(c, h.cx, h.turret[1] + 22, 74, (t - lands[1]!) / 0.7); F.sparks(c, h.cx, h.turret[1] + 6, (t - lands[1]!) / 0.5, 62, 20, 8);
    }
  },
};

/* C: shoot the shell. */
const HV: Tank = { i: 1, kind: 2, road: 0, d: 598 }, SHOOTS = 0.7, MEET = 1.62, ANS = 2.75, KILL = 3.05;
const hvAt = (t: number): Tank => ({ ...HV, d: 598 + 14 * Math.min(t, 3) });
const muz = () => { const r = rects(hvAt(SHOOTS)); return V.valleyMuzzle(r, 2) as { x: number; y: number }; };
const comeAt = (u: number): [number, number, number] => { const m = muz(), k = u ** 1.9; return [mix(m.x, 118, k), mix(m.y, 560, k) - 26 * Math.sin(Math.PI * u) , 1.6 + 25 * u ** 2.4]; };
const UM = 0.8, meet = () => comeAt(UM);
const C: Shot = {
  mag: (t) => (t < 1.45 ? 5 : t < ANS ? 4 : 3), armour: (t) => (t < KILL ? 14 : 20), down: (t) => (t > 0.15 && t < 1.45) || (t > 1.95 && t < ANS),
  aim: (t) => { const [x, y] = meet(), h = rects(hvAt(ANS)); return [keys(t, [[0, 262], [0.75, 250], [1.35, x], [1.9, x], [2.55, h.cx]]), keys(t, [[0, 400], [0.75, 396], [1.35, y], [1.9, y], [2.55, h.turret[1] + 14]])]; },
  shots: [{ from: 1.45, at: MEET, x: 0, y: 0 }, { from: ANS, at: KILL, x: 0, y: 0 }],
  tanks: (t) => (t < KILL ? [{ ...hvAt(t), hp: 2, charge: t < SHOOTS ? 0.35 + 0.65 * (t / SHOOTS) : t > 2.2 ? 0.1 + (t - 2.2) * 0.45 : 0 }, { i: 5, kind: 0, road: 2, d: 470 + 26 * t }] : [{ i: 5, kind: 0, road: 2, d: 470 + 26 * t }]),
  wrecks: [{ i: 1, kind: 2, road: 0, d: 598 + 42, at: KILL }],
  over(c, t) {
    const m = muz(), a = t - SHOOTS, [mx, my] = meet();
    if (a >= 0 && a < 0.22) { F.glow(c, m.x, m.y, 62, "255,190,90", 1 - a / 0.22); F.glow(c, m.x, m.y, 24, "255,250,230", 1 - a / 0.22); }
    if (a >= 0 && a < 0.9) F.smoke(c, m.x, m.y, a * 60, { r: 12, rise: 30, every: 4, life: 40, alpha: 0.5, dark: false, until: 12 });
    const u = (a / (MEET - SHOOTS)) * UM;
    if (a >= 0 && t < MEET) {
      // Theirs, coming in: the trail back to their gun, the fire of its passage, the steel nose of it.
      c.save(); c.lineCap = "round"; c.globalCompositeOperation = "lighter"; for (let i = 0; i < 16; i++) { const p = comeAt(Math.max(0, u - 0.24 * (1 - i / 16))), q = comeAt(Math.max(0, u - 0.24 * (1 - (i + 1) / 16))), k = i / 16; for (const [w, col, al] of [[1.5, "255,96,24", 0.3], [0.7, "255,190,90", 0.6]] as const) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.strokeStyle = `rgba(${col},${al * k})`; c.lineWidth = Math.max(0.8, q[2] * w * (0.25 + 0.75 * k)); c.stroke(); } } c.restore();
      const [x, y, r] = comeAt(u); F.glow(c, x, y, 14 + r * 2.7, "255,120,36", 0.85);
      c.save(); c.translate(x, y); const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r); g.addColorStop(0, "#E9E2CC"); g.addColorStop(0.22, "#8B8878"); g.addColorStop(0.62, "#3E3F3A"); g.addColorStop(0.88, "#1D1C1A"); g.addColorStop(1, "#FF8A3A"); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill();
      if (r > 5) { for (const [k, col, w] of [[0.72, "#B8752E", 0.12], [0.64, "#1A1916", 0.05], [0.3, "#6B6A5E", 0.06]] as const) { c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.strokeStyle = col; c.lineWidth = r * w; c.stroke(); } c.beginPath(); c.arc(-r * 0.05, -r * 0.06, r * 0.12, 0, 7); c.fillStyle = "#D8D2BE"; c.fill(); }
      c.restore();
    }
    const b = t - MEET;
    if (b >= 0) {
      const thin = clamp(1 - (b - 0.7) / 0.7);
      F.glow(c, mx, my, 230, "255,214,140", clamp(1 - b / 0.24)); F.glow(c, mx, my, 96, "255,253,240", clamp(1 - b / 0.18));
      if (b < 0.5) { c.save(); c.globalCompositeOperation = "lighter"; for (const [w, al] of [[12, 0.16], [3, 0.7]] as const) { c.beginPath(); c.ellipse(mx, my, 30 + 330 * b, 26 + 290 * b, 0, 0, 7); c.strokeStyle = `rgba(255,232,190,${al * (1 - b / 0.5)})`; c.lineWidth = w; c.stroke(); } c.restore(); }
      c.save(); c.globalAlpha = thin; F.boom(c, mx, my + 42, 178, b / 0.95); c.restore(); F.sparks(c, mx, my, b / 0.62, 176, 46, 5); F.debris(c, mx, my, b / 0.9, { names: ["bit1", "bit2", "bit0"], n: 12, size: 15, out: 132, up: 70, seed: 6 });
      F.smoke(c, mx, my, b * 60, { r: 26, rise: 80, every: 6, life: 62, alpha: 0.4, until: 26 });
    }
  },
};
// The two aimed shots go where the sight is.
C.shots = [{ from: 1.45, at: MEET, x: Math.round(meet()[0]), y: Math.round(meet()[1]) }, { from: ANS, at: KILL, x: Math.round(rects(hvAt(ANS)).cx), y: rects(hvAt(ANS)).turret[1] + 14 }];

const thumbs = (o: Shot) => (g: G, t: number) => {
  const at = (u: number): [number, number] => { const [x, y] = o.aim(Math.max(0, u)); return map.to(Math.min(330, x + 34), y + 92); }, p = at(t), was = at(t - 0.4), moved = Math.hypot(p[0] - was[0], p[1] - was[1]) > 6;
  g.thumb(p[0], p[1], { down: o.down(t) || !!o.second?.(t), from: moved && o.down(t) ? [0.4, 0.3, 0.2, 0.1].map((d) => at(t - d)) : undefined });
};
const scene = (id: string, secs: number, stills: number[], o: Shot): Scene => ({ id, secs, stills, tick: (t) => tk(t), settle: 14, edit: edit(o), hooks: hooks(o), three: ground(o), art: thumbs(o) });
void px;
export default [scene("a", 5, [0.4, 1.12, 1.85, 2.95, 3.56, 4.6], A), scene("b", 3.6, [0.5, 1.2, 1.7, 1.97, 2.24, 3.1], B), scene("c", 4.1, [0.55, 1.08, 1.5, 1.74, 2.5, 3.3], C)] satisfies Scene[];

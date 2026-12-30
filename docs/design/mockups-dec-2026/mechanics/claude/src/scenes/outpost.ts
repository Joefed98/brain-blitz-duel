import { type Env, type P, type Scene, along, boom, bolt, clamp, curve, disc, lerp, light, line, outBack, outCubic, path, pulse, ring, rnd, rrect, seg, smooth, sparks, text, thumb, within } from "../kit";
import { opDealOf, opMap, opMapKeyAt, opPathAt } from "../../../../../../../src/lib/arcade/outpost";
import { valleyTapCentres } from "../../../../../../../src/lib/arcade/outpostValley.renderer";

/** Clears the field, sets the guns, and hands back helpers in screen units. */
function field(e: Env, guns: Record<number, [kind: number, branch: number]>) {
  const s = e.s, deal = opDealOf(s), map = opMap(opMapKeyAt(s));
  s.tick = 2400 + Math.round(e.t * 60); s.ended = 0; s.hearts = 4; s.fx = []; s.arcs = []; s.shells = [];
  s.st.fill(0);
  for (let i = 0; i < s.tw.length; i++) { const g = guns[i]; s.tw[i] = g ? g[0] : -1; s.br[i] = g ? g[1] : -1; s.cd[i] = 0; s.built[i] = 0; s.upAt[i] = 0; s.shot[i] = -999; s.tgt[i] = -1; }
  const bare = { ...s, tw: s.tw.map(() => -1) }, pad = valleyTapCentres(bare, e.size), p0 = map.pads[0]!, p6 = map.pads[4]!;
  const kx = (pad[4]![0] - pad[0]![0]) / (p6[0] - p0[0]), ky = (pad[4]![1] - pad[0]![1]) / (p6[1] - p0[1]);
  const at = (road: number, d: number): P => { const q = opPathAt(map.paths[road]!, Math.max(0, Math.round(d))); return [pad[0]![0] + (q[0] - p0[0]) * kx, pad[0]![1] + (q[1] - p0[1]) * ky]; };
  const used = new Set<number>();
  /** Puts one raider on a road (types: 0 foot, 1 bike, 2 tank, 4 carrier). */
  const raider = (ty: number, road: number, d: number, hp = 1): number => {
    let i = deal.orbs.findIndex((o, j) => o.ty === ty && o.path === road && !used.has(j));
    if (i < 0) i = deal.orbs.findIndex((o, j) => o.ty === ty && !used.has(j));
    if (i < 0 || d < 0) return -1;
    used.add(i); s.st[i] = 1; s.d[i] = Math.round(d) << 4; s.hp[i] = Math.max(1, Math.round(deal.orbs[i]!.hp * hp)); s.sh[i] = deal.orbs[i]!.shield; s.frz[i] = 0; return i;
  };
  const fire = (gun: number, i: number, every = 30) => { if (i >= 0) { s.tgt[gun] = i; s.shot[gun] = s.tick - (s.tick % every); } };
  return { s, pad, at, raider, fire };
}
// -------------------------------------------------------------------- A: raise the bridge
/** The left bridge's corners in the picture: far left, far right, near right, near left. */
const BR: P[] = [[113, 192], [167, 222], [132, 287], [77, 256]];
function bridge(e: Env, up: number, tip = 0) {
  if (up <= 0.001) return;
  const k = devicePixelRatio, m = e.mem;
  const src = e.g.canvas, sx = src.width / e.size.width;
  if (!m.plate) {
    // The planks as the game drew them, cut out once, and a piece of the open river to lay in their place.
    m.plate = document.createElement("canvas"); m.plate.width = 130 * sx; m.plate.height = 130 * sx;
    const c = m.plate.getContext("2d")!; c.setTransform(sx, 0, 0, sx, -60 * sx, -175 * sx); path(c, BR, true); c.clip(); c.drawImage(m.clean, 0, 0, e.size.width, e.size.height);
  }
  const g = e.w;
  within(g, () => {
    const o = [[109, 190], [171, 222], [134, 291], [72, 258]] as P[];
    path(g, o, true); g.clip();
    g.fillStyle = "#D6A566"; g.fillRect(60, 180, 130, 120);
    // Banks and water: the river's own strip from between the bridges, laid across the gap.
    g.save(); g.translate(122, 243); g.rotate(-0.06); g.drawImage(m.clean, 172 * sx, 205 * sx, 48 * sx, 70 * sx, -58, -37, 116, 74); g.restore();
  });
  // Hinged on the near bank: the far end rises towards the camera and shortens.
  const a = up * 1.18 + tip, side: P = [BR[0]![0] - BR[3]![0], BR[0]![1] - BR[3]![1]], c = Math.cos(a), z = Math.sin(a) * 62;
  const far = (p: P): P => [p[0] + side[0] * c, p[1] + side[1] * c - z];
  const fl = far(BR[3]!), fr = far(BR[2]!);
  within(g, () => { g.globalAlpha = 0.34 * up; path(g, [BR[3]!, BR[2]!, [BR[2]![0] + side[0] * c + 22 * up, BR[2]![1] + side[1] * c + 8], [BR[3]![0] + side[0] * c + 22 * up, BR[3]![1] + side[1] * c + 8]], true); g.fillStyle = "#04121C"; g.fill(); });
  within(g, () => {
    // An affine map from the flat planks to the lifted ones.
    const [A, B, D] = [BR[3]!, BR[2]!, BR[0]!], ux: P = [B[0] - A[0], B[1] - A[1]], vx: P = [D[0] - A[0], D[1] - A[1]], U: P = ux, V: P = [fl[0] - A[0], fl[1] - A[1]], det = ux[0] * vx[1] - ux[1] * vx[0];
    const ia = vx[1] / det, ib = -ux[1] / det, ic = -vx[0] / det, id = ux[0] / det;
    const M = [U[0] * ia + V[0] * ib, U[1] * ia + V[1] * ib, U[0] * ic + V[0] * id, U[1] * ic + V[1] * id] as const;
    g.transform(M[0], M[1], M[2], M[3], A[0] - M[0] * A[0] - M[2] * A[1], A[1] - M[1] * A[0] - M[3] * A[1]);
    g.drawImage(m.plate, 60, 175, 130, 130);
    path(g, BR, true); g.fillStyle = `rgba(255,236,190,${0.16 * up})`; g.fill();
  });
  line(g, [fl, fr], "#4A2A14", 5); line(g, [[fl[0], fl[1] - 1.5], [fr[0], fr[1] - 1.5]], "#C98A4E", 1.6);
  for (const [p, q] of [[BR[3]!, fl], [BR[2]!, fr]] as const) { const post: P = [p[0] + (p === BR[3] ? -7 : 7), p[1] - 30]; line(g, [[post[0], p[1] + 4], post], "#5B3519", 6); line(g, [[post[0] - 1, p[1] + 2], [post[0] - 1, post[1]]], "#A66B38", 2); line(g, [post, q], "#2A2420", 2.2); line(g, [post, q], "#B9B2A2", 1); }
  void k;
}
const clean = (e: Env) => { if (e.mem.clean) return; const s = { ...e.s, st: e.s.st.map(() => 0) }; e.base(s); const c = document.createElement("canvas"); c.width = e.g.canvas.width; c.height = e.g.canvas.height; c.getContext("2d")!.drawImage(e.g.canvas, 0, 0); e.mem.clean = c; };
/** The game draws at canvas size: planks and river are cut from its first clean picture. */
const splash = (e: Env, x: number, y: number, age: number) => { if (age < 0 || age > 1.2) return; const g = e.w; for (const d of [0, 0.12, 0.26]) ring(g, x, y, age - d, { r: 44, life: 0.8, colour: "#D8FFFA", w: 4 }); sparks(g, x, y, age, { n: 34, speed: 130, life: 0.9, size: 4, colours: ["#E8FFFC", "#7FE8E2", "#35B9C2"], dir: -1.57, spread: 2.2, g: 320 }); };

const A = {
  from: 14, secs: 6.4, at: [0.7, 1.5, 2.55, 3.05, 4.55, 5.5], score: (t: number) => (t < 2.95 ? 64 : t < 5 ? 92 : 104),
  draw: (e: Env) => {
    const f = field(e, { 0: [2, 0], 1: [0, 0], 5: [1, 0], 6: [0, 1] }), { s } = f, t = e.t;
    clean(e);
    const up = smooth(seg(t, 0.85, 1.25)) * (1 - smooth(seg(t, 3.45, 3.8))) + smooth(seg(t, 4.35, 4.6)) * (1 - smooth(seg(t, 5.7, 6.1)));
    const hit = 2.9, dead = t >= hit;
    // The pack marches up to the gap and stands there, head to tail.
    const stop = 2820, march = 900 + t * 1500;
    const kinds = [0, 0, 2, 0, 2, 0, 0];
    let first = -1;
    if (!dead) kinds.forEach((ty, j) => { const i = f.raider(ty, 0, Math.min(march - j * 330 + 500, stop - j * 215)); if (j === 0) first = i; });
    // A heavy one, later, let on to the planks and tipped off them.
    const tank = Math.min(3620, 900 + (t - 2.2) * 1230);
    if (t > 2.2 && t < 4.5) f.raider(2, 0, tank);
    // The other road keeps coming, and the guns there keep working.
    const right = [1, 0, 0, 0, 0].map((ty, j) => f.raider(ty, 1, 4700 + t * 620 - j * 520, 0.7));
    f.fire(1, right[2]!); f.fire(6, right[0]!, 34);
    if (first >= 0 && t > 1.2) f.fire(5, right[1]!);
    s.coins = t < 2.95 ? 40 : 105; s.wv = 4;
    if (t > 2.35 && t < hit) { s.cd[0] = 1000; } else if (dead) s.cd[0] = 1040 - Math.round((t - hit) * 60);
    e.base(s);
    bridge(e, up);
    const g = e.w, [px, py] = f.at(0, 2300);
    if (t > 2.4 && t < hit) for (let j = 0; j < 3; j++) { const u = seg(t, 2.35 + j * 0.05, hit + j * 0.02), x = lerp(f.pad[0]![0], px + (j - 1) * 14, u), y = lerp(f.pad[0]![1] - 16, py + (j - 1) * 12, u) - Math.sin(Math.PI * u) * 72; disc(g, lerp(f.pad[0]![0], px, u), lerp(f.pad[0]![1], py, u), 5, "#000", { a: 0.3 }); light(g, x, y, 18, "255,180,80", 0.7); disc(g, x, y, 6, "#2B2320"); disc(g, x - 1.5, y - 2, 2, "#FFD28A"); }
    if (dead) { boom(g, px - 6, py - 14, t - hit, 52, 3); boom(g, px + 6, py + 22, t - hit - 0.07, 46, 8); boom(g, ...f.at(0, 1500), t - hit - 0.14, 44, 14); }
    if (t >= 4.5) { const k = seg(t, 4.5, 4.85); if (k < 1) { within(g, () => { const [x, y] = f.at(0, 3620); g.translate(lerp(x, 150, k), lerp(y, 246, k) - Math.sin(k * Math.PI) * 26); g.rotate(k * 2.2); g.globalAlpha = 1 - 0.4 * k; g.drawImage(tankArt(e), -26, -20, 52, 40); }); } splash(e, 150, 246, t - 4.82); splash(e, 136, 250, t - 4.95); }
    const taps = [[0.8, 122, 240], [2.35, 195, 141], [3.4, 122, 240], [4.35, 122, 240]] as const;
    for (const [a, x, y] of taps) { const d = t - a; if (d > -0.25 && d < 0.3) thumb(e.o, x, y + 52, d < -0.08 ? 0 : 1, { a: 1 - Math.abs(d) * 2 }); }
  },
};
let tankCanvas: HTMLImageElement | null = null;
const tankArt = (_e: Env) => (tankCanvas ??= Object.assign(new Image(), { src: "/outpost/army/car.webp" }));

// -------------------------------------------------------------------- B: string the beam
const Bb = {
  from: 14, secs: 6, at: [0.75, 1.6, 2.75, 3.7, 4.55, 5.4], score: (t: number) => (t < 1.5 ? 58 : t < 3.6 ? 61 : t < 4.6 ? 77 : 98),
  draw: (e: Env) => {
    const f = field(e, { 0: [0, 1], 1: [0, 0], 4: [2, 0], 5: [1, 1], 6: [0, 0] }), { s } = f, t = e.t;
    s.coins = 30; s.wv = 5; s.cd[1] = 500;
    const [A1, F5, A6] = [f.pad[1]!, f.pad[5]!, f.pad[6]!].map((p) => [p[0], p[1] - 10] as P) as [P, P, P];
    // The column rolls down the stem, where the second line lies along the road.
    const lead = 7500 + t * 760, n = 9, list: number[] = [], kinds = [2, 0, 0, 2, 0, 0, 2, 0, 0], alive = (j: number) => t < 4.35 + j * 0.09;
    const slow = (d: number) => (t > 2.6 && d > 8900 ? 8900 + (d - 8900) * 0.42 : d);
    kinds.forEach((ty, j) => { const d = slow(lead - j * 360); if (alive(j)) { const i = f.raider(ty, j % 2, d, clamp(1 - (t - 2.7) * 0.4, 0.15, 1)); list.push(i); if (i >= 0 && t > 2.7 && d > 8700) s.frz[i] = s.tick + 30; } });
    f.fire(0, list[7] ?? -1);
    e.base(s);
    const g = e.w;
    const free: P = t < 0.55 ? A1 : t < 1.15 ? [lerp(A1[0], F5[0], smooth(seg(t, 0.55, 1.1))), lerp(A1[1], F5[1], smooth(seg(t, 0.55, 1.1)))] : t < 1.95 ? F5 : t < 2.6 ? [lerp(F5[0], A6[0], smooth(seg(t, 1.95, 2.5))), lerp(F5[1], A6[1], smooth(seg(t, 1.95, 2.5))) + Math.sin(seg(t, 1.95, 2.5) * Math.PI) * 40] : A6;
    const tied = (t > 1.15 && t < 1.95) || t > 2.6, hot = clamp((t - 2.6) * 1.2);
    if (t > 0.5) {
      if (tied) { line(g, [A1, free], "#1FB6E8", 15, { a: 0.28, glow: 16 }); bolt(g, A1, free, t, { w: 3 + hot * 1.4, amp: 6, colour: hot > 0.4 ? "#7BF3FF" : "#46C8FF" }); bolt(g, A1, free, t + 0.4, { w: 1.6, amp: 12, colour: "#FFC83D", core: "#FFF1C0", seed: 9 }); for (const p of [A1, free]) { light(g, p[0], p[1], 40, "120,235,255", 0.75); disc(g, p[0], p[1], 6, "#F6FFFF", { glow: 10 }); } }
      else { line(g, [A1, free], "#BFF4FF", 2.4, { dash: [7, 7], off: -t * 60, a: 0.95 }); disc(g, free[0], free[1], 12, "#fff", { ring: "#BFF4FF", w: 2 }); }
    }
    if (tied) kinds.forEach((_, j) => { const d = slow(lead - j * 360); if (alive(j) && (t > 2.6 ? d > 8750 && d < 10300 : Math.abs(d - 8250) < 200)) { const [x, y] = f.at(0, d); light(g, x, y, 30, "140,240,255", 0.65); sparks(g, x, y, (t * 1.7 + j * 0.13) % 0.5, { n: 7, speed: 80, life: 0.45, size: 2.4, colours: ["#fff", "#8FF3FF", "#FFD86A"], seed: j }); } });
    kinds.forEach((_, j) => { const [x, y] = f.at(0, slow(7500 + (4.35 + j * 0.09) * 760 - j * 360)); boom(g, x, y, t - (4.35 + j * 0.09), 32, j * 5 + 2); });
    if (t < 1.3) thumb(e.o, free[0], free[1] + 52, 1, { trail: t > 0.55 ? [[A1[0], A1[1] + 52], [free[0], free[1] + 52]] : [] });
    else if (t > 1.7 && t < 2.8) thumb(e.o, free[0], free[1] + 52, t < 2.62 ? 1 : 0.2);
    void curve; void along; void n; void rnd; void pulse; void outBack;
  },
};

// -------------------------------------------------------------------- C: the paymaster
const pill = (e: Env, x: number, y: number, n: number, k = 1, hot = 0) => { const g = e.w; within(g, () => { g.translate(x, y); g.scale(k, k); const w = 52; if (hot) light(g, 0, 0, 46, "255,205,90", 0.5 * hot); rrect(g, -w / 2, -13, w, 26, 13); g.fillStyle = "rgba(18,24,20,0.92)"; g.fill(); g.lineWidth = 1.6; g.strokeStyle = "#F2C14B"; g.stroke(); disc(g, -14, 0, 7.5, "#FFC83D"); disc(g, -14, 0, 7.5, "#000", { ring: "#A86E10", w: 1.4 }); disc(g, -14, 0, 3.4, "#FFE79A"); text(g, String(n), 9, 0.5, 15, "#fff"); }); };
const Cx = {
  from: 14, secs: 6.8, at: [0.35, 1.25, 2.9, 4.45, 5.05, 6.4], score: (t: number) => (t < 4.75 ? 71 : 83),
  draw: (e: Env) => {
    const hold = (i: number) => (i === 1 ? e.t > 0.85 : e.t > 1.15) && e.t < 4.6;
    const f = field(e, { 0: [2, 0], 1: [0, 0], 5: [0, 1], 6: [0, 0], ...(e.t > 5.95 ? { 3: [2, 0] } : {}) } as never), { s } = f, t = e.t;
    if (t > 5.95) { s.built[3] = s.tick - Math.round((t - 5.95) * 60); }
    const d = t < 1.3 ? 4300 + t * 1700 : 6510 + (t - 1.3) * 2330, gone = 4.78, D = Math.min(d, 13900);
    const truck = t < gone ? f.raider(2, 0, D, t > 4.6 ? 0.4 : 1) : -1;
    const foot = [0, 1, 2, 3].map((j) => (t < 1.9 + j * 0.5 ? f.raider(0, 1, 4600 + t * 900 - j * 420, 0.5) : -1));
    const live = foot.findIndex((x) => x >= 0);
    f.fire(0, live >= 0 ? foot[live]! : -1, 60);
    if (t > 4.6 && t < gone) { f.fire(1, truck, 12); f.fire(5, truck, 12); f.fire(6, truck, 12); }
    const worth = Math.round(lerp(20, 90, seg(D, 4300, 13900)) / 5) * 5;
    s.wv = 4; s.coins = t < gone + 0.5 ? 25 : t < 5.95 ? Math.round(lerp(25, 115, seg(t, gone + 0.5, gone + 0.95)) / 5) * 5 : 25;
    e.base(s);
    const g = e.w, [x, y] = f.at(0, D);
    if (truck >= 0) { within(g, () => { g.globalCompositeOperation = "lighter"; light(g, x, y - 6, 42, "255,196,70", 0.55); }); for (let j = 0; j < 5; j++) { const a = j * 1.3; disc(g, x + Math.cos(a) * 8, y - 13 + Math.sin(a) * 4 - (j % 2) * 3, 5, "#FFC83D"); disc(g, x + Math.cos(a) * 8, y - 13 + Math.sin(a) * 4 - (j % 2) * 3, 5, "#000", { ring: "#9A6410", w: 1 }); disc(g, x + Math.cos(a) * 8 - 1, y - 14.5 + Math.sin(a) * 4 - (j % 2) * 3, 2, "#FFF0B4"); } pill(e, x, y - 42, worth, 1 + 0.12 * seg(D, 11000, 13900), seg(D, 11000, 13900)); }
    for (const i of [1, 5]) if (hold(i)) { const [px, py] = f.pad[i]!; within(g, () => { g.globalCompositeOperation = "multiply"; g.beginPath(); g.ellipse(px, py - 4, 31, 29, 0, 0, 7); g.fillStyle = "rgba(96,104,128,0.8)"; g.fill(); }); disc(g, px, py - 2, 32, "#000", { ring: "#E9EEF8", w: 2.4, a: 0.85 }); for (const o of [-5, 5]) { rrect(g, px + o - 3, py - 15, 6, 22, 2); g.fillStyle = "#F7FAFF"; g.fill(); } }
    if (t > gone) {
      const [bx, by] = f.at(0, 13900); boom(g, bx, by, t - gone, 40, 6);
      for (let j = 0; j < 22; j++) { const a = -1.57 + (rnd(j * 3 + 1) - 0.5) * 2.8, v = 40 + 90 * rnd(j + 40), u = seg(t, gone + 0.35 + j * 0.018, gone + 0.8 + j * 0.018), k = seg(t, gone, gone + 0.35), sx = bx + Math.cos(a) * v * outCubic(k), sy = by + Math.sin(a) * v * outCubic(k), cx = lerp(sx, 28, smooth(u)), cy = lerp(sy, 746, smooth(u)) - Math.sin(u * Math.PI) * 60; if (u < 1) { light(g, cx, cy, 12, "255,200,80", 0.5); disc(g, cx, cy, 5.4, "#FFC83D"); disc(g, cx - 1, cy - 1.4, 2.2, "#FFF3C0"); } }
    }
    for (const [a, px, py] of [[0.85, 195, 320], [1.15, 261, 492], [4.6, 195, 320], [5.75, 272, 345]] as const) { const q = t - a; if (q > -0.2 && q < 0.25) thumb(e.o, px, py + 52, q < -0.08 ? 0 : 1, { a: 1 - Math.abs(q) * 2 }); }
  },
};
export default { a: A, b: Bb, c: Cx } satisfies Scene;

import { type Env, type P, type Scene, clamp, lerp, light, outBack, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { drawSignedTile } from "../../../../../../../src/lib/arcade/cards/mahjongSigned.renderer";
import { signedButton, signedSlot } from "../../../../../../../src/lib/arcade/cards/signedDeck.renderer";
import { baize } from "../cards";
const TW = 69.6, TH = 80, HX = 37.2, HY = 45.5; interface T { f: number; x: number; y: number; z: number } type B = Record<string, T>;
const DOT = -1, BAM = 8, CH = 17, E_ = 27, SO = 28, WE = 29, NO = 30, RE = 31, GR = 32, WH = 33;
const pos = (q: { x: number; y: number; z: number }): P => [8 + q.x * HX - q.z * 1.5, 44 + q.y * HY - q.z * 5.5];
/** What each tile does over time: taken with others, slid along, or carried down to the hand. */
interface Go { ids: string[]; taps: number[]; at: number; kind: "pair" | "run" | "hand"; meet?: P; rack?: P[] }
interface Slide { ids: string[]; at: number; dx: number }
const GONE = 0.62;
function table(e: Env, b: B, go: Go[], slides: Slide[] = [], held?: { id: string; at: number; to: P; until: number }) {
  const t = e.t, g = e.g; baize(e); const place = (id: string) => { const q = { ...b[id]! }; for (const s of slides) if (s.ids.includes(id)) q.x += s.dx * outCubic(seg(t, s.at, s.at + 0.32)); return q; };
  const out = (id: string) => go.find((m) => m.ids.includes(id)), here = Object.keys(b).filter((id) => { const m = out(id); return !(m && t >= m.at) && !(held && held.id === id && t >= held.at); }), P_ = Object.fromEntries(here.map((id) => [id, place(id)]));
  const open = (id: string) => { const q = P_[id]!; let l = false, r = false; for (const o of here) if (o !== id) { const p = P_[o]!; if (p.z === q.z + 1 && Math.abs(p.x - q.x) < 1.4 && Math.abs(p.y - q.y) < 1.4) return false; if (p.z === q.z && Math.abs(p.y - q.y) < 1.4) { if (Math.abs(p.x - (q.x - 2)) < 0.5) l = true; if (Math.abs(p.x - (q.x + 2)) < 0.5) r = true; } } return !(l && r); };
  const m = e.mem as any; m.sh ??= {}; for (const id of [...here].sort((a, c) => P_[a]!.z - P_[c]!.z || P_[a]!.y - P_[c]!.y || P_[a]!.x - P_[c]!.x)) { const q = P_[id]!, [x, y] = pos(q), want = open(id) ? 0 : 1; m.sh[id] = m.sh[id] === undefined ? want : m.sh[id] + (want - m.sh[id]) * 0.22; const mv = out(id), k = mv ? mv.taps[Math.min(mv.taps.length - 1, mv.ids.indexOf(id))]! : 99, lit = smooth(seg(t, k, k + 0.08)); drawSignedTile(g, b[id]!.f, x, y - 3 * lit, TW, TH, { shade: Math.abs(m.sh[id] - want) < 0.03 ? want : m.sh[id], lit: q.x < 5, caps: [], high: q.z >= 1, gold: lit, glow: 0.8 * lit } as any); }
  for (const s of [["Undo", 43], ["Reset", 235]] as const) signedButton(g, { x: s[1], y: 716, w: 112, h: 44 }, s[0], { live: true, held: false, size: 16 });
  if (held && t >= held.at && t < held.until) { const a = pos(place(held.id)), k = smooth(seg(t, held.at, held.at + 0.3)); drawSignedTile(g, b[held.id]!.f, lerp(a[0], held.to[0], k), lerp(a[1], held.to[1], k) - 20 * Math.sin(k * 3.14), TW, TH, { shade: 0, lit: false, high: true, gold: 1, glow: 0.35 } as any); }
  for (const mv of go) { const k = t - mv.at; if (k < 0 || k > 1.3) continue; const n = mv.ids.length, c = mv.meet ?? [195, 330]; mv.ids.forEach((id, i) => { const a = held?.id === id ? held.to : pos(place(id)), z: P = [c[0] + (i - n / 2) * (TW + 3), c[1] - TH / 2], q = outBack(seg(k, 0, 0.26)); let x = lerp(a[0], z[0], q), y = lerp(a[1], z[1], q), w = TW, h = TH, al = 1; if (mv.rack) { const r = smooth(seg(k, 0.5 + i * 0.05, 0.85 + i * 0.05)), p = mv.rack[i]!; if (r >= 1) return; x = lerp(x, p[0], r); y = lerp(y, p[1], r) - 40 * Math.sin(r * 3.14); w = lerp(TW, 44, r); h = lerp(TH, 50.6, r); } else { const f = seg(k, 0.36, GONE + 0.08); al = 1 - f; y -= f * f * 200; x += f * 40; if (al <= 0) return; } g.save(); g.globalAlpha = al; drawSignedTile(g, b[id]!.f, x, y, w, h, { shade: 0, lit: false, high: true, gold: 1, glow: 0.9 } as any); g.restore(); }); if (k > 0.22 && k < 0.8) { light(e.w, c[0], c[1], 60 + n * 36, "255,207,104", 0.5 * (1 - seg(k, 0.3, 0.8))); sparks(e.w, c[0], c[1], k - 0.22, { n: 14 + n * 6, speed: 230, life: 0.5, size: 3, colours: ["#fff", "#FFD98A", "#FFC24A"], seed: Math.round(mv.at * 10) } as any); } }
  for (const mv of go) mv.taps.forEach((tp, i) => { const id = mv.ids[i]!; if (!b[id] || (held?.id === id)) return; const [x, y] = pos(place(id)); if (t > tp - 0.1 && t < tp + 0.14) thumb(e.o, x + TW / 2, y + TH / 2 + 60, 1, { a: 1 - seg(t, tp + 0.05, tp + 0.14) }); });
}
const board = (rows: [number, number, string][]): B => { const out: B = {}; const F: Record<string, number> = { E: E_, S: SO, W: WE, N: NO, R: RE, G: GR, H: WH }; for (const [z, y, list] of rows) list.split(" ").forEach((w, i) => { if (w === ".") return; const [face, tag] = w.split("/"), f = F[face!] ?? (face![0] === "d" ? DOT : face![0] === "b" ? BAM : CH) + Number(face!.slice(1)); out[tag ?? `${z}${y}${i}`] = { f, x: i * 2 + (z && list.startsWith("~") ? 1 : 0), y, z }; }); return out; };

// ------------------------------------------------------------------------- A: take a run, owe a run
const BA = board([[0, 0, "b2 N c7 b5 c2"], [0, 2, "d4/a1 d5/a5 E/w3 b9 d6/a3"], [0, 4, "d5/a2 b3 W R c9"], [0, 6, "d6/a6 G b8 E d4/a4"], [0, 8, "b7 c1 S H c6"], [1, 1, ". . b4/p1 . ."], [1, 5, ". . b4/p2 . ."], [1, 7, ". . . . N/n1"]]); BA.n2 = { f: NO, x: 0, y: 7, z: 1 }; const RK: P[] = [[120, 622], [173, 622], [226, 622]];
const A = {
  from: 3, msLeft: 49000, secs: 5, at: [0.5, 1.15, 2.0, 2.75, 3.55, 4.0], score: (t: number) => (t < 1.2 ? 54 : t < 2.6 ? 63 : t < 3.75 ? 69 : 78),
  draw: (e: Env) => {
    const t = e.t; e.g.save(); table(e, BA, [{ ids: ["a1", "a2", "a3"], taps: [0.3, 0.55, 0.8], at: 0.95, kind: "run", rack: RK }, { ids: ["n1", "n2"], taps: [2.1, 2.4], at: 2.5, kind: "pair" }, { ids: ["a4", "a5", "a6"], taps: [2.95, 3.15, 3.35], at: 3.45, kind: "run", meet: [195, 330] }]); e.g.restore();
    for (let i = 0; i < 3; i++) { const [x, y] = RK[i]!, on = t > 1.8, al = on ? 1 - seg(t, 3.55 + i * 0.05, 3.85 + i * 0.05) : 0.0; within(e.g, () => { e.g.globalAlpha = 0.55; signedSlot(e.g, x, y, 44, 50.6); }); if (al > 0) { e.g.save(); e.g.globalAlpha = al; const up = 60 * seg(t, 3.55 + i * 0.05, 3.85 + i * 0.05) ** 2, p = t < 3.4 ? 0.35 + 0.3 * Math.sin(t * 5) : 1; drawSignedTile(e.g, 3 + i, x, y - up, 44, 50.6, { shade: 0.0, lit: false, gold: p, glow: 0.4 * p } as any); e.g.restore(); } }
    if (t > 3.6 && t < 4.4) { ring(e.w, 195, 648, t - 3.6, { r: 150, colour: "#FFE3A0", w: 4 }); sparks(e.w, 195, 640, t - 3.6, { n: 30, speed: 260, life: 0.7, size: 3, dir: -1.57, spread: 2.6, colours: ["#fff", "#FFD98A"], seed: 8 } as any); }
  },
};

// ------------------------------------------------------------------------- B: slide a row along
const BB = board([[0, 0, "b2 N c7 b5 c2"], [0, 2, "E d5 c1 b9 R/r2"], [0, 4, "R/r1 G/g1 d8 b1 c9"], [0, 6, "c3 d6 b8 d4 G/g2"], [0, 8, "b7 c1 S H c6"], [1, 4, "W/s1 b6/s2 H/s3 . ."], [1, 7, ". d2 . b3 ."], [1, 1, ". . c8 . ."]]);
const slideThumb = (e: Env, t0: number, x0: number, x1: number, y: number) => { const t = e.t; if (t > t0 - 0.25 && t < t0 + 0.5) { const k = outCubic(seg(t, t0, t0 + 0.32)); thumb(e.o, lerp(x0, x1, k), y, 1, { trail: k > 0 ? [[x0, y]] : [], a: 1 - seg(t, t0 + 0.38, t0 + 0.5) }); } };
const Bb = {
  from: 3, msLeft: 44000, secs: 4.6, at: [0.4, 0.86, 1.75, 2.2, 2.95, 3.75], score: (t: number) => (t < 2.15 ? 72 : t < 3.85 ? 78 : 84),
  draw: (e: Env) => {
    const t = e.t; table(e, BB, [{ ids: ["r1", "r2"], taps: [1.6, 1.9], at: 2.0, kind: "pair", meet: [195, 300] }, { ids: ["g1", "g2"], taps: [3.45, 3.65], at: 3.75, kind: "pair", meet: [195, 330] }], [{ ids: ["s1", "s2", "s3"], at: 0.75, dx: 2 }, { ids: ["s1", "s2", "s3"], at: 2.8, dx: 2 }]);
    const p = pos({ x: 0, y: 4, z: 1 }); slideThumb(e, 0.75, p[0] + 34, p[0] + 34 + 2 * HX, p[1] + 100); slideThumb(e, 2.8, p[0] + 34 + 2 * HX, p[0] + 34 + 4 * HX, p[1] + 100); for (const [a, id] of [[1.02, 0], [3.1, 1]] as const) if (t > a && t < a + 0.4) { const [x, y] = pos({ x: id * 2, y: 4, z: 0 }); light(e.w, x + 35, y + 40, 70, "255,232,170", 0.7 * (1 - seg(t, a, a + 0.4))); }
  },
};

// ------------------------------------------------------------------------- C: keep one in your hand
const BC = board([[0, 0, "b2 N c7 b5 c2"], [0, 2, "E d5 c1 b9 S"], [0, 4, "c4 d8 W/w1 . c9"], [0, 6, "W/w2 d6 d8 H/h2 ."], [0, 8, "b7 G S d3 c6"], [1, 4, ". . H/h1 . ."], [1, 6, "~c5/x1 . . . ."], [1, 1, ". . c8 . ."]]); BC.x1 = { f: 22, x: 0, y: 6, z: 1 }; BC.x2 = { f: 22, x: 6, y: 7, z: 1 }; delete BC["160"];
const HAND: P = [160, 612];
const Cc = {
  from: 3, msLeft: 40000, secs: 4.6, at: [0.45, 0.95, 1.75, 2.1, 3.1, 3.7], score: (t: number) => (t < 1.85 ? 90 : t < 2.75 ? 96 : t < 3.6 ? 102 : 108),
  draw: (e: Env) => {
    const t = e.t, until = 3.45; const mark = () => { }; mark(); table(e, BC, [{ ids: ["x1", "x2"], taps: [1.45, 1.6], at: 1.7, kind: "pair", meet: [195, 330] }, { ids: ["w1", "w2"], taps: [2.45, 2.6], at: 2.7, kind: "pair", meet: [195, 300] }, { ids: ["h2", "h1"], taps: [3.3], at: until, kind: "pair", meet: [195, 560] }], [], { id: "h1", at: 0.8, to: HAND, until });
    if (t < 0.85 || t > until) { e.g.save(); e.g.globalAlpha = 0.8; signedSlot(e.g, HAND[0], HAND[1], TW, TH); e.g.restore(); } const p = pos(BC.h1!); if (t > 0.3 && t < 0.8) { const k = smooth(seg(t, 0.45, 0.78)); void k; thumb(e.o, p[0] + 35, p[1] + 100, 1, { a: 1 - seg(t, 0.72, 0.8) }); } if (t >= 0.8 && t < 1.25) { const k = smooth(seg(t, 0.8, 1.1)); thumb(e.o, lerp(p[0], HAND[0], k) + 35, lerp(p[1], HAND[1], k) + 100, 1, { trail: [[p[0] + 35, p[1] + 100]], a: 1 - seg(t, 1.12, 1.25) }); }
  },
};
void clamp; export default { a: A, b: Bb, c: Cc } satisfies Scene;

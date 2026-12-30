import { type Env, type Idea, type Key, type P, type Scene, clamp, lerp, light, line, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { baize, count, deal, face, slot } from "../cards";
import { summitCardBox, summitTable } from "../../../../../../../src/lib/arcade/cards/tripeaksSigned.renderer";
const T = summitTable(792), W = T.w, H = T.tall, PW = T.stock.w, PH = T.stock.h, box = (i: number) => summitCardBox(i, T);
const rowOf = (i: number) => (i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3), FROM = [0, 3, 9, 18];
/** The one or two cards which lie over card `i`. */
const over = (i: number): number[] => { const r = rowOf(i); if (r === 3) return []; const j = i - FROM[r]!, a = r === 2 ? j : j + Math.floor(j / (r + 1)); return [FROM[r + 1]! + a, FROM[r + 1]! + a + 1]; };
type Tab = Record<number, string>; interface Play { t: number; i: number; to: P }
/** The peaks and every play off them. A covered card lies dimmed until what lies on it has gone, as on the live table. */
function moves(tab: Tab, plays: Play[], ms = 260): Key[] {
  const left = new Set(Object.keys(tab).map(Number)), free = (i: number) => over(i).every((c) => !left.has(c)), first: Key["to"] = {}; for (const i of [...left].sort((a, b) => a - b)) { const b = box(i); first[tab[i]!] = { x: b.x, y: b.y, z: i, dim: free(i) ? 0 : 0.42 }; }
  const keys: Key[] = [{ t: 0, to: first }]; plays.forEach((p, n) => { const was = new Set([...left].filter(free)); left.delete(p.i); keys.push({ t: p.t, ms, arc: 12, to: { [tab[p.i]!]: { x: p.to[0], y: p.to[1], w: PW, h: PH, z: 100 + n } } }); const open = [...left].filter((i) => free(i) && !was.has(i)); if (open.length) keys.push({ t: p.t + 0.08, ms: 160, to: Object.fromEntries(open.map((i) => [tab[i]!, { dim: 0 }])) }); }); return keys;
}
const stock = (e: Env, next: string, n: string) => { const g = e.g, b = T.stock; face(g, next, { x: b.x, y: b.y - T.peek }, PW, PH); for (let i = 2; i >= 0; i--) face(g, "back", { x: b.x, y: b.y + i * 2 }, PW, PH); count(g, n, b.x + PW / 2, b.y + PH + 17, 16, 70); };
const tapAt = (e: Env, plays: Play[]) => { for (const p of plays) { const d = e.t - p.t; if (d > -0.09 && d < 0.13) { const b = box(p.i); thumb(e.o, b.x + W * 0.62, b.y + H * 0.7 + 52, d < 0.04 ? 1 : 0.4, { a: 1 - clamp(d / 0.13) }); } } };
const spark = (e: Env, x: number, y: number, age: number, n = 16) => { if (age < 0) return; light(e.o, x, y + 52, 90, "255,222,130", 0.75 * (1 - clamp(age / 0.4))); sparks(e.o, x, y + 52, age, { n, speed: 190, life: 0.6, size: 3, colours: ["#FFE9A8", "#F0C24A", "#fff"], seed: x } as any); };

// ------------------------------------------------------------------------- A: two ropes
const LX: P = [146, T.waste.y], RX: P = [268, T.waste.y], tabA: Tab = { 0: "H10", 1: "D12", 2: "H6", 3: "C9", 4: "S10", 5: "S8", 6: "C11", 7: "S7", 8: "D13", 10: "H11", 13: "D8", 16: "D9" };
const orderA: [number, "L" | "R"][] = [[13, "L"], [10, "R"], [3, "L"], [4, "R"], [0, "L"], [16, "R"], [5, "R"], [6, "L"], [1, "L"], [7, "R"], [8, "L"], [2, "R"]], plA: Play[] = orderA.map(([i, s], n) => ({ t: 0.7 + n * 0.3, i, to: s === "L" ? LX : RX })), kA = moves(tabA, plA);
const A: Idea = {
  from: 12, secs: 5.4, at: [0.4, 0.86, 1.2, 2.1, 3.02, 4.6], score: (t) => 74 + plA.filter((p) => t >= p.t + 0.2).length * 5 + (t > 4.35 ? 30 : 0),
  draw: (e) => {
    baize(e); stock(e, "S4", "4/6"); for (const x of [LX, RX]) { slot(e.g, x[0], x[1], PW, PH); face(e.g, "back", { x: x[0], y: x[1] + 5 }, PW, PH); } face(e.g, "C7", { x: LX[0], y: LX[1] }, PW, PH); face(e.g, "S12", { x: RX[0], y: RX[1] }, PW, PH); deal(e, kA, W, H);
    tapAt(e, plA); for (const p of plA) { const a = e.t - p.t - 0.24; if (a > 0 && a < 0.4) { const x = p.to[0], y = p.to[1]; within(e.o, () => { e.o.globalAlpha = 1 - a / 0.4; e.o.strokeStyle = "#F6D67A"; e.o.lineWidth = 3; e.o.beginPath(); e.o.roundRect(x - 2 - 8 * a, y + 50 - 8 * a, PW + 4 + 16 * a, PH + 4 + 16 * a, 9); e.o.stroke(); }); } } [0, 1, 2].forEach((i) => { const p = plA.find((q) => q.i === i)!; spark(e, box(i).x + W / 2, box(i).y + H / 2, e.t - p.t); });
  },
};

// ------------------------------------------------------------------------- B: plant a flag
const WX: P = [T.waste.x, T.waste.y], tabB: Tab = { 0: "H8", 1: "D13", 2: "C10", 5: "S12", 6: "H7", 7: "D5", 8: "D9", 12: "H11", 13: "C2", 14: "C6", 15: "S4", 16: "H3", 17: "S8" };
const orderB = [13, 16, 15, 7, 14, 6, 17, 8, 2, 12, 5, 1], PF = 2.05, plB: Play[] = [{ t: 0.55, i: 0, to: WX }, ...orderB.map((i, n) => ({ t: 2.6 + n * 0.17, i, to: WX }))], kB = moves(tabB, plB, 220);
const flag = (g: CanvasRenderingContext2D, x: number, y: number, t: number, s = 1, a = 1) => within(g, () => { g.globalAlpha = a; light(g, x, y - 34 * s, 54 * s, "255,214,110", 0.5); line(g, [[x, y], [x, y - 66 * s]], "#7A5418", 5 * s); line(g, [[x - 0.8, y], [x - 0.8, y - 66 * s]], "#FFE7A6", 2 * s); g.beginPath(); const n = 12, wave = (u: number) => 3.4 * s * u * Math.sin(u * 5 - t * 7); for (let i = 0; i <= n; i++) { const u = i / n; g.lineTo(x + 46 * s * u, y - 66 * s + 15 * s * u + wave(u)); } for (let i = n; i >= 0; i--) { const u = i / n; g.lineTo(x + 46 * s * u, y - 66 * s + 30 * s - 15 * s * u + wave(u)); } g.closePath(); const gr = g.createLinearGradient(x, 0, x + 46 * s, 0); gr.addColorStop(0, "#FFE28A"); gr.addColorStop(0.5, "#E9A92C"); gr.addColorStop(1, "#FFD45E"); g.fillStyle = gr; g.fill(); g.strokeStyle = "#6B4510"; g.lineWidth = 1.4; g.stroke(); });
const summit = (i: number): P => [box(i).x + W / 2 - 12, box(i).y + H * 0.86], b1: P = [WX[0] + PW * 0.42, WX[1] + 30];
const B: Idea = {
  from: 12, secs: 5.6, at: [0.45, 1.05, 1.85, 2.3, 3.35, 5.1], score: (t) => 60 + plB.filter((p) => t >= p.t + 0.16).length * 5 + (t > 4.75 ? 20 : 0),
  draw: (e) => {
    const t = e.t; baize(e); stock(e, "D1", "3/6"); face(e.g, "back", { x: WX[0], y: WX[1] + 5 }, PW, PH); face(e.g, "S7", { x: WX[0], y: WX[1] }, PW, PH); deal(e, kB, W, H); tapAt(e, plB); const g = e.o;
    within(g, () => { g.translate(0, 52); const s0 = summit(0), up = smooth(seg(t, 0.72, 1.0)); if (t > 0.72 && t < 1.5) flag(g, s0[0], s0[1] + 24 * (1 - up), t, 0.6 + 0.4 * up, up); if (t >= 1.5 && t < 2.72) { const k = smooth(seg(t, 1.5, PF)), x = lerp(s0[0], b1[0], k), y = lerp(s0[1], b1[1], k); flag(g, x, y, t, 1 + 0.12 * Math.sin(k * 3.14), 1 - seg(t, 2.6, 2.72)); } for (const i of [2, 1]) { const p = plB.find((q) => q.i === i)!, u = smooth(seg(t, p.t + 0.12, p.t + 0.35)); if (u > 0) { const s = summit(i); flag(g, s[0], s[1] + 20 * (1 - u), t + i, 0.6 + 0.4 * u, u); } } });
    if (t > 1.4 && t < PF + 0.16) { const k = smooth(seg(t, 1.5, PF)), s0 = summit(0); thumb(g, lerp(s0[0], b1[0], k) + 4, lerp(s0[1], b1[1], k) + 34, 1, { trail: k ? [[s0[0], s0[1] + 34]] : undefined, a: 1 - seg(t, PF, PF + 0.16) }); }
    if (t > PF && t < 3) { ring(g, WX[0] + PW / 2, WX[1] + 52 + PH / 2, t - PF, { r: 110, colour: "#FFE28A" }); const a = 0.8 * seg(t, PF, PF + 0.15) * (1 - seg(t, 2.6, 2.8)); for (const i of [12, 13, 14, 15, 16, 17]) { const b = box(i); within(g, () => { g.globalAlpha = a; g.strokeStyle = "#FFD977"; g.shadowColor = "#FFC94A"; g.shadowBlur = 14; g.lineWidth = 2.6; g.beginPath(); g.roundRect(b.x + 1, b.y + 53, W - 2, H - 2, 7); if (![14, 17].includes(i)) { const n = box(i + 1); g.save(); } else g.save(); g.stroke(); g.restore(); }); } }
    for (const i of [0, 2, 1]) { const p = plB.find((q) => q.i === i)!; spark(e, summit(i)[0], summit(i)[1] - 30, t - p.t - 0.2, 20); }
  },
};

// ------------------------------------------------------------------------- C: straight up
const tabC: Tab = { 0: "D11", 1: "S9", 2: "H4", 3: "C8", 4: "S10", 5: "D2", 6: "H13", 7: "C13", 8: "D6", 9: "S6", 10: "D7", 11: "H9", 12: "H5", 13: "C12", 14: "S1", 15: "D3", 16: "S3", 17: "H10" };
const orderC = [12, 9, 10, 3, 11, 4, 0, 13], stair = (n: number): P => [T.waste.x + (n + 1) * 20, T.waste.y - (n + 1) * 13], plC: Play[] = orderC.map((i, n) => ({ t: 0.6 + n * 0.33, i, to: stair(n) })), kC = moves(tabC, plC);
const C_: Idea = {
  from: 12, secs: 4.4, at: [0.4, 0.98, 1.6, 2.25, 2.92, 3.7], score: (t) => 50 + plC.reduce((n, p, i) => n + (t >= p.t + 0.2 ? 4 + Math.min(4, Math.floor(i / 2)) : 0), 0),
  draw: (e) => {
    baize(e); stock(e, "D8", "2/6"); face(e.g, "back", { x: WX[0], y: WX[1] + 5 }, PW, PH); face(e.g, "C4", { x: WX[0], y: WX[1] }, PW, PH); deal(e, kC, W, H); tapAt(e, plC);
    plC.forEach((p, n) => { const a = e.t - p.t - 0.24; if (a < 0) return; const [x, y] = p.to, hot = n / 7; if (a < 0.45) { within(e.o, () => { e.o.globalAlpha = 1 - a / 0.45; e.o.strokeStyle = "#FFDF86"; e.o.shadowColor = "#FFC94A"; e.o.shadowBlur = 8 + 20 * hot; e.o.lineWidth = 2 + 3 * hot; e.o.beginPath(); e.o.roundRect(x, y + 52, PW, PH, 8); e.o.stroke(); }); sparks(e.o, x + PW / 2, y + 52, a, { n: 4 + n * 4, speed: 120 + n * 26, life: 0.6, size: 3, dir: -1.57, spread: 2, colours: ["#FFE9A8", "#F0C24A"], seed: n } as any); } });
  },
};
export default { a: A, b: B, c: C_ } satisfies Scene;

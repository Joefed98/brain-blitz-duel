/**
 * The rolling race's run summary (vertigoRev 4, 31 Dec 2026; display only): the course from above as it lies, cut into three
 * columns read bottom to top, left to right, every road at its height's colour with the ones not taken faint, and this player's
 * line over it: solid on the road, dashed underneath, white through the air; a gold ring at a kerb shot, a red cross at a fall.
 * Gathered from the server's own replay of the stored log; nothing is sent or stored.
 */
import { VR_EV, VR_GAP, VR_SLAB, VR_U, vrCourseOf, type VrState } from "./vertigoRoll";
import { vrPath, vrPt, vrRound, vrWorld, type V3 } from "./vertigoRollView";
import { vgGround, vgImage } from "./vertigoArt.renderer";

type Ctx = CanvasRenderingContext2D;
type How = "road" | "air" | "under";
interface Point { pi: number; at: number; u: number; how: How; cut: boolean }
interface Mark { pi: number; at: number; u: number }
export interface VrSummary { roll: true; state: VrState; line: Point[]; shots: Mark[]; falls: Mark[] }

const uu = (n: number) => n / VR_U;
const COLS = 3, PAD = 12, GAP = 8, TOP = 26, BOT = 22;
/** Each height's road, as the drawings had them: green low, stone in the middle, lilac high. */
const ROAD = ["#5E9A86", "#CDB98F", "#A594C6"] as const;

/** The place across the picture for a way round a slab. */
function flat(s: VrState, pi: number, u: number): { u: number; under: boolean } {
  const p = vrCourseOf(s).pieces[pi]!;
  if (p.kind !== VR_SLAB) return { u: uu(u), under: false };
  const r = vrRound(uu(u), uu(p.hw));
  return { u: r.u, under: r.ny < 0 };
}

export function vrSummaryCollector(): { observe: (s: VrState) => void; finish: (s: VrState) => VrSummary } {
  const line: Point[] = [], shots: Mark[] = [], falls: Mark[] = [];
  let last: VrState | null = null, cut = true;
  return {
    observe(s) {
      const was = last;
      last = s;
      if (!s.phase) return;
      if (s.phase === 2) {
        if (!was || was.falls < s.falls) falls.push({ pi: s.fp, at: uu(s.fa), u: flat(s, s.fp, s.fu).u });
        cut = true;
        return;
      }
      const f = flat(s, s.pi, s.u);
      if (was && s.shots > was.shots && s.ev === VR_EV.shot) shots.push({ pi: s.pi, at: uu(s.at), u: f.u });
      if (!cut && !s.ended && s.tick % 5) return;
      line.push({ pi: s.pi, at: uu(s.at), u: f.u, how: s.air ? "air" : f.under ? "under" : "road", cut });
      cut = false;
    },
    finish: (s) => ({ roll: true, state: s, line, shots, falls }),
  };
}

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export function vrSummaryWords(q: VrSummary): { title: string; sub: string } {
  const s = q.state;
  return { title: s.ended === 1 ? "Through the gate" : "Out of time", sub: `${s.falls ? many(s.falls, "fall") : "No falls"}, ${many(s.shots, "kerb shot")}` };
}

export const vrSummaryHeight = (w: number): number => Math.round(w * 1.5);

export function drawVertigoRollSummary(ctx: Ctx, W: number, H: number, q: VrSummary): void {
  const s = q.state, c = vrCourseOf(s), w = vrWorld(c), P = vrPath(w, s);
  ctx.fillStyle = "#4F7A48";
  ctx.fillRect(0, 0, W, H);
  const land = vgImage("valley");
  if (land) {
    const k = Math.min(land.width / W, land.height / H);
    ctx.drawImage(land, (land.width - W * k) / 2, (land.height - H * k) / 2, W * k, H * k, 0, 0, W, H);
  }
  ctx.fillStyle = "rgba(14,38,46,0.62)";
  ctx.fillRect(0, 0, W, H);

  // Three equal lengths of the way taken; each lies with its own start at the foot and its end straight above.
  const all = P.from[P.from.length - 1]! + w.laid[P.list[P.list.length - 1]!]!.len;
  const place = (at: number): V3 => {
    let i = 0;
    while (i + 1 < P.list.length && P.from[i + 1]! <= at) i++;
    return vrPt(w, P.list[i]!, Math.min(at - P.from[i]!, w.laid[P.list[i]!]!.len), -P.set[i]!);
  };
  // How far along the way any piece begins and ends (a road not taken lies beside the one that was).
  const start = c.pieces.map(() => Number.NaN);
  P.list.forEach((pi, i) => (start[pi] = P.from[i]!));
  const end = c.pieces.map((_, i) => (start[i]! >= 0 ? start[i]! + w.laid[i]!.len : Number.NaN));
  const ways = c.pieces.map((p, i) => {
    if (start[i]! >= 0) return null;
    const mine = P.list.filter((k) => c.pieces[k]!.sec === p.sec && c.pieces[k]!.way > 0);
    return mine.length ? { from: start[mine[0]!]!, to: end[mine[mine.length - 1]!]! } : null;
  });
  const cw = (W - 2 * PAD - (COLS - 1) * GAP) / COLS, tall = H - TOP - BOT;
  const cols = Array.from({ length: COLS }, (_, k) => {
    const a = (all * k) / COLS, b = (all * (k + 1)) / COLS, A = place(a), B = place(b), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ex = (B[0] - A[0]) / l, ey = (B[1] - A[1]) / l;
    const turn = (p: V3): [number, number] => [(p[0] - A[0]) * ey - (p[1] - A[1]) * ex, (p[0] - A[0]) * ex + (p[1] - A[1]) * ey];
    let x0 = 0, x1 = 0, y0 = 0, y1 = l;
    const grow = (p: V3, r: number) => { const [x, y] = turn(p); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r / 2); y1 = Math.max(y1, y + r / 2); };
    for (let t = a; t <= b; t += 1.5) grow(place(t), 2.4);
    c.pieces.forEach((_, i) => {
      const o = ways[i];
      if (o && (o.from + o.to) / 2 >= a && (o.from + o.to) / 2 < b) for (let t = 0; t <= w.laid[i]!.len; t += 2) grow(vrPt(w, i, t, 0), 1.6);
    });
    return { a, b, turn, x0, x1, y0, y1 };
  });
  // One size for all three, so a road is as wide in each.
  const size = Math.min(...cols.map((q0) => Math.min(cw / (q0.x1 - q0.x0), tall / (q0.y1 - q0.y0))));
  const at = (k: number, p: V3): [number, number] => {
    const m = cols[k]!, [x, y] = m.turn(p);
    return [PAD + k * (cw + GAP) + cw / 2 + (x - (m.x0 + m.x1) / 2) * size, TOP + tall - (y - m.y0) * size - (tall - (m.y1 - m.y0) * size) / 2];
  };
  const paving = vgGround("paving");

  for (let k = 0; k < COLS; k++) {
    const m = cols[k]!;
    ctx.save();
    ctx.beginPath();
    ctx.rect(k ? PAD + k * (cw + GAP) - GAP / 2 : 0, 0, k && k < COLS - 1 ? cw + GAP : PAD + cw + GAP / 2, H);
    ctx.clip();
    // Low roads first, so a high one lies over them.
    const order = c.pieces.map((_, i) => i).filter((i) => {
      if (c.pieces[i]!.kind === VR_GAP) return false;
      const o = ways[i];
      return o ? (o.from + o.to) / 2 >= m.a && (o.from + o.to) / 2 < m.b : start[i]! < m.b && end[i]! > m.a;
    }).sort((i, j) => (start[i]! >= 0 ? 1 : 0) - (start[j]! >= 0 ? 1 : 0) || c.pieces[i]!.height - c.pieces[j]!.height);
    for (const i of order) {
      const p = c.pieces[i]!, own = start[i]! >= 0, L = w.laid[i]!.len, from = own ? Math.max(0, m.a - start[i]!) : 0, to = own ? Math.min(L, m.b - start[i]!) : L;
      const n = Math.max(1, Math.ceil((to - from) / 1.2)), round = p.kind === VR_SLAB ? 0.4 : 0;
      const half = (t: number) => uu(p.hw) + ((uu(p.hw2) - uu(p.hw)) * t) / L + round;
      const side = (e: number) => Array.from({ length: n + 1 }, (_, j) => { const t = from + ((to - from) * j) / n; return at(k, vrPt(w, i, t, e * half(t))); });
      const l = side(-1), r = side(1);
      ctx.globalAlpha = own ? 1 : 0.34;
      ctx.beginPath();
      [...l, ...r.reverse()].forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = ROAD[p.height] ?? ROAD[1];
      ctx.fill();
      if (paving && own) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.3;
        const g = (size * paving.unitsW) / (paving.w >> 2);
        ctx.scale(g, g);
        ctx.fillStyle = paving.levels[2]!;
        ctx.fillRect(0, 0, W / g, H / g);
        ctx.restore();
      }
      ctx.lineWidth = 1.6;
      for (const pts of [l, side(1)]) {
        const kerbed = p.kerb;
        ctx.strokeStyle = kerbed ? "#EFE0BC" : "rgba(30,30,26,0.55)";
        ctx.beginPath();
        pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
      if (p.strip) {
        const z = p.strip, a0 = Math.max(uu(z.a), from), b0 = Math.min(uu(z.b), to);
        if (b0 > a0) {
          ctx.strokeStyle = "#F28A12";
          ctx.lineWidth = Math.max(2, (uu(z.hi) - uu(z.lo)) * size);
          ctx.setLineDash(z.under ? [3, 3] : []);
          ctx.beginPath();
          for (let j = 0; j <= 6; j++) { const t = a0 + ((b0 - a0) * j) / 6, [x, y] = at(k, vrPt(w, i, t, (uu(z.lo) + uu(z.hi)) / 2)); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      for (const wall of p.walls ?? []) {
        const t = uu(wall.at);
        if (t < from || t > to) continue;
        const [x, y] = at(k, vrPt(w, i, t, -half(t))), [x2, y2] = at(k, vrPt(w, i, t, half(t)));
        ctx.strokeStyle = "#FFF6E0";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // The start and the gate.
    for (const [show, t, gold] of [[k === 0, 1.2, false], [k === COLS - 1, all - 0.4, true]] as const) {
      if (!show) continue;
      const i = gold ? P.list[P.list.length - 1]! : P.list[0]!, l = gold ? w.laid[i]!.len : 1.2, h = uu(c.pieces[i]!.hw) * 1.25;
      const [x, y] = at(k, vrPt(w, i, gold ? l : t, -h)), [x2, y2] = at(k, vrPt(w, i, gold ? l : t, h));
      ctx.strokeStyle = gold ? "#FFCF5C" : "#FFF6E0";
      ctx.lineWidth = gold ? 4.5 : 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    const here = (g: { pi: number; at: number }) => { const t = start[g.pi]! + g.at; return t >= m.a - 0.01 && (t < m.b || k === COLS - 1); };
    // The line, on a dark edge so it reads on every road.
    const runs: { how: How; pts: [number, number][] }[] = [];
    let run: { how: How; pts: [number, number][] } | null = null;
    for (const g of q.line) {
      if (!here(g)) { run = null; continue; }
      const xy = at(k, vrPt(w, g.pi, g.at, g.u));
      if (!run || g.cut) runs.push((run = { how: g.how, pts: [xy] }));
      else {
        run.pts.push(xy);
        if (run.how !== g.how) runs.push((run = { how: g.how, pts: [xy] }));
      }
    }
    ctx.lineCap = ctx.lineJoin = "round";
    for (const [w0, tint] of [[4.6, "#0E2A3A"], [2.4, ""]] as const)
      for (const r of runs) {
        ctx.setLineDash(r.how === "under" ? [3.5, 5] : []);
        ctx.strokeStyle = tint || (r.how === "air" ? "#FFFFFF" : "#2FB9F4");
        ctx.lineWidth = w0;
        ctx.beginPath();
        r.pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    ctx.setLineDash([]);
    for (const g of q.shots) {
      if (!here(g)) continue;
      const [x, y] = at(k, vrPt(w, g.pi, g.at, g.u));
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "#FFCF5C";
      ctx.strokeStyle = "#0E2A3A";
      ctx.lineWidth = 1.4;
      ctx.fill();
      ctx.stroke();
    }
    for (const g of q.falls) {
      if (!here(g)) continue;
      const [x, y] = at(k, vrPt(w, g.pi, g.at, g.u));
      for (const [lw, tint] of [[5.4, "#0E2A3A"], [2.8, "#FF7A66"]] as const) {
        ctx.strokeStyle = tint;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5); ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

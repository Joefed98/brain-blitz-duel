/** What happened in a match, read off its own states, and drawn as one line of time. */
import { blockAt, cueAt, rallyAt, run } from "./play";
import { cueBallDown, cueBallPoints } from "@/lib/live/games/cueball/game";
import { blockzoneLiveHeight } from "@/lib/live/games/blockzone/game";
export interface Beat { t: number; me: boolean; n: number; what?: string; a?: number; b?: number; id?: number }
const memo = new Map<string, Beat[]>();
export function beats(id: string): Beat[] {
  const had = memo.get(id); if (had) return had; const out: Beat[] = [], end = run(id).end;
  if (id[0] === "r") { let p = rallyAt(id, 0).points; for (let i = 1; i <= end; i++) { const q = rallyAt(id, i / 60).points; if (q[0] !== p[0] || q[1] !== p[1]) out.push({ t: i / 60, me: q[0] !== p[0], n: 1, a: q[0], b: q[1] }); p = q; } }
  if (id[0] === "b") { let p = [0, 0]; for (let i = 1; i <= end; i++) { const s = blockAt(id, i / 60).seats; for (const k of [0, 1] as const) if (s[k].sent !== p[k]) { out.push({ t: i / 60, me: k === 0, n: s[k].sent - p[k]! }); p[k] = s[k].sent; } } }
  if (id[0] === "c") { const me = run(id).me; let last: unknown = null; for (let i = 1; i <= end; i++) { const s = cueAt(id, i / 60); if (!s.openedAt) continue; const t = s.play.table; if (t.call && t.call !== last) { last = t.call; out.push({ t: i / 60, me: t.call.seat === me, n: 1, what: t.call.what, a: cueBallDown(t, me), b: cueBallDown(t, 1 - me) }); } } }
  memo.set(id, out); return out;
}
export const finals = (id: string): [number, number] => { const e = run(id).end / 60; if (id[0] === "r") { const p = rallyAt(id, e).points; return [p[0]!, p[1]!]; } if (id[0] === "b") { const s = blockAt(id, e).seats; return [s[0].score, s[1].score]; } const t = cueAt(id, e).play.table, me = run(id).me; return [cueBallPoints(t, me), cueBallPoints(t, 1 - me)]; };
export const heights = (id: string): [number, number] => { const s = blockAt(id, run(id).end / 60).seats; return [blockzoneLiveHeight(s[0]), blockzoneLiveHeight(s[1])]; };
const Y = "#22E4FF", T = "#FF8657";
/** Yours above the line, theirs below, on the match's own clock. `full`: the time it could have run. */
export function Story({ id, w = 318, h = 104, full, a = Y, b = T, big, now }: { id: string; w?: number; h?: number; full: number; a?: string; b?: string; big?: boolean; now?: number }) {
  const all = beats(id), P = now === undefined ? 6 : 14, X = (t: number) => P + (t / full) * (w - 2 * P), mid = h / 2, end = run(id).end / 60, k = big ? 2.1 : 1, fs = big ? 28 : 11;
  const shape = all.filter(() => true).map((q, i) => {
    const x = X(q.t), near = h > 90 && i > 0 && X(q.t) - X(all[i - 1]!.t) < 21 * k && all[i - 1]!.me === q.me ? (i > 1 && X(q.t) - X(all[i - 2]!.t) < 21 * k && all[i - 2]!.me === q.me && i % 2 === 0 ? 0 : 1) : 0, st = (near ? 44 : 24) * k, up = q.me ? -1 : 1, ink = q.me ? a : b;
    if (id[0] === "r") return <g key={i}><line x1={x} x2={x} y1={mid} y2={mid + up * (st - 8 * k)} stroke={ink} strokeWidth={2 * k} /><circle cx={x} cy={mid + up * st} r={9.5 * k} fill={ink} /><text x={x} y={mid + up * st + fs * 0.36} fontSize={fs} fontWeight="900" textAnchor="middle" fill="#08101A">{q.me ? q.a : q.b}</text></g>;
    if (id[0] === "b") return <rect key={i} x={x - 2.5 * k} width={5 * k} y={q.me ? mid - 2 - q.n * 10 * k : mid + 2} height={q.n * 10 * k} rx="1.5" fill={ink} />;
    if (q.what === "pot" || q.what === "black-won") { const blk = q.what === "black-won"; return <g key={i}><circle cx={x} cy={mid + up * 15 * k} r={(blk ? 9 : 6.5) * k} fill={blk ? "#05060A" : ink} stroke={blk ? ink : "none"} strokeWidth={blk ? 2.5 * k : 0} /></g>; }
    if (["scratch", "wrong-ball", "no-ball", "their-ball", "timeout"].includes(q.what!)) return <g key={i} stroke={ink} strokeWidth={2.6 * k} strokeLinecap="round">{[1, -1].map((d) => <line key={d} x1={x - 4.5 * k} x2={x + 4.5 * k} y1={mid + up * 15 * k - 4.5 * k * d} y2={mid + up * 15 * k + 4.5 * k * d} />)}</g>;
    return <circle key={i} cx={x} cy={mid + up * 15 * k} r={2.6 * k} fill={ink} opacity=".7" />;
  });
  return <svg width={w} height={h} role="img" aria-label="The match over time" style={{ display: "block" }}><line x1={P} x2={X(end)} y1={mid} y2={mid} stroke="#8F9BBF" strokeWidth={2 * k} strokeLinecap="round" /><line x1={X(end)} x2={w - P} y1={mid} y2={mid} stroke="#8F9BBF" strokeWidth={k} strokeDasharray="3 5" opacity=".5" />{shape}</svg>;
}

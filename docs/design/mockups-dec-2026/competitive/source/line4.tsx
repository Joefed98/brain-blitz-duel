/**
 * The event line, round 4: a ticker inside A's slot. Lines sit side by side with a thin divider, the newest at the right. "step" stands still
 * and moves one place left only when a line lands; "drift" slides slowly left all the time. "slot" is A as it was, given the same moments.
 */
import type { CSSProperties, ReactNode } from "react";
import { Disc, FitText, PC, name } from "./kit";
import { io, out, seg } from "./search";
import { Glyph, Ring, mine } from "./line";
import { Rec, small } from "./rec";
const v = (o: Record<string, string | number>) => o as CSSProperties;
export interface T4 { how: "step" | "drift" | "slot"; game: "arcade" | "puzzle"; n: 4 | 16; t?: number; long?: boolean }
type K = "lead" | "you" | "done" | "life" | "mile" | "out";
interface E { at: number; id: string; k: K }
/** Standing still, a line leaves by itself after LIFE. Lines enter GATE apart at the closest, over SLIDE; if more than three are waiting, the finishes among them join up. */
export const LIFE = 6000, GATE = 600, SLIDE = 280, SPEED = 30;
const list = (a: [number, string, K][]): E[] => a.map(([at, id, k]) => ({ at, id, k }));
const EV: Record<string, E[]> = {
  "arcade-4": list([[900, "sol", "lead"], [4300, "kez", "mile"]]),
  "puzzle-4": list([[900, "sol", "done"], [4300, "kez", "done"]]),
  "arcade-16": list([[300, "sol", "lead"], [1300, "ivy", "life"], [2000, "kez", "mile"], [2350, "finn", "done"], [2700, "nate", "life"], [3050, "bea", "done"], [3300, "omar", "lead"], [3700, "jo", "done"], [4300, "nate", "out"], [4900, "me", "you"], [6100, "kit", "life"]]),
  "puzzle-16": list([[300, "sol", "done"], [1500, "omar", "done"], [2200, "kez", "done"], [2500, "bea", "done"], [2900, "ivy", "done"], [3200, "jo", "done"], [3900, "tess", "done"], [4300, "maya", "done"], [5000, "ravi", "done"], [6200, "lou", "done"]]),
};
const said: Record<K, string> = { lead: "took the lead", you: "took the lead", life: "has one life left", mile: "has ten bricks left", done: "finished", out: "is out" };
const old: Record<K, string> = { ...said, life: "is on their last life", mile: "is down to ten bricks" };
interface L { at: number; k: K; ids: string[] }
/** The lines as they enter: in the order they happened, yours first, GATE apart. */
export const lines = (ev: E[]): L[] => { const o: L[] = []; let wait = [...ev]; for (let t = 0; t < 14000 && wait.length; t += 50) { const c = o.at(-1), due = wait.filter((e) => e.at <= t); if (!due.length || (c && t < c.at + GATE)) continue; const f = due.find((e) => e.k === "you") ?? due[0]!, take = f.k === "done" && due.length > 3 ? due.filter((e) => e.k === "done") : [f]; o.push({ at: t, k: f.k, ids: take.map((e) => e.id).reverse() }); wait = wait.filter((e) => !take.includes(e)); } return o; };
const who = (l: L) => (l.k === "you" ? "You" : l.ids.length === 1 ? name(l.ids[0]!) : `${name(l.ids[0]!)} and ${l.ids.length - 1} more`);
const Seg = ({ l }: { l: L }) => <><span className="ds3">{l.ids.slice(0, 1).map((id) => <Disc key={id} id={id} s={18} />)}</span><b data-l={who(l).length > 11 ? "" : undefined}>{who(l)}</b><span>{said[l.k]}</span></>;
const CACHE = new Map<string, number>();
/** A line's width, measured from the real thing once. */
const wide = (l: L) => { const key = `${innerWidth}|${who(l)}|${said[l.k]}`, had = CACHE.get(key); if (had) return had; const e = document.createElement("div"); e.className = "tk-l"; e.style.cssText = "position:fixed;visibility:hidden"; const b = document.createElement("b"), d = document.createElement("i"), s = document.createElement("span"); d.style.cssText = "flex:none;width:18px"; b.textContent = who(l); if (who(l).length > 11) b.dataset["l"] = ""; s.textContent = said[l.k]; e.append(d, b, s); (document.querySelector(".mk") ?? document.body).append(e); const w = Math.ceil(e.getBoundingClientRect().width) + 1; e.remove(); if (document.fonts.check("800 12px Archivo")) CACHE.set(key, w); return w; };
interface P { l: L; i: number; x: number; w: number; o: number }
/** How far in the newest line is; it comes in from the right edge pushing the row, so two lines never overlap. */
const come = (l: L, t: number) => io(seg(t, l.at, l.at + SLIDE));
/** Step: everything stands still until a line lands, then the row moves left by that line's width. An older line that no longer fits whole goes. */
function step(all: L[], t: number, W: number): P[] {
  const on = all.map((l, i) => ({ l, i, w: wide(l) })).filter((p) => p.l.at <= t), row: P[] = [];
  let right = W; const last = on.at(-1); if (last) right = W + last.w * (1 - come(last.l, t));
  for (let j = on.length - 1; j >= 0; j--) {
    const p = on[j]!; right -= p.w; let gone = p.l.at + LIFE, sum = p.w; for (const n of on.slice(j + 1)) { sum += n.w; if (sum > W) { gone = Math.min(gone, n.l.at); break; } }
    const o = 1 - seg(t, gone, gone + 180); if (o > 0) row.push({ ...p, x: right, o });
  }
  return row;
}
/** Drift: a slow slide the whole time. A line enters at the right, pushing the row along if it's in the way, and fades as it slides off the left. */
function drift(all: L[], t: number, W: number): P[] {
  const on: P[] = [], D = 10;
  for (let s = 0; s <= t; s += D) {
    for (const p of on) p.x -= (SPEED * D) / 1000;
    all.forEach((l, i) => { if (l.at > s - D && l.at <= s) on.push({ l, i, w: wide(l), x: W, o: 1 }); });
    const n = on.at(-1); if (n && s <= n.l.at + SLIDE) n.x = W - n.w * come(n.l, s);
    for (let j = on.length - 2; j >= 0; j--) on[j]!.x = Math.min(on[j]!.x, on[j + 1]!.x - on[j]!.w);
  }
  return on.filter((p) => p.x + p.w > 0);
}
const PLACE = { 4: (t: number) => (t < 900 ? "1st" : "2nd"), 16: (t: number) => (t < 300 ? "1st" : t < 3300 ? "2nd" : t < 4900 ? "3rd" : "1st") };
const rest = (o: T4, t: number, ev: E[]): [string, string] => { if (o.game === "puzzle") { const d = ev.filter((e) => e.at <= t).length; return [d ? `${d} of ${o.n - 1} done` : "Nobody’s finished yet", ""]; } const p = PLACE[o.n](t); return [`${p} of ${o.n}`, p === "1st" ? `4 ahead of ${name(o.n === 4 ? "sol" : "omar")}` : `5 behind ${name(o.n === 4 || t < 3300 ? "sol" : "omar")}`]; };
/** Your place shows only in room no line is using: not the one leaving, nor where the row will rest once it has stepped. */
function Ticker({ o, t, ev }: { o: T4; t: number; ev: E[] }) {
  const W = innerWidth, all = lines(ev), at = (o.how === "step" ? step : drift)(all, t, W), last = all.filter((l) => l.at <= t).at(-1), more = o.how === "step" && last ? Math.max(0, wide(last) * (1 - come(last, t))) : 0, left = Math.min(W, ...at.map((p) => p.x - more)), soft = o.how === "step" ? 3 : 14, [a, b] = rest(o, t, ev), wa = a.length * 7.2 + 14, wb = b.length * 6.7 + 12;
  return <div className="tk"><div className="tk-q"><b style={{ opacity: Math.max(0, Math.min(1, (left - wa) / soft)) }}>{a}</b>{b ? <span style={{ opacity: Math.max(0, Math.min(1, (left - wa - wb) / soft)) }}>{b}</span> : null}</div>
    {at.map((p) => <div key={p.i} className="tk-l" data-you={p.l.k === "you" ? "" : undefined} data-first={p.i === Math.min(...at.map((q) => q.i)) && p.x > 12 ? "" : undefined} style={{ ...v({ "--c": PC[p.l.ids[0]!]! }), left: p.x, width: p.w, opacity: o.how === "drift" ? p.o * Math.max(0, Math.min(1, (p.x + p.w) / 90)) : p.o }}><Seg l={p.l} /></div>)}</div>;
}
/** The ticker alone, for the real game screens (prove.ts). */
export const TickerOnly = (o: T4): ReactNode => <Ticker o={o} t={o.t ?? 5500} ev={EV[`${o.game}-${o.n}`]!} />;
/** A as it was in round 3: one line at a time in 15 px, the one that matters most first, with its old words. */
interface G { at: number; end: number; k: K; ids: [string, number][] }
const RANK: K[] = ["you", "out", "lead", "life", "mile", "done"];
const groups = (ev: E[]) => { const g: G[] = []; let wait: E[] = []; for (let t = 0; t < 12000; t += 50) { const c = g.at(-1); wait = wait.filter((e) => t - e.at < 3000);
  for (const e of ev.filter((x) => x.at === t)) if (c && t < c.end && c.k === e.k && e.k === "done") { c.ids.unshift([e.id, t]); c.end = t + 2400; } else wait.push(e);
  if (wait.length && (!c || t >= c.at + 800)) { const k = RANK.find((r) => wait.some((e) => e.k === r))!, same = wait.filter((e) => e.k === k), take = k === "lead" ? same.slice(-1) : same; if (c) c.end = Math.min(c.end, t); g.push({ at: t, end: t + 2400, k, ids: take.map((e) => [e.id, t] as [string, number]).reverse() }); wait = wait.filter((e) => e.k !== k); } } return g; };
function Slot({ o, t, ev }: { o: T4; t: number; ev: E[] }) {
  const n = groups(ev).find((g) => t >= g.at && t < g.end), ids = n ? n.ids.filter(([, at]) => at <= t).map(([id]) => id) : [], k = n ? out(seg(t, n.at, n.at + 200)) : 0, q = n ? Math.min(k, 1 - seg(t, n.end - 220, n.end)) : 0, me = n?.k === "you", done = ev.filter((e) => e.k === "done" && e.at <= t), [a, b] = rest(o, t, ev);
  const w = ids.length < 3 ? ids.map(name).join(" and ") : `${name(ids[0]!)} and ${ids.length - 1} others`, words = n ? (me ? "You took the lead" : ids.length > 1 && n.k === "life" ? "are on their last life" : old[n.k]) : "", len = (me ? 0 : w.length) + words.length + 1;
  return <div className="ln"><div className="ln-i" style={{ opacity: Math.max(0, 1 - 2.4 * q) }}><div className="ln-q"><b>{a}</b>{b ? <FitText as="span">{b}</FitText> : <span className="ds4">{done.slice(-7).map((e) => <span key={e.id} data-in=""><Disc id={e.id} s={20} /></span>)}</span>}</div></div>
    {n ? <div className="ln-e" data-you={me ? "" : undefined} style={{ ...v({ "--c": me ? "#F2C14E" : PC[ids[0]!]! }), transform: `translateX(${-26 * (1 - k)}px)`, opacity: q }}><span className="ds3">{ids.slice(0, 3).map((id) => <Disc key={id} id={id} s={22} />)}</span><p className="say" style={{ fontSize: Math.max(11, Math.min(15, (innerWidth - 70 - Math.min(3, ids.length) * 16) / (len * 0.555))) }}>{me ? null : <b>{w}</b>} <span>{words}</span></p><em><Glyph k={n.k === "mile" ? "lead" : n.k === "out" ? "life" : n.k} /></em></div> : null}</div>;
}
const RAIL = { 4: ["bea", "kez", "sol"], 16: ["lou", "nate", "finn", "ravi", "tess", "priya", "kit", "jo", "maya", "mar", "bea", "ivy", "kez", "omar", "sol"] };
const Strip = ({ t, n }: { t: number; n: 4 | 16 }) => <span className="gh-s">{RAIL[n].map((id, i) => <i key={id} style={{ left: `${n === 4 ? [30, 44, 56 + 12 * seg(t, 800, 1100)][i]! : 5 + i * 4 + (id === "sol" ? 6 * seg(t, 200, 500) : id === "omar" ? 13 * seg(t, 3200, 3500) : 0)}%`, background: PC[id] }} />)}<u style={{ left: `${n === 4 ? 62 : 58 + 12 * seg(t, 4700, 5000)}%` }} /></span>;
export function Round4(o: T4): ReactNode {
  const t = o.t ?? 3400, pz = o.game === "puzzle", s = small(), ev = EV[`${o.game}-${o.n}`]!;
  return <div className="rd" data-pz={pz ? "" : undefined}><header className="gh"><Ring p={pz ? 0.22 : 0.5 - t / 180000} type={pz ? "flow" : "breaker"} /><div className="gh-l"><div className="gh-n"><FitText as="b">{pz ? "Chroma Lines" : "Breaker"}</FitText>{pz ? null : <Strip t={t} n={o.n} />}</div></div>{pz ? null : <b className="gh-v">{mine(t)}</b>}<span className="gh-m"><svg width="20" height="20" viewBox="0 0 20 20" fill="#C3CDEB" aria-hidden="true"><circle cx="10" cy="4" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="10" cy="16" r="1.7" /></svg></span></header>
    {o.how === "slot" ? <Slot o={o} t={t} ev={ev} /> : <Ticker o={o} t={t} ev={ev} />}<div className="rd-a" style={{ height: s ? 569 : 746 }}><Rec id={pz ? "flow-me-746" : "brk-me-746"} ms={pz ? Math.max(1000, t) : t} /></div></div>;
}
/** Every line there is with the longest name, for the widths: names is a list of [name, words]. */
export const widths = (words: string[]) => words.map((w) => { const e = document.createElement("div"); e.className = "tk-l"; e.style.cssText = "position:fixed;visibility:hidden"; e.innerHTML = `<i style="flex:none;width:18px"></i><b data-l>NightOwl_Gaming_</b><span></span>`; e.querySelector("span")!.textContent = w; document.querySelector(".mk")!.append(e); const x = e.getBoundingClientRect().width; e.remove(); return Math.ceil(x); });
(window as never as Record<string, unknown>)["lineWidths"] = widths;

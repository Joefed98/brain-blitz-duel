/**
 * The in-game line, round 3, in a room of 16 at its busiest. "feed" is Joe's kill feed: up to three lines at the top right, each about three
 * seconds, the stack moving up as new ones land. "slot" is direction A as he picked it, given the very same moments, so the two can be compared.
 */
import type { CSSProperties, ReactNode } from "react";
import { Disc, FitText, PC, name } from "./kit";
import { io, mix, out, seg } from "./search";
import { Glyph, Ring, mine } from "./line";
import { Rec, small } from "./rec";
const v = (o: Record<string, string | number>) => o as CSSProperties;
export interface F3 { how: "feed" | "slot"; game: "arcade" | "puzzle"; t?: number; long?: boolean; calm?: boolean }
type K = "lead" | "you" | "done" | "life" | "mile";
interface E { at: number; id: string; k: K; w?: string }
export const STAY = 3000, CAP = 3, MILE = { text: "is down to ten bricks" };
const BUSY: Record<string, E[]> = {
  arcade: [[300, "sol", "lead"], [1300, "ivy", "life"], [2000, "kez", "mile"], [2350, "finn", "done"], [2700, "nate", "life"], [3050, "bea", "done"], [3300, "omar", "lead"], [3700, "jo", "done"], [4300, "tess", "done"], [4900, "me", "you"], [6100, "kit", "life"]].map(([at, id, k]) => ({ at, id, k }) as E),
  puzzle: [[300, "sol", "done"], [1500, "omar", "done"], [2200, "kez", "done"], [2500, "bea", "done"], [2900, "ivy", "done"], [3200, "jo", "done"], [3900, "tess", "done"], [4300, "maya", "done"], [5000, "ravi", "done"], [6200, "lou", "done"]].map(([at, id, k]) => ({ at, id, k }) as E),
};
const CALM: Record<string, E[]> = { arcade: [{ at: 300, id: "sol", k: "lead" }], puzzle: [{ at: 300, id: "sol", k: "done" }] };
const said = (e: E, many = false) => (e.k === "lead" ? "took the lead" : e.k === "you" ? "You took the lead" : e.k === "life" ? (many ? "are on their last life" : "is on their last life") : e.k === "mile" ? MILE.text : "finished");
/** Each line's life in the feed: three seconds, or until three newer ones push it off the top. */
const lives = (ev: E[]) => ev.map((e, i) => ({ ...e, end: Math.min(e.at + STAY, ev[i + CAP]?.at ?? Infinity) }));
function Feed({ ev, t }: { ev: E[]; t: number }) {
  const s = small(), h = s ? 23 : 25, L = lives(ev), on = L.filter((e) => t >= e.at && t < e.end + 220);
  return <div className="kf">{on.map((e) => { const y = L.filter((o) => o.at < e.at).reduce((a, o) => a + (t < o.at ? 0 : 1 - io(seg(t, o.end, o.end + 220))), 0), k = out(seg(t, e.at, e.at + 200)), o = 1 - seg(t, e.end, e.end + 220);
    return <div key={e.at} className="kf-l" data-you={e.k === "you" ? "" : undefined} style={{ ...v({ "--c": PC[e.id]! }), height: h - 2, top: y * h - (1 - o) * h * 0.8, opacity: Math.min(k, o), transform: `translateX(${22 * (1 - k)}px)` }}><Disc id={e.id} s={17} />{e.k === "you" ? null : <b>{name(e.id)}</b>}<span>{said(e)}</span></div>; })}</div>;
}
/** A: one line at a time, the one that matters most first, each for at least 0.8 s. The same kind joins up, and a line that has waited 3 s is dropped. */
interface G { at: number; end: number; k: K; ids: [string, number][]; e: E }
const RANK: K[] = ["you", "lead", "life", "mile", "done"];
const groups = (ev: E[]) => { const g: G[] = []; let wait: E[] = []; for (let t = 0; t < 12000; t += 50) { const c = g.at(-1); wait = wait.filter((e) => t - e.at < 3000);
  for (const e of ev.filter((x) => x.at === t)) if (c && t < c.end && c.k === e.k && e.k === "done") { c.ids.unshift([e.id, t]); c.end = t + 2400; } else wait.push(e);
  if (wait.length && (!c || t >= c.at + 800)) { const k = RANK.find((r) => wait.some((e) => e.k === r))!, same = wait.filter((e) => e.k === k), take = k === "lead" ? same.slice(-1) : same; if (c) c.end = Math.min(c.end, t); g.push({ at: t, end: t + 2400, k, ids: take.map((e) => [e.id, t] as [string, number]).reverse(), e: take[0]! }); wait = wait.filter((e) => e.k !== k); } } return g; };
const heard = (g: G, t: number) => g.ids.filter(([, at]) => at <= t).map(([id]) => id);
const place = (t: number) => (t < 300 ? "1st" : t < 3300 ? "2nd" : t < 4900 ? "3rd" : "1st");
function Slot({ ev, t, game }: { ev: E[]; t: number; game: string }) {
  const n = groups(ev).find((g) => t >= g.at && t < g.end), ids = n ? heard(n, t) : [], k = n ? out(seg(t, n.at, n.at + 200)) : 0, o = n ? 1 - seg(t, n.end - 220, n.end) : 0, q = Math.min(k, o), me = n?.k === "you", done = ev.filter((e) => e.k === "done" && e.at <= t);
  const who = ids.length < 3 ? ids.map(name).join(" and ") : `${name(ids[0]!)} and ${ids.length - 1} others`, words = n ? said(n.e, ids.length > 1) : "", len = (me ? 0 : who.length) + words.length + 1;
  return <div className="ln"><div className="ln-i" style={{ opacity: Math.max(0, 1 - 2.4 * q) }}><div className="ln-q">{game === "arcade" ? <><b>{place(t)} of 16</b><FitText as="span">{place(t) === "1st" ? `4 ahead of ${name("omar")}` : `5 behind ${name(t < 3300 ? "sol" : "omar")}`}</FitText></> : <><b>{done.length ? `${done.length} of 15 done` : "Nobody’s finished yet"}</b><span className="ds4">{done.slice(-7).map((e) => <span key={e.id} data-in=""><Disc id={e.id} s={20} /></span>)}</span></>}</div></div>
    {n ? <div className="ln-e" data-you={me ? "" : undefined} style={{ ...v({ "--c": me ? "#F2C14E" : PC[ids[0]!]! }), transform: `translateX(${-26 * (1 - k)}px)`, opacity: q }}><span className="ds3">{ids.slice(0, 3).map((id) => <Disc key={id} id={id} s={22} />)}</span><p className="say" style={{ fontSize: Math.max(11, Math.min(15, (innerWidth - 70 - Math.min(3, ids.length) * 16) / (len * 0.555))) }}>{me ? null : <b>{who}</b>} <span>{words}</span></p><em><Glyph k={n.k === "mile" ? "lead" : n.k} /></em></div> : null}</div>;
}
const RAIL = ["lou", "nate", "finn", "ravi", "tess", "priya", "kit", "jo", "maya", "mar", "bea", "ivy", "kez", "omar", "sol"];
const Strip = ({ t }: { t: number }) => <span className="gh-s">{RAIL.map((id, i) => <i key={id} style={{ left: `${5 + i * 4 + (id === "sol" ? 6 * seg(t, 200, 500) : id === "omar" ? 13 * seg(t, 3200, 3500) : 0)}%`, background: PC[id] }} />)}<u style={{ left: `${58 + 12 * seg(t, 4700, 5000)}%` }} /></span>;
export function Round3(o: F3): ReactNode {
  const t = o.t ?? 3400, pz = o.game === "puzzle", s = small(), feed = o.how === "feed", H = feed ? (s ? 599 : 776) : s ? 569 : 746, ev = (o.calm ? CALM : BUSY)[o.game]!;
  const src = pz ? (feed ? (s ? "flow-me-776" : "flow-a-776") : "flow-me-746") : `brk-me-${feed ? 776 : 746}`;
  return <div className="rd" data-pz={pz ? "" : undefined}><header className="gh"><Ring p={pz ? 0.22 : 0.5 - t / 180000} type={pz ? "flow" : "breaker"} /><div className="gh-l"><div className="gh-n"><FitText as="b">{pz ? "Chroma Lines" : "Breaker"}</FitText>{pz ? null : <Strip t={t} />}</div></div>{pz ? feed ? <span className="gh-p">{`${ev.filter((e) => e.at <= t).length} of 15 done`}</span> : null : <b className="gh-v">{mine(t)}</b>}<span className="gh-m"><svg width="20" height="20" viewBox="0 0 20 20" fill="#C3CDEB" aria-hidden="true"><circle cx="10" cy="4" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="10" cy="16" r="1.7" /></svg></span></header>
    {feed ? null : <Slot ev={ev} t={t} game={o.game} />}<div className="rd-a" style={{ height: H }}><Rec id={src} ms={pz ? Math.max(1000, t) : t} />{feed ? <Feed ev={ev} t={t} /> : null}</div></div>;
}
void mix;

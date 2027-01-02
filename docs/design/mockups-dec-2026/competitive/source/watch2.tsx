/**
 * Watching live, round 2: A's score board round the player's own screen. 1 one big screen with the other live beside it, 2 both side by side
 * (a room: a wall of four), 3 the player's whole screen and nothing else. The games are real runs replayed on the app's own play screen, and the
 * scores round them are those runs' own scores at that moment.
 */
import type { CSSProperties, ReactNode } from "react";
import { Disc, Eye, FitText, Icon, Live, Name, PC, name } from "./kit";
import { io, seg } from "./search";
import { Board, Rec, live, small } from "./rec";
export const v = (o: Record<string, string | number>) => o as CSSProperties;
export interface WP { v: 1 | 2 | 3; kind: "ranked" | "puzzle" | "room"; on?: string; t?: number; /** ms at which the watcher switches, and to whom. */ sw?: number; to?: string; sheet?: boolean; done?: boolean }
export const A = "maya", B = "priya", RUN: Record<string, string> = { maya: "breaker-average-3", priya: "breaker-great-3", sol: "racing-great-3", kez: "racing-average-3", bea: "racing-good-3", jo: "racing-good-11" };
export const REC: Record<string, string> = { maya: "brk-a", priya: "brk-b", sol: "rac-sol", kez: "rac-kez", bea: "rac-bea", jo: "rac-jo" };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
const share = (id: string) => (id === A ? 9 : 91); // 1 and 10 of 11 pairs, as their boards show
export const Bk = () => <span className="w2-x"><Icon name="back" size={22} /></span>;
export const Hd = ({ title, sub }: { title: string; sub: string }) => <header className="w2-h"><Bk /><div><b>{title}</b><FitText as="span">{sub}</FitText></div><Live /></header>;
export const val = (id: string, k: string, t: number) => (k === "puzzle" ? `${share(id)}%` : String(live(RUN[id]!, t).score));
export const num = (id: string, k: string, t: number) => (k === "puzzle" ? share(id) : live(RUN[id]!, t).score);
export const ahead = (k: string, t: number) => { const a = num(A, k, t), b = num(B, k, t); return a === b ? "Level" : `${name(a > b ? A : B)} ${k === "puzzle" ? "is further on" : `leads by ${Math.abs(a - b)}`}`; };
export const Tug = ({ k, t }: { k: string; t: number }) => { const a = num(A, k, t), b = num(B, k, t); return <div className="w2-tug"><i style={{ width: `${50 + Math.max(-38, Math.min(38, (a - b) * (k === "puzzle" ? 1 : 3)))}%` }} /><u /></div>; };
/** The lead so far, from the two runs' own scores. */
export const Lead = ({ t, w = 230, h = 40 }: { t: number; w?: number; h?: number }) => { const N = 44, end = 1500 + t * 0.06, d = Array.from({ length: N + 1 }, (_, i) => { const tick = (end * i) / N; return live(RUN[A]!, 0, tick).score - live(RUN[B]!, 0, tick).score; }), m = Math.max(4, ...d.map(Math.abs)), X = (i: number) => (i / N) * w * 0.9, Y = (q: number) => h / 2 - (q / m) * (h / 2 - 4), p = `M0 ${h / 2} ${d.map((q, i) => `L${X(i).toFixed(1)} ${Y(q).toFixed(1)}`).join(" ")} L${X(N)} ${h / 2}Z`; return <svg className="w2-ld" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="The lead through the game"><defs><clipPath id="u2"><rect width={w} height={h / 2} /></clipPath><clipPath id="d2"><rect y={h / 2} width={w} height={h / 2} /></clipPath></defs><path d={p} fill="var(--a)" clipPath="url(#u2)" /><path d={p} fill="var(--b)" clipPath="url(#d2)" /><line x2={w} y1={h / 2} y2={h / 2} stroke="#8FA0CF" strokeWidth="1.5" /><circle cx={X(N)} cy={Y(d[N]!)} r="4.5" fill="#fff" /></svg>; };
export const Shot = ({ id, k, t, h, w, H }: { id: string; k: string; t: number; h: number; w?: number; H?: number }) => (k === "puzzle" ? <Board id={`flow-${id === A ? "a" : "b"}-776`} ms={t} w={w ?? innerWidth} h={H!} /> : <Rec id={`${REC[id]}-${h}`} ms={t} />);
/** Where a tap or a swipe lands, in the clips. */
export const Tap = ({ t, sw, x, y }: { t: number; sw?: number | undefined; x: string; y: number }) => { if (!sw) return null; const k = seg(t, sw - 420, sw - 60), o = Math.min(seg(t, sw - 420, sw - 260), 1 - seg(t, sw + 40, sw + 260)); return o > 0 ? <i className="w2-tap" style={{ left: x, top: y, opacity: o, transform: `translate(-50%,-50%) scale(${1.5 - 0.5 * k})` }} /> : null; };

function Ranked1({ kind: k, on = A, t = 5000, sw, to }: WP) {
  const s = small(), me = sw && t >= sw ? to! : on, other = me === A ? B : A, q = sw && t >= sw ? io(seg(t, sw, sw + 320)) : 1, H = s ? 443 : 596;
  return <div className="w2" style={v({ "--a": PC[A]!, "--b": PC[B]! })}><Hd title="Rated match" sub={`Game 2 of 3, ${k === "puzzle" ? "Chroma Lines" : "Breaker"}`} />
    <div className="w2-bug">{[A, B].map((id) => { const o = id === A ? B : A; return <div key={id} style={v({ "--c": PC[id]! })} data-on={id === me ? "" : undefined} data-up={num(id, k, t) > num(o, k, t) ? "" : undefined}><Disc id={id} s={s ? 26 : 30} /><Name id={id} />{id === me ? <span className="eye"><Eye s={18} /></span> : <span />}<i>{id === A ? 1 : 0}</i><strong>{val(id, k, t)}</strong></div>; })}</div>
    <div className="w2-ar" style={{ height: H, ...v({ "--c": PC[me]! }) }}><div style={{ opacity: 0.25 + 0.75 * q, transform: `scale(${0.9 + 0.1 * q})`, transformOrigin: "14% 100%" }}><Shot id={me} k={k} t={t} h={596} H={H} /></div></div>
    <div className="w2-dk"><div className="mini" style={{ ...v({ "--c": PC[other]! }), opacity: 0.2 + 0.8 * q }}>{k === "puzzle" ? <Rec id={`flow-${other === A ? "a" : "b"}-776`} ms={t} style={{ objectFit: "cover" }} /> : <Shot id={other} k={k} t={t} h={596} />}</div><div><div className="l1"><FitText as="b">{ahead(k, t)}</FitText><em>{clock(65 - t / 1000)}</em></div>{k === "puzzle" ? <><Tug k={k} t={t} /><small>Share solved</small></> : s ? <Tug k={k} t={t} /> : <Lead t={t} />}<FitText as="small">{`Tap to watch ${name(other)}`}</FitText></div></div>
    <Tap t={t} sw={sw} x="42px" y={innerHeight - 50} /></div>;
}
const LOG = (k: string, t: number): [string, string, string][] => k === "puzzle" ? [["1:04", B, "has one pair left"], ["1:21", B, "past halfway"]] : ([[4700, A, "lost a life"], [4100, B, "took the lead"], [1400, A, "took the lead"], [-1300, B, "took the lead"]] as [number, string, string][]).filter(([m]) => m <= t).map(([m, id, w]) => [clock(65 - m / 1000), id, w]);
function Ranked2({ kind: k, t = 5000 }: WP) {
  const s = small(), H = s ? 292 : 372, W = (innerWidth - 6) / 2;
  return <div className="w2 two" style={v({ "--a": PC[A]!, "--b": PC[B]! })}><Hd title="Rated match" sub={`Game 2 of 3, ${k === "puzzle" ? "Chroma Lines" : "Breaker"}`} />
    <div className="sbs">{[A, B].map((id) => { const up = num(id, k, t) > num(id === A ? B : A, k, t); return <div key={id} style={v({ "--c": PC[id]! })} data-up={up ? "" : undefined}><div className="sb-h"><Disc id={id} s={26} /><Name id={id} /></div><div className="sb-n"><strong>{val(id, k, t)}</strong><span className="pips"><i data-on={id === A ? "" : undefined} /><i /></span></div><div className="sb-s" style={{ height: H }}>{k === "puzzle" ? <Board id={`flow-${id === A ? "a" : "b"}-776`} ms={t} w={W} h={H} /> : <Rec id={`${REC[id]}-776`} ms={t} />}</div></div>; })}</div>
    <div className="pn w2-tg"><div className="l1"><FitText as="b">{ahead(k, t)}</FitText><em>{clock(65 - t / 1000)}</em></div><Tug k={k} t={t} />{k === "puzzle" || s ? null : <Lead t={t} w={330} h={64} />}</div>
    <div className="pn log">{LOG(k, t).slice(0, s ? 1 : k === "puzzle" ? 2 : 3).map(([c, id, w], i) => <div key={i}><time>{c}</time><span><b>{name(id)}</b> {w}</span><Disc id={id} s={24} /></div>)}</div><div className="pn log g1"><div><b>Game 1</b><FitText as="span">{`${name(A)} won`}</FitText><b>164–151</b></div></div></div>;
}
function Ranked3({ kind: k, on = A, t = 5000, sw, to }: WP) {
  const s = small(), q = sw ? io(seg(t, sw, sw + 340)) : 1, me = sw && t >= sw + 170 ? to! : on, H = s ? 599 : 776, d = Math.max(-34, Math.min(34, (num(A, k, t) - num(B, k, t)) * (k === "puzzle" ? 1 : 3)));
  const pane = (id: string, x: number) => <div key={id} style={{ position: "absolute", inset: 0, transform: `translateX(${x}%)` }}>{k === "puzzle" ? <Rec id={`flow-${id === A ? "a" : "b"}-776`} ms={t} style={{ objectFit: "cover" }} /> : <Rec id={`${REC[id]}-776`} ms={t} />}</div>;
  return <div className="w2 full" style={v({ "--a": PC[A]!, "--b": PC[B]!, "--m": `${50 + d}%` })}><header className="f-h"><Bk />{[A, B].map((id) => <div key={id} style={v({ "--c": PC[id]! })} data-on={id === me ? "" : undefined} data-up={num(id, k, t) > num(id === A ? B : A, k, t) ? "" : undefined}><Disc id={id} s={30} /><div><Name id={id} /><strong>{val(id, k, t)}</strong></div></div>)}</header><i className="f-b"><u /></i>
    <div className="f-a" style={{ height: H }}>{sw && t >= sw ? [pane(on, (to === B ? -100 : 100) * q), q < 1 || true ? pane(to!, (to === B ? 100 : -100) * (1 - q)) : null] : pane(on, 0)}</div><div className="f-d">{[A, B].map((id) => <i key={id} data-on={id === me ? "" : undefined} />)}</div>
    <Tap t={t} sw={sw} x={to === B ? "75%" : "30%"} y={26} /></div>;
}

/* ---- a room of eight, round 4 of 6 */
const BASE: Record<string, number> = { sol: 498, kez: 511, bea: 493, jo: 487, maya: 480, kit: 441, finn: 440, priya: 402 }, AS: Record<string, [string, number]> = { maya: ["bea", 0.86], kit: ["jo", 0.95], finn: ["kez", 0.8], priya: ["sol", 0.78] };
const pts = (id: string, t: number) => (AS[id] ? Math.round(live(RUN[AS[id]![0]]!, t).score * AS[id]![1]) : live(RUN[id]!, t).score);
export const table = (t: number) => Object.keys(BASE).map((id) => ({ id, s: BASE[id]! + pts(id, t), l: pts(id, t) })).sort((a, b) => b.s - a.s);
const ord = (i: number) => ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][i]!;
export const gap = (rows: ReturnType<typeof table>, i: number) => (i === 0 ? `${rows[0]!.s - rows[1]!.s} ahead` : `${rows[i - 1]!.s - rows[i]!.s} behind ${name(rows[i - 1]!.id)}`);
export const Chips = ({ rows, on }: { rows: ReturnType<typeof table>; on: string }) => <div className="w2-ch">{rows.map((r, i) => <div key={r.id} style={v({ "--c": PC[r.id]! })} data-on={r.id === on ? "" : undefined}><i>{i + 1}</i><Disc id={r.id} s={34} /><b>{r.s}</b></div>)}</div>;
export const Sub = "Round 4 of 6, Apex";
function Room1({ on = "sol", t = 4000, sw, to, done }: WP) {
  const s = small(), me = sw && t >= sw ? to! : on, q = sw ? io(seg(t, sw, sw + 340)) : 1, rows = table(t), i = rows.findIndex((r) => r.id === me), H = s ? 495 : 648, at = rows.findIndex((r) => r.id === to);
  return <div className="w2 rm"><Hd title="Room BOLT" sub={Sub} /><div className="w2-now" style={v({ "--c": PC[me]! })}><i>{i + 1}</i><Disc id={me} s={s ? 28 : 32} /><div><Name id={me} /><FitText as="small">{gap(rows, i)}</FitText></div><strong>{rows[i]!.s}</strong></div>
    <div className="w2-ar" style={{ height: H, ...v({ "--c": PC[me]! }) }}>{sw && q < 1 ? <div style={{ position: "absolute", inset: 0, transform: `translateX(${-100 * q}%)` }}><Rec id={`${REC[on]}-648`} ms={t} /></div> : null}<div style={{ position: "absolute", inset: 0, transform: `translateX(${sw && t >= sw ? 100 * (1 - q) : 0}%)`, filter: done ? "brightness(.4) saturate(.6)" : undefined }}><Rec id={`${REC[me]}-648`} ms={t} /></div>
      {done ? <div className="pn w2-dn"><Disc id="sol" s={64} /><h2>{name("sol")} has finished</h2><p>Their score comes with the round’s results.</p><div><Disc id="kez" s={28} /><b>Moving to {name("kez")}</b><em>3</em></div></div> : null}</div>
    <Chips rows={rows} on={me} /><Tap t={t} sw={sw} x={`${8 + (at + 0.5) * ((innerWidth - 16) / 8)}px`} y={innerHeight - 48} /></div>;
}
function Room2({ t = 4000 }: WP) {
  const s = small(), rows = table(t), H = s ? 236 : 312;
  return <div className="w2 wal"><Hd title="Room BOLT" sub={Sub} /><div className="wall4">{["sol", "kez", "bea", "jo"].map((id) => ({ id, i: rows.findIndex((r) => r.id === id) })).sort((a, b) => a.i - b.i).map(({ id, i }) => <div key={id} style={v({ "--c": PC[id]! })} data-first={i === 0 ? "" : undefined}><div className="wl-h"><i>{i + 1}</i><Name id={id} /><b>{rows[i]!.s}</b></div><div style={{ height: H }}><Rec id={`${REC[id]}-648`} ms={t} style={{ objectFit: "cover" }} /></div></div>)}</div>
    <div className="wl-r">{rows.map((r, i) => ({ ...r, i })).filter((r) => AS[r.id]).map((r) => <div key={r.id} style={v({ "--c": PC[r.id]! })}><i>{r.i + 1}</i><Disc id={r.id} s={28} /><b>{r.s}</b></div>)}</div></div>;
}
function Room3({ on = "sol", t = 4000, sw, to, sheet }: WP) {
  const s = small(), q = sw ? io(seg(t, sw, sw + 340)) : 1, me = sw && t >= sw + 170 ? to! : on, rows = table(t), i = rows.findIndex((r) => r.id === me), H = s ? 599 : 776;
  return <div className="w2 full rm3"><header className="f-r" style={v({ "--c": PC[me]! })}><Bk /><i>{i + 1}</i><Disc id={me} s={34} /><div><Name id={me} /><FitText as="small">{gap(rows, i)}</FitText></div><strong>{rows[i]!.s}</strong></header>
    <div className="f-a" style={{ height: H }}><div style={{ position: "absolute", inset: 0, transform: `translateX(${sw && t >= sw ? -100 * q : 0}%)` }}><Rec id={`${REC[on]}-776`} ms={t} /></div>{sw && t >= sw ? <div style={{ position: "absolute", inset: 0, transform: `translateX(${100 * (1 - q)}%)` }}><Rec id={`${REC[to!]}-776`} ms={t} /></div> : null}</div>
    <div className="f-d">{rows.map((r) => <i key={r.id} data-on={r.id === me ? "" : undefined} />)}</div>
    {sheet ? <div className="f-s"><span className="grab" /><div className="f-sh"><b>Standings</b><span>{Sub}</span></div>{rows.map((r, j) => <div className="rk" key={r.id} data-first={j === 0 ? "" : undefined} style={v({ "--c": PC[r.id]!, "--w": `${(r.s / (rows[0]!.s * 1.04)) * 100}%` })}><i>{j + 1}</i><span className="disc-s"><Disc id={r.id} s={32} /></span><Name id={r.id} />{r.id === me ? <span className="eye"><Eye s={18} /></span> : <span />}<b className="t">{r.s}</b></div>)}</div> : null}
    {sw ? <Tap t={t} sw={sw} x={`${70 - 40 * seg(t, sw - 300, sw + 120)}%`} y={innerHeight * 0.6} /> : null}</div>;
}
export const Watch = (o: WP): ReactNode => (o.kind === "room" ? (o.v === 1 ? <Room1 {...o} /> : o.v === 2 ? <Room2 {...o} /> : <Room3 {...o} />) : o.v === 1 ? <Ranked1 {...o} /> : o.v === 2 ? <Ranked2 {...o} /> : <Ranked3 {...o} />);

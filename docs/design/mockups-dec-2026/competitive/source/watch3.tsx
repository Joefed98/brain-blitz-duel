/**
 * Watching live, round 3: A and C put together. D "Live tabs" is C's big game under two plain named tabs (Codex's bar, Joe's pick) and A's momentum bar. E "Opens up"
 * starts as A's broadcast and one tap clears everything away to C's full screen.
 */
import type { CSSProperties, ReactNode } from "react";
import { Disc, Eye, FitText, Name, PC, name } from "./kit";
import { io, mix, seg } from "./search";
import { Board, Rec, small } from "./rec";
import { A, B, Bk, Chips, Hd, Lead, REC, Sub, Tap, Tug, ahead, clock, gap, num, table, v, val } from "./watch2";
export interface W3 { v: "D" | "E"; kind: "ranked" | "puzzle" | "room"; on?: string; t?: number; sw?: number; to?: string; /** ms at which the watcher taps the game to clear the screen; `full` starts that way. */ op?: number; full?: boolean; /** ms at which the standings are pulled up. */ sh?: number }
const fl = (id: string) => `flow-${id === A ? "a" : "b"}-776`;
const Game = ({ id, k, t, h, H }: { id: string; k: string; t: number; h: number; H: number }) => (k === "puzzle" ? <Board id={fl(id)} ms={t} w={innerWidth} h={H} top={small() ? 72 : 2} /> : <Rec id={`${REC[id]}-${h}`} ms={t} />);
/** The player on screen, and the one sliding in over them. */
function Panes({ t, sw, on, to, back, draw }: { t: number; sw?: number | undefined; on: string; to?: string | undefined; back?: boolean; draw: (id: string) => ReactNode }) {
  const q = sw && t >= sw ? io(seg(t, sw, sw + 340)) : 0, d = back ? -1 : 1, p = (id: string, x: number) => <div key={id} style={{ position: "absolute", inset: 0, transform: `translateX(${x}%)` }}>{draw(id)}</div>;
  return <>{q < 1 ? p(on, -100 * d * q) : null}{q > 0 ? p(to!, 100 * d * (1 - q)) : null}</>;
}
const Swipe = ({ t, sw }: { t: number; sw?: number | undefined }) => (sw ? <Tap t={t} sw={sw} x={`${72 - 44 * seg(t, sw - 300, sw + 120)}%`} y={innerHeight * 0.62} /> : null);
const vars = (k: string, t: number) => v({ "--a": PC[A]!, "--b": PC[B]!, "--m": `${50 + Math.max(-34, Math.min(34, (num(A, k, t) - num(B, k, t)) * (k === "puzzle" ? 1 : 3)))}%` });
const up = (id: string, k: string, t: number) => (num(id, k, t) > num(id === A ? B : A, k, t) ? "" : undefined);

function TabsRanked({ kind: k, on = A, t = 3000, sw, to }: W3) {
  const s = small(), me = sw && t >= sw + 170 ? to! : on, H = s ? 563 : 716;
  return <div className="w2 tb3" style={vars(k, t)}><header className="tb-h"><Bk />{[A, B].map((id) => { const w = id === me; return <div key={id} style={v({ "--c": PC[id]! })} data-on={w ? "" : undefined} data-up={up(id, k, t)}>
      <Name id={id} /><p><strong>{val(id, k, t)}</strong><span>{w ? "Watching" : "Switch"}</span></p></div>; })}</header>
    <div className="tb-l"><b>LIVE</b><FitText as="span">{`${k === "puzzle" ? "Chroma Lines" : "Breaker"}, game 2 of 3`}</FitText><em>{clock(65 - t / 1000)}</em></div><i className="f-b"><u /></i>
    <div className="f-a" style={{ height: H }}><Panes t={t} sw={sw} on={on} to={to} back={to === A} draw={(id) => <Game id={id} k={k} t={t} h={716} H={H} />} /></div><div className="f-d">{[A, B].map((id) => <i key={id} data-on={id === me ? "" : undefined} />)}</div><Swipe t={t} sw={sw} /></div>;
}
const TabRoom = ({ t, me }: { t: number; me: string }) => { const rows = table(t), i = rows.findIndex((r) => r.id === me); return <header className="tb-r" style={v({ "--c": PC[me]! })}><Bk /><div><Name id={me} /><strong>{rows[i]!.s}</strong></div><div><span>Watching</span><FitText as="small">{`${["1st", "2nd", "3rd"][i] ?? `${i + 1}th`}, ${gap(rows, i)}`}</FitText></div></header>; };
const RoomBar = ({ t, me }: { t: number; me: string }) => { const rows = table(t), i = rows.findIndex((r) => r.id === me); return <header className="f-r" style={v({ "--c": PC[me]! })}><Bk /><i>{i + 1}</i><Disc id={me} s={34} /><div><Name id={me} /><FitText as="small">{gap(rows, i)}</FitText></div><strong>{rows[i]!.s}</strong></header>; };
function TabsRoom({ on = "sol", t = 3000, sw, to }: W3) {
  const s = small(), me = sw && t >= sw + 170 ? to! : on, rows = table(t);
  return <div className="w2 rm tr3"><TabRoom t={t} me={me} /><div className="f-a" style={{ height: s ? 563 : 716 }}><Panes t={t} sw={sw} on={on} to={to} back draw={(id) => <Rec id={`${REC[id]}-716`} ms={t} />} /></div><Chips rows={rows} on={me} /><Tap t={t} sw={sw} x={`${8 + (rows.findIndex((r) => r.id === to) + 0.5) * ((innerWidth - 16) / 8)}px`} y={innerHeight - 40} /></div>;
}
/** E: q runs from the broadcast (0) to the bare game (1). */
const openAt = (t: number, op?: number, full?: boolean) => (full ? 1 : op && t >= op ? io(seg(t, op, op + 360)) : 0);
const Grow = ({ q, top, H, draw, dots, c }: { q: number; top: number; H: number; draw: (h: "in" | "full") => ReactNode; dots: ReactNode; c: string }) => { const s = small(); return <><div className="gr" style={{ top: mix(top, 52, q), height: mix(H, s ? 599 : 776, q), ...v({ "--c": c, "--k": 1 - q }) }}>{q < 1 ? <div>{draw("in")}</div> : null}{q > 0 ? <div style={{ opacity: q }}>{draw("full")}</div> : null}</div><div className="f-d gd" style={{ opacity: q }}>{dots}</div></>; };
function OpenRanked({ kind: k, on = A, t = 3000, sw, to, op, full }: W3) {
  const s = small(), me = sw && t >= sw + 170 ? to! : on, other = me === A ? B : A, q = openAt(t, op, full), top = s ? 124 : 132, H = s ? 443 : 596;
  return <div className="w2" style={vars(k, t)}>
    <div className="gt" style={{ opacity: 1 - q, transform: `translateY(${-50 * q}px)` }}><Hd title="Rated match" sub={`Game 2 of 3, ${k === "puzzle" ? "Chroma Lines" : "Breaker"}`} /><div className="w2-bug">{[A, B].map((id) => <div key={id} style={v({ "--c": PC[id]! })} data-on={id === me ? "" : undefined} data-up={up(id, k, t)}><Disc id={id} s={s ? 26 : 30} /><Name id={id} />{id === me ? <span className="eye"><Eye s={18} /></span> : <span />}<i>{id === A ? 1 : 0}</i><strong>{val(id, k, t)}</strong></div>)}</div></div>
    <div className="gt" style={{ opacity: q }}><header className="f-h"><Bk />{[A, B].map((id) => <div key={id} style={v({ "--c": PC[id]! })} data-on={id === me ? "" : undefined} data-up={up(id, k, t)}><Disc id={id} s={30} /><div><Name id={id} /><strong>{val(id, k, t)}</strong></div></div>)}</header><i className="f-b"><u /></i></div>
    <Grow q={q} top={top} H={H} c={PC[me]!} dots={[A, B].map((id) => <i key={id} data-on={id === me ? "" : undefined} />)} draw={(h) => <Panes t={t} sw={sw} on={on} to={to} back={to === A} draw={(id) => k === "puzzle" ? h === "in" ? <Board id={fl(id)} ms={t} w={innerWidth} h={H} /> : <Rec id={fl(id)} ms={t} style={{ objectFit: "cover" }} /> : <Rec id={`${REC[id]}-${h === "in" ? 596 : 776}`} ms={t} />} />} />
    <div className="w2-dk gb" style={{ top: top + H, transform: `translateY(${130 * q}px)` }}><div className="mini" style={v({ "--c": PC[other]! })}>{k === "puzzle" ? <Rec id={fl(other)} ms={t} style={{ objectFit: "cover" }} /> : <Rec id={`${REC[other]}-596`} ms={t} />}</div><div><div className="l1"><FitText as="b">{ahead(k, t)}</FitText><em>{clock(65 - t / 1000)}</em></div>{k === "puzzle" || s ? <Tug k={k} t={t} /> : <Lead t={t} />}<FitText as="small">{k === "puzzle" ? "Share solved. Tap the game for full screen" : "Tap the game for full screen"}</FitText></div></div>
    {op ? <Tap t={t} sw={op} x="50%" y={innerHeight * 0.5} /> : null}<Swipe t={t} sw={sw} /></div>;
}
function OpenRoom({ on = "sol", t = 3000, sw, to, op, full, sh }: W3) {
  const s = small(), me = sw && t >= sw + 170 ? to! : on, q = openAt(t, op, full), rows = table(t), i = rows.findIndex((r) => r.id === me), top = s ? 88 : 96, H = s ? 495 : 648, p = sh === undefined ? 0 : io(seg(t, sh, sh + 380));
  return <div className="w2 rm">
    <div className="gt" style={{ opacity: 1 - q, transform: `translateY(${-50 * q}px)` }}><Hd title="Room BOLT" sub={Sub} /><div className="w2-now" style={v({ "--c": PC[me]! })}><i>{i + 1}</i><Disc id={me} s={s ? 28 : 32} /><div><Name id={me} /><FitText as="small">{gap(rows, i)}</FitText></div><strong>{rows[i]!.s}</strong></div></div>
    <div className="gt" style={{ opacity: q }}><RoomBar t={t} me={me} /></div>
    <Grow q={q} top={top} H={H} c={PC[me]!} dots={rows.map((r) => <i key={r.id} data-on={r.id === me ? "" : undefined} />)} draw={(h) => <Panes t={t} sw={sw} on={on} to={to} back draw={(id) => <Rec id={`${REC[id]}-${h === "in" ? 648 : 776}`} ms={t} />} />} />
    <div className="gb ch" style={{ top: top + H, transform: `translateY(${110 * q}px)` }}><Chips rows={rows} on={me} /></div>
    {op ? <Tap t={t} sw={op} x="50%" y={innerHeight * 0.45} /> : null}<Swipe t={t} sw={sw} />
    {p > 0 ? <div className="f-s" style={{ transform: `translateY(${100 * (1 - p)}%)` }}><span className="grab" /><div className="f-sh"><b>Standings</b><span>{Sub}</span></div>{rows.map((r, j) => <div className="rk" key={r.id} data-first={j === 0 ? "" : undefined} style={v({ "--c": PC[r.id]!, "--w": `${(r.s / (rows[0]!.s * 1.04)) * 100}%` })}><i>{j + 1}</i><span className="disc-s"><Disc id={r.id} s={32} /></span><Name id={r.id} />{r.id === me ? <span className="eye"><Eye s={18} /></span> : <span />}<b className="t">{r.s}</b></div>)}</div> : null}</div>;
}
export const Watch3 = (o: W3): ReactNode => (o.v === "D" ? (o.kind === "room" ? <TabsRoom {...o} /> : <TabsRanked {...o} />) : o.kind === "room" ? <OpenRoom {...o} /> : <OpenRanked {...o} />);
void name; void ({} as CSSProperties);

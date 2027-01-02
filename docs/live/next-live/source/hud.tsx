/** The pieces a live match adds to a play screen. */
import type { ReactNode } from "react";
import { Ball, Mini, Piece, Rail, Well, wellSize, Gauge } from "./fields";
import { Disc, FitText, Icon, Name, Ring, timeInk } from "./kit";
import { GameMotif } from "@/design/components/GameMotif";
import type { BlockzoneLiveState } from "@/lib/live/games/blockzone/game";
import { drawPoolTray } from "@/lib/arcade/poolV9.renderer";
import type { PoolState } from "@/lib/arcade/pool";
import { Canvas } from "./fields";

export interface BugProps { a: ReactNode; b: ReactNode; left: number | null; full: number; pips?: [number, number, number]; subs?: [ReactNode, ReactNode]; on?: 0 | 1; away?: number | null; shot?: boolean; stack?: boolean; small?: string; word?: string; hot?: 0 | 1; flash?: 0 | 1 }
/** Direction A's header: the match between the two of you. The same 52 px as the signed header, so no play area is lost. */
export function Bug(p: BugProps) {
  const ink = p.left === null ? "var(--jz-red)" : p.shot ? (p.left <= 3 ? "#E5484D" : p.on ? "var(--them)" : "var(--you)") : timeInk(p.left, p.full);
  const Pips = ({ n, of, s }: { n: number; of: number; s: string }) => <span className={`pips ${s}`}>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < n ? "" : undefined} />)}</span>;
  return (
    <header className="bug" data-on={p.on ?? "both"} data-away={p.away != null ? "" : undefined} data-stack={p.stack ? "" : undefined}>
      <div className="bug-s you" data-flash={p.flash === 0 ? "" : undefined}>
        <Disc id="me" s={34} ring="var(--you)" />
        <span className="bug-n"><Name id="me" />{p.pips ? <Pips n={p.pips[0]} of={p.pips[2]} s="a" /> : <small>{p.subs?.[0]}</small>}</span>
        <b className="bug-sc">{p.a}</b>
      </div>
      <Ring s={46} left={p.left ?? 1} full={p.left === null ? 1 : p.full} ink={ink}>
        {p.left === null ? <span className="bug-x"><b>+{p.word}</b></span> : <span className="bug-c" data-last={p.left <= (p.shot ? 3 : 10) ? "" : undefined}><b>{p.left}</b>{p.small ? <small>{p.small}</small> : null}</span>}
      </Ring>
      <div className="bug-s them" data-flash={p.flash === 1 ? "" : undefined}>
        <b className="bug-sc">{p.b}</b>
        <span className="bug-n"><Name id="mar" />{p.away != null ? <small className="gone">Quiet, {p.away} s</small> : p.pips ? <Pips n={p.pips[1]} of={p.pips[2]} s="b" /> : <small>{p.subs?.[1]}</small>}</span>
        <Disc id="mar" s={34} ring={p.away != null ? "#66708C" : "var(--them)"} dim={p.away != null} />
      </div>
      <span className="bug-m"><Icon name="more" size={24} /></span>
    </header>
  );
}
/** Direction B's header: the signed one, with both scores in its score place. */
export const Signed = ({ type, name, score, left, full }: { type: string; name: string; score: ReactNode; left: number; full: number }) => (
  <header className="sg"><Ring s={46} left={left} full={full} ink={timeInk(left, full)}><GameMotif type={type as never} size={28 as never} /></Ring><h1>{name}</h1><b>{score}</b><span className="bug-m"><Icon name="more" size={24} /></span></header>
);
/** The one line a match speaks on. Always the same place; empty when there is nothing to say. */
export const Say = ({ children, tone = "info", top = 60, icon, sub, wide }: { children: ReactNode; tone?: "info" | "you" | "them" | "alert" | "grey"; top?: number; icon?: ReactNode; sub?: ReactNode; wide?: boolean }) => (
  <div className="say" data-tone={tone} style={{ top }} data-wide={wide ? "" : undefined}><div className="say-in">{icon}<span><b>{children}</b>{sub ? <small>{sub}</small> : null}</span></div></div>
);
/** The rival's plate on the field, at their own end (direction B). */
export const Plate = ({ style, children, away }: { style?: object; children?: ReactNode; away?: boolean }) => <div className="plate" data-away={away ? "" : undefined} style={style}><Disc id="mar" s={30} dim={away} ring={away ? "#66708C" : "var(--them)"} /><Name id="mar" />{children}</div>;

/** Blockzone versus on a phone: their well in small, what is coming, and your own well. */
export function Block({ s, away, dark, cell = 30, dead, children, sky, k, noPieces }: { s: BlockzoneLiveState; away?: number | null; dark?: boolean; cell?: number; dead?: 0 | 1; children?: ReactNode; sky?: ReactNode; k?: string; noPieces?: boolean }) {
  const [me, them] = s.seats, z = wellSize(cell), wellY = 844 - z.h - 8, railX = Math.round((390 - 24 - 8 - z.w) / 2), wellX = railX + 32;
  return (
    <div className="bz" style={{ top: 0 }}>
      <div className="bz-hold" style={{ left: railX, top: 64 }}>{noPieces ? null : <Piece shape={me.well.hold} size={11} w={60} h={40} />}</div>
      <span className="bz-lab" style={{ left: railX, top: 108, width: 62 }}>Hold</span>
      <div className="bz-next" style={{ left: railX + 78, top: 64 }}>{noPieces ? null : me.well.queue.slice(0, 3).map((q, i) => <Piece key={i} shape={q} size={i ? 9 : 12} w={i ? 44 : 56} h={40} />)}</div>
      <span className="bz-lab" style={{ left: railX + 78, top: 108, width: 144 }}>Next</span>
      {sky ?? <div className="bz-them" style={{ right: 390 - wellX - z.w, top: 60, opacity: dark ? 0.35 : 1 }}><Rail waiting={them.waiting} tick={s.tick} cell={6.1} w={7} ink="#22E4FF" /><Mini well={them.well} cell={6.1} dead={away != null || dead === 1} ink={away != null ? "#66708C" : "#FF8657"} /></div>}
      <div style={{ position: "absolute", left: railX, top: wellY }}><Rail waiting={me.waiting} tick={s.tick} cell={z.s} w={24} /></div>
      <div style={{ position: "absolute", left: wellX, top: wellY }}>{noPieces ? <div className="empty" style={{ width: z.w, height: z.h, backgroundSize: `${z.s}px ${z.s}px, ${z.s}px ${z.s}px, auto` }} /> : <Well well={me.well} cell={cell} dead={dead === 0} k={k} />}</div>
      {children}
    </div>
  );
}
export const blockBox = (cell = 30) => { const z = wellSize(cell), railX = Math.round((390 - 24 - 8 - z.w) / 2); return { s: z.s, x: railX + 32, y: 844 - z.h - 8, w: z.w, h: z.h, railX, mini: { x: railX + 32 + z.w - 65, y: 62, w: 61, h: 122 } }; };

/** Cue Ball's own tray. The rival's turn: their gauge moves, yours rests. */
export const Tray = ({ s, theirs, power = 0, need }: { s: PoolState; theirs?: boolean; power?: number; need?: ReactNode }) => (
  <footer className="tray" data-theirs={theirs ? "" : undefined}>
    <Canvas w={186} h={30} k={`${s.tick}${theirs}`} draw={(c) => drawPoolTray(c, 186, 30, theirs ? { ...s, set: 1 - (s.set ?? 0) } as PoolState : s)} />
    <Gauge w={92} h={30} power={power} />
    {theirs ? <span className="tray-t"><Disc id="mar" s={40} ring="var(--them)" /></span> : <span className="tip"><i /></span>}
    {need}
  </footer>
);
export const Pots = ({ n, on, down }: { n: number; on: boolean; down?: boolean }) => <span className="pots">{Array.from({ length: 4 }, (_, i) => <i key={i} data-on={i < n ? "" : undefined} />)}<em data-on={on ? "" : undefined} data-down={down ? "" : undefined} /></span>;
export { Ball, FitText };

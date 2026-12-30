/** Round 2: one header for each game. The same place and height as Practice's (52 px), the same order (you, the clock, them), and only that game's own facts. */
import type { ReactNode } from "react";
import { cueBallDown } from "@/lib/live/games/cueball/game";
import { poolBallColour } from "@/lib/arcade/pool.renderer";
import { Disc, Icon, Name, Ring, timeInk } from "./kit";
import { coming, stackOf } from "./fields2";
import { blockAt, cueAt, curlAt, puckAt, rallyAt, run } from "./play";
const cl = (n: number) => Math.max(0, Math.ceil(n)), mmss = (n: number) => `${Math.floor(cl(n) / 60)}:${String(cl(n) % 60).padStart(2, "0")}`;
export interface HeadOpts { away?: number; flash?: 0 | 1; zero?: boolean; left?: number; /** Their side unlit while they connect. */ wait?: boolean; clock?: ReactNode; on?: 0 | 1 | null }
const Menu = () => <span className="bug-m h-m"><Icon name="more" size={24} /></span>;
/** A face; on a turn-taking game the shot clock runs round it while it is that player's go. */
const Face = ({ id, s = 34, ink, away, shot }: { id: "me" | "mar"; s?: number; ink: string; away?: boolean; shot?: { left: number; full: number } | null }) => shot ? <Ring s={s + 8} left={shot.left} full={shot.full} w={4} ink={shot.left <= 3 ? "#FF4A4F" : ink} track="rgba(255,255,255,.2)"><Disc id={id} s={s - 3} dim={away} /></Ring> : <Disc id={id} s={s} ring={away ? "#66708C" : ink} dim={away} />;
const Gone = ({ s }: { s: number }) => <small className="gone">Quiet, {s} s</small>;
const Shell = ({ g, a, b, mid, o, on }: { g: string; a: ReactNode; b: ReactNode; mid: ReactNode; o: HeadOpts; on?: 0 | 1 | null }) => <header className={`hd hd-${g}`} data-on={on ?? undefined} data-away={o.away !== undefined ? "" : undefined} data-idle={o.wait ? "" : undefined}><div className="hd-s me" data-flash={o.flash === 0 ? "" : undefined}>{a}</div><div className="hd-c">{mid}</div><div className="hd-s riv" data-flash={o.flash === 1 ? "" : undefined}>{b}</div><Menu /></header>;

/** Rally: the score, a ball for each point to five, and the seconds. */
export const RallyHead = ({ id, t, ...o }: { id: string; t: number } & HeadOpts) => {
  const p = o.zero ? [0, 0] : rallyAt(id, t).points, over = t >= 60 && run(id).decider, left = o.left ?? 60 - t;
  const Balls = ({ n }: { n: number }) => <span className="h-balls">{Array.from({ length: 5 }, (_, i) => <i key={i} data-on={i < n ? "" : undefined} />)}</span>;
  return <Shell g="rally" o={o} a={<><Face id="me" ink="var(--you)" /><span className="hd-n"><Name id="me" /><Balls n={p[0]!} /></span><b className="hd-sc">{p[0]}</b></>} b={<><b className="hd-sc">{p[1]}</b><span className="hd-n"><Name id="mar" />{o.away !== undefined ? <Gone s={o.away} /> : <Balls n={p[1]!} />}</span><Face id="mar" ink="var(--them)" away={o.away !== undefined} /></>}
    mid={over ? <Ring s={46} left={1} full={1} ink="var(--jz-red)"><b className="hd-t">+{cl(t - 60)}</b></Ring> : <Ring s={46} left={left} full={60} ink={timeInk(left, 60)}><b className="hd-t" data-last={left <= 10 ? "" : undefined}>{cl(left)}</b></Ring>} />;
};

/** Blockzone: points, and how high each stack stands. A tube is one well, foot to top; rows on their way sit on the stack they will lift. */
const Tube = ({ n, more, ink, moreInk, away }: { n: number; more: number; ink: string; moreInk: string; away?: boolean }) => { const H = 42, k = (H - 4) / 20, high = n + more >= 15, c = away ? "#66708C" : n >= 15 ? "#FF4A4F" : ink; return <svg width="15" height={H} className="h-tube" data-high={high ? "" : undefined}><rect x=".75" y=".75" width="13.5" height={H - 1.5} rx="3.5" fill="#04060F" stroke={high && !away ? "#FF4A4F" : "#5A6890"} strokeWidth="1.5" />{Array.from({ length: Math.min(20, n + more) }, (_, i) => <rect key={i} x="3" width="9" y={H - 2 - (i + 1) * k} height={k - 0.45} fill={i < more ? moreInk : c} />)}</svg>; };
export const BlockHead = ({ id, t, ...o }: { id: string; t: number } & HeadOpts) => {
  const s = blockAt(id, t).seats, over = t >= 90 && run(id).decider, left = o.left ?? 90 - t, z = o.zero, q = [coming(id, t, 0).rows, coming(id, t, 1).rows];
  return <Shell g="block" o={o} a={<><Face id="me" ink="var(--you)" /><span className="hd-n"><Name id="me" /><b className="hd-sc">{z ? 0 : s[0].score}</b></span><Tube n={z ? 0 : stackOf(id, t, 0)} more={z ? 0 : q[0]!} ink="#22E4FF" moreInk="#FF8657" /></>}
    b={<><Tube n={z ? 0 : stackOf(id, t, 1)} more={z ? 0 : q[1]!} ink="#FF8657" moreInk="#22E4FF" away={o.away !== undefined} /><span className="hd-n"><Name id="mar" />{o.away !== undefined ? <Gone s={o.away} /> : <b className="hd-sc">{z ? 0 : s[1].score}</b>}</span><Face id="mar" ink="var(--them)" away={o.away !== undefined} /></>}
    mid={over ? <b className="hd-t red">+{cl(t - 90)}</b> : <b className="hd-t" data-last={left <= 10 ? "" : undefined}>{mmss(left)}</b>} />;
};

/** Cue Ball: each player's balls still on the table, the black after them; the shot clock round whoever is at the table. */
const MiniBall = ({ id, s = 13, dim, ring }: { id: number; s?: number; dim?: boolean; ring?: boolean }) => { const c = poolBallColour(id), k = `b${id}`; return <svg width={s} height={s} viewBox="0 0 20 20" opacity={dim ? 0.38 : 1} className="h-ball"><defs><clipPath id={k}><circle cx="10" cy="10" r="9" /></clipPath></defs>{ring ? <circle cx="10" cy="10" r="10" fill="#fff" /> : null}<circle cx="10" cy="10" r={ring ? 7.8 : 9} fill={id > 8 ? "#FBF6E8" : id === 8 ? "#0B0C10" : c} stroke={id === 8 && !ring ? "#B9A58E" : "none"} strokeWidth="1.4" />{id > 8 ? <rect x="0" y="5" width="20" height="10" fill={c} clipPath={`url(#${k})`} /> : null}{id === 8 ? <circle cx="10" cy="10" r="3.6" fill="#fff" /> : null}<circle cx="7" cy="5.6" r="1.7" fill="#fff" opacity=".85" /></svg>; };
export const ballsOf = (id: string, t: number, seat: number) => { const T = cueAt(id, t).play.table, mine = T.balls.filter((b) => !b.down && (seat ? b.id >= 9 : b.id >= 1 && b.id <= 7)).map((b) => b.id), down = cueBallDown(T, seat); return { mine, down, togo: Math.max(0, T.need - down), black: T.balls.some((b) => b.id === 8 && !b.down) }; };
export const shotLeft = (id: string, t: number) => { const { play } = cueAt(id, t); return play.moving ? 12 : Math.max(0, Math.min(12, 12 - (play.tick - play.since) / 60)); };
export const CueHead = ({ id, t, shot, ...o }: { id: string; t: number; /** Shot clock seconds, for a moment not in the match. */ shot?: number } & HeadOpts) => {
  const s = cueAt(id, t), rolling = s.play.moving, turn = o.on !== undefined ? o.on : s.openedAt ? (s.play.turn as 0 | 1) : null, clock = rolling || turn === null ? null : { left: shot ?? shotLeft(id, t), full: 12 }, left = o.left ?? 180 - t, A = ballsOf(id, t, 0), B = ballsOf(id, t, 1);
  const Row = ({ q }: { q: typeof A }) => <span className="h-row">{q.mine.map((n) => <MiniBall key={n} id={n} dim={!q.togo} />)}{q.black ? <MiniBall id={8} ring={!q.togo} /> : null}</span>;
  return <Shell g="cue" o={o} on={turn} a={<><Face id="me" ink="var(--you)" shot={turn === 0 ? clock : null} s={turn === 0 && clock ? 36 : 34} /><span className="hd-n"><Name id="me" /><Row q={A} /></span></>}
    b={<><span className="hd-n"><Name id="mar" />{o.away !== undefined ? <Gone s={o.away} /> : <Row q={B} />}</span><Face id="mar" ink="var(--them)" shot={turn === 1 ? clock : null} away={o.away !== undefined} s={turn === 1 && clock ? 36 : 34} /></>}
    mid={run(id).decider && left <= 30 && t >= 150 ? <b className="hd-t red">+{cl(t - 150)}</b> : <b className="hd-t" data-last={left <= 30 ? "" : undefined}>{mmss(left)}</b>} />;
};

/** Puck Rush: the goals, as big as they go. The hood's own ten lamps count to five for each of you. */
export const PuckHead = ({ id, t, ...o }: { id: string; t: number } & HeadOpts) => {
  const p = o.zero ? [0, 0] : puckAt(id, t).goals, over = t >= 60 && run(id).decider, left = o.left ?? 60 - t;
  return <Shell g="puck" o={o} a={<><Face id="me" ink="var(--you)" /><span className="hd-n"><Name id="me" /></span><b className="hd-sc">{p[0]}</b></>} b={<><b className="hd-sc">{p[1]}</b><span className="hd-n"><Name id="mar" />{o.away !== undefined ? <Gone s={o.away} /> : null}</span><Face id="mar" ink="var(--them)" away={o.away !== undefined} /></>} mid={over ? <b className="hd-t red">+{cl(t - 60)}</b> : <><b className="hd-t" data-last={left <= 10 ? "" : undefined}>{mmss(left)}</b><small>First to 5</small></>} />;
};

/** Curl Champ: points from finished ends, the stones each still has to throw, and the end. */
const Stone = ({ ink, on, last }: { ink: string; on: boolean; last?: boolean }) => <svg width="19" height="15" viewBox="0 0 19 15" opacity={on ? 1 : 0.28}><ellipse cx="9.5" cy="9.6" rx={last ? 9.2 : 8} ry={last ? 5.4 : 4.7} fill={last ? "#fff" : "#8C96AC"} /><ellipse cx="9.5" cy="9.2" rx="7.6" ry="4" fill={on ? "#B4BDCE" : "#66718F"} /><ellipse cx="9.5" cy="8" rx="5.4" ry="2.5" fill={on ? ink : "#4A5677"} /><path d="M6.2 7.4V4.4q0-1.6 1.8-1.6h4.6" fill="none" stroke={on ? ink : "#4A5677"} strokeWidth="2.6" strokeLinecap="round" /></svg>;
export const curlShot = (id: string, t: number) => { const { play } = curlAt(id, t); return Math.max(0, Math.min(10, 10 - (play.tick - play.since) / 60)); };
export const CurlHead = ({ id, t, mid, ...o }: { id: string; t: number; mid?: [string, string] } & HeadOpts) => {
  const s = curlAt(id, t), T = s.play.table, counting = T.clearAt > 0 || T.over, open = !!s.openedAt, turn = o.on !== undefined ? o.on : open && !counting ? (s.play.turn as 0 | 1) : null, moving = T.sheet.phase !== 0, shot = open && !moving && !counting ? { left: curlShot(id, t), full: 10 } : null, max = T.extras ? 1 : 3;
  const first = T.began >= 0 ? T.began : s.play.turn, left = counting && T.call?.what !== "thrown" ? [0, 0] : T.left, lies = T.points.map((p, i) => p - T.banked[i]!);
  const Row = ({ k }: { k: 0 | 1 }) => <span className="h-row">{Array.from({ length: max }, (_, i) => <Stone key={i} ink={k ? "#FF3A4C" : "#FFB21C"} on={open ? i < left[k]! : true} last={open && !T.extras && first !== k && i === 0} />)}</span>;
  const pts = o.zero ? [0, 0] : counting ? T.points : T.banked; void lies;
  return <Shell g="curl" o={o} on={turn} a={<><Face id="me" ink="var(--you)" shot={turn === 0 ? shot : null} s={turn === 0 && shot ? 36 : 34} /><span className="hd-n"><Name id="me" /><Row k={0} /></span><b className="hd-sc">{pts[0]}</b></>} b={<><b className="hd-sc">{pts[1]}</b><span className="hd-n"><Name id="mar" />{o.away !== undefined ? <Gone s={o.away} /> : <Row k={1} />}</span><Face id="mar" ink="var(--them)" shot={turn === 1 ? shot : null} away={o.away !== undefined} s={turn === 1 && shot ? 36 : 34} /></>}
    mid={mid ? <><b className="hd-e">{mid[0]}</b><small>{mid[1]}</small></> : T.extras && !(counting && T.call?.what === "end") ? <><b className="hd-e">Extra</b><small>stone</small></> : <><b className="hd-e">End {Math.min(2, (counting ? T.ends || 2 : T.ends + 1))}</b><small>of 2</small></>} />;
};

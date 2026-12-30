/** 3. Mastery: the next goal in words first, then the ladder, the average with the score that drops out next, and friends only when there are some. */
import { Button, Disc, Name, Tile } from "../../source/kit";
import { G, Games, Move, Outcome, Rating, Report, Sec, Sides, Strip } from "../../source/parts";
import { Emb, Page, Prog, small } from "./parts";
import { Best } from "./moment";
/** The threshold Joe agreed: this many players with five Ranked scores each, since the game's scoring last changed. */
const ENOUGH = 100;
interface G1 { type: string; c: string; goal: string; how: string; avg: number; up: number; last: number[]; on: number; part?: number; place: [string, string][]; friends: [string, string, number][]; go: string }
const BINS: G1 = { type: "freekick", c: "var(--group-sports)", goal: "2 wins to Master", how: "Win Top Bins in Ranked with 175 or more", avg: 174.1, up: 3, last: [168, 171, 173, 170, 174, 172, 166, 174, 173, 200], on: 4, part: 1 / 3, place: [["Top 5%", "402nd of 8,940"], ["1st", "among friends"]], friends: [["me", "174.1", 4], ["kez", "172.6", 5], ["finn", "164.2", 3]], go: "Play Ranked" };
const APEX: G1 = { type: "racing", c: "var(--group-sports)", goal: "1 star to finish Practice", how: "Score 175 on Hard in Practice", avg: 168, up: 2, last: [161, 170, 165, 166, 172, 169, 171, 164, 168, 174], on: 2, place: [["2nd", "among friends"], [`84 of ${ENOUGH}`, "players for a Top %"]], friends: [["jo", "171.3", 3], ["me", "168.0", 2], ["bea", "159.8", 2]], go: "Play Hard" };
const WAVE: G1 = { type: "wavefront", c: "var(--group-retro)", goal: "1 score to Proven", how: "Score 175 or more in Ranked, win or lose", avg: 162.4, up: 4, last: [151, 158, 160, 163, 155, 166, 171, 162, 169, 169], on: 3, place: [[`41 of ${ENOUGH}`, "players for a Top %"]], friends: [], go: "Play Ranked" };
/** The oldest score is hollow: it is the one that drops out. */
const Bars = ({ H, g }: { H: number; g: G1 }) => { const W = 334, y = (s: number) => H - 4 - ((s - 140) / 60) * (H - 8); return <svg className="cf-climb" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Your last ten scores">{g.last.map((s, i) => <g key={i}><rect x={i * 33.6 + 2.75} width="25.5" y={y(s)} height={H - 4 - y(s)} rx="4" fill={i ? g.c : "transparent"} opacity={i === 9 || !i ? 1 : 0.5} {...(i ? {} : { stroke: "#fff", strokeWidth: 1.5, strokeDasharray: "4 3" })} /><text x={i * 33.6 + 15.5} y={H - 12} textAnchor="middle" className="in">{s}</text></g>)}<line x1="0" x2={W} y1={y(g.avg)} y2={y(g.avg)} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" /></svg>; };
const One = ({ g }: { g: G1 }) => { const s = small(); return (
  <Page at="50% 14%" title={G(g.type)} right={<Tile type={g.type} s={36} />} cls="r2-game fn-game" foot={<div className="cf-two"><Button variant="secondary" size={52} block>All games</Button><Button variant="gold" size={52} block>{g.go}</Button></div>}>
    <div className="fn-goal"><h1>{g.goal}</h1><p>{g.how}</p></div>
    <div className="cr-panel jz-lit r2-prog-p"><Prog on={g.on} big part={g.part} /></div>
    <div className="cr-panel jz-lit fn-avg"><div className="fn-avg-n"><small>Average</small><span><b>{g.avg.toFixed(1)}</b><Move d={g.up} /></span></div>{g.place.map(([a, b]) => <div key={b}><b>{a}</b><small>{b}</small></div>)}</div>
    <div className="cr-panel jz-lit cf-lead-p"><div className="cr-chart-head"><h2>Last ten scores</h2><small>Ranked</small></div><Bars H={g.friends.length ? (s ? 66 : g.goal.length > 18 ? 78 : 96) : s ? 130 : 210} g={g} /><p className="fn-drop"><b>{g.last[0]} drops out next.</b> Beat it to lift your average.</p></div>
    {g.friends.length ? <Sec title="Friends"><ul className="cr-rows jz-lit cf-tab">{g.friends.map(([id, a, k], i) => <li key={id} data-me={id === "me" ? "" : undefined}><em data-p={i + 1}>{i + 1}</em><Disc id={id} s={34} /><Name id={id} className="cr-name" /><Prog on={k} /><b>{a}</b></li>)}</ul></Sec> : null}
  </Page>
); };
export const Game = () => <One g={BINS} />;
export const Few = () => <One g={APEX} />;
export const Alone = () => <One g={WAVE} />;
/* ---- the career page's Games tab: the part to build first */
const ALL: [string, number, string, string, string][] = [["queens", 5, "191.2", "Top 1%", "1st"], ["wordsmith", 5, "184.0", "Top 6%", "1st"], ["flow", 4, "178.9", "Top 11%", "3rd"], ["freekick", 4, "174.1", "Top 5%", "1st"], ["matchup", 4, "171.4", "Top 22%", "2nd"], ["hover", 4, "149.6", "", "4th"], ["wavefront", 3, "162.4", "", ""], ["racing", 2, "168.0", "", "2nd"], ["rally", 1, "", "2 of 5 scores", ""]];
const Row = ({ r: [g, k, a, t, f], first }: { r: (typeof ALL)[number]; first?: boolean }) => <li data-full={k === 5 ? "" : undefined}><Tile type={g} s={42} /><div><h3>{G(g)}</h3><Prog on={k} /></div><span>{a ? <b>{a}</b> : null}<small>{a && f && (first || !t) ? `${f} among friends` : t}</small></span></li>;
const List = ({ first }: { first?: boolean }) => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><b>Games</b><span>Rivals</span></div>
    <div className="cr-figs r2-figs" data-figures="3">{([["2", "Masters", "purple"], ["38", "Stars", "gold"], ["23", "Games played", "win"]] as const).map(([a, b, t]) => <div className="cr-fig" data-tone={t} key={b}><span className="cr-fig-value">{a}</span><span className="cr-fig-label">{b}</span></div>)}</div>
    <Sec title="Your games" more="All 103"><ul className="cr-rows jz-lit r2-list">{ALL.map((r) => <Row key={r[0]} r={r} first={first} />)}</ul></Sec>
  </Page>
);
export const Table = () => <List />;
export const First = () => <List first />;
/* ---- placements */
export const Home = () => <Strip art={<Tile type="freekick" s={48} />} title="2 wins to Master" line={<><Prog on={4} /><span>Top Bins</span></>} end={<Button variant="secondary" size={44}>Open</Button>} />;
export const Career = () => <Sec title="Mastery" more="All games"><ul className="cr-rows jz-lit r2-list">{[2, 3, 7].map((i) => <Row key={i} r={ALL[i]!} />)}</ul></Sec>;
export const UNDER = { wordsmith: <><Prog on={5} /><em>Top 6%</em></>, hover: <><Prog on={4} /><em>4th among friends</em></>, freekick: <><Prog on={4} fresh /><em data-new="">Proven, 2 wins to Master</em></> };
export const Rep = () => <Report><Outcome /><Sides /><Rating emblem={<Emb t="volt" s={54} />} /><Games under={UNDER} /><Best /></Report>;

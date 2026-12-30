/** 3. Mastery: round one's clean game page and standing, with one row of five stars. A percentage only once enough people play the game. */
import { Button, Disc, Name, Tile } from "../../source/kit";
import { G, Games, Moment, Move, Outcome, Page, Rating, Report, Sec, Sides, Strip, v } from "../../source/parts";
import { Emb, Prog } from "./parts";
/** The proposed threshold: this many players with five Ranked scores each, since the game's scoring last changed. */
const ENOUGH = 100;
const SPORTS = "var(--group-sports)";
const Bars = ({ H, last, avg }: { H: number; last: number[]; avg: number }) => { const W = 334, y = (s: number) => H - 4 - ((s - 140) / 60) * (H - 8); return <svg className="cf-climb" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Your last ten scores">{last.map((s, i) => <g key={i}><rect x={i * 33.6 + 2} width="27" y={y(s)} height={H - 4 - y(s)} rx="4" fill={SPORTS} opacity={i === 9 ? 1 : 0.5} /><text x={i * 33.6 + 15.5} y={H - 12} textAnchor="middle" className="in">{s}</text></g>)}<line x1="0" x2={W} y1={y(avg)} y2={y(avg)} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" /></svg>; };
interface G1 { type: string; avg: number; up: number; last: number[]; on: number; part?: number; next: string; how: string; place: [string, string][]; friends: [string, string, number][] }
const BINS: G1 = { type: "freekick", avg: 174.1, up: 3, last: [168, 171, 173, 170, 174, 172, 166, 174, 173, 200], on: 4, part: 1 / 3, next: "Master", how: "Two more wins at 175 or better.", place: [["Top 5%", "of all players"], ["402nd", "of 8,940"], ["1st", "among friends"]], friends: [["me", "174.1", 4], ["kez", "172.6", 5], ["finn", "164.2", 3]] };
const APEX: G1 = { type: "racing", avg: 168, up: 2, last: [161, 170, 165, 166, 172, 169, 171, 164, 168, 174], on: 2, next: "Hard", how: "Score 175 on Hard in Practice.", place: [["2nd", "among friends"], [`84 of ${ENOUGH}`, "players needed for a Top %"]], friends: [["jo", "171.3", 3], ["me", "168.0", 2], ["bea", "159.8", 2]] };
/* ---- 1. One game, in both states */
const One = ({ g }: { g: G1 }) => { const small = innerHeight < 700; return (
  <Page title={G(g.type)} right="Sports" cls="r2-game" foot={<Button variant="gold" size={52} block>Today’s trial</Button>}>
    <div className="cr-panel jz-lit cf-avg r2-avg" style={v({ "--c": SPORTS })}><Tile type={g.type} s={64} /><div><small>Your average</small><b>{g.avg.toFixed(1)}</b></div><Move d={g.up} /><div className="cf-avg-r" data-n={g.place.length}>{g.place.map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div></div>
    <div className="cr-panel jz-lit r2-prog-p"><Prog on={g.on} big part={g.part} /><p><b>Next, {g.next}.</b> {g.how}</p></div>
    <div className="cr-panel jz-lit cf-lead-p"><div className="cr-chart-head"><h2>Last ten scores</h2><small>Ranked and trials</small></div><Bars H={small ? 62 : 104} last={g.last} avg={g.avg} /></div>
    <Sec title="Friends"><ul className="cr-rows jz-lit cf-tab">{g.friends.map(([id, a, k], i) => <li key={id} data-me={id === "me" ? "" : undefined}><em data-p={i + 1}>{i + 1}</em><Disc id={id} s={34} /><Name id={id} className="cr-name" />{small ? <span /> : <Prog on={k} />}<b>{a}</b></li>)}</ul></Sec>
  </Page>
); };
export const Game = () => <One g={BINS} />;
export const Few = () => <One g={APEX} />;
/* ---- 2. Every game: the career page's Games tab. The part to build first; `first` is how it looks before any game has enough players */
const ALL: [string, number, string, string, string][] = [["queens", 5, "191.2", "Top 1%", "1st"], ["wordsmith", 5, "184.0", "Top 6%", "1st"], ["flow", 4, "178.9", "Top 11%", "3rd"], ["freekick", 4, "174.1", "Top 5%", "1st"], ["matchup", 4, "171.4", "Top 22%", "2nd"], ["hover", 4, "149.6", "", "4th"], ["racing", 2, "168.0", "", "2nd"], ["rally", 1, "", "2 of 5 scores", ""]];
const Row = ({ r: [g, k, a, t, f], first }: { r: (typeof ALL)[number]; first?: boolean }) => <li data-full={k === 5 ? "" : undefined}><Tile type={g} s={42} /><div><h3>{G(g)}</h3><Prog on={k} /></div><span>{a ? <b>{a}</b> : null}<small>{a && (first || !t) ? `${f} among friends` : t}</small></span></li>;
const List = ({ first }: { first?: boolean }) => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><b>Games</b><span>Rivals</span></div>
    <div className="cr-figs r2-figs" data-figures="3">{([["2", "Masters", "purple"], ["38", "Stars", "gold"], ["23", "Games played", "win"]] as const).map(([a, b, t]) => <div className="cr-fig" data-tone={t} key={b}><span className="cr-fig-value">{a}</span><span className="cr-fig-label">{b}</span></div>)}</div>
    <Sec title="Your games" more="All 103"><ul className="cr-rows jz-lit r2-list">{ALL.map((r) => <Row key={r[0]} r={r} first={first} />)}</ul></Sec>
  </Page>
);
export const Table = () => <List />;
export const First = () => <List first />;
/* ---- placements */
export const Home = () => <Strip art={<Tile type="freekick" s={48} />} title="One step from Master" line={<><Prog on={4} /><span>Top Bins</span></>} end={<Button variant="secondary" size={44}>Play</Button>} />;
export const Career = () => <Sec title="Mastery" more="All games"><ul className="cr-rows jz-lit r2-list">{[2, 3, 6].map((i) => <Row key={i} r={ALL[i]!} />)}</ul></Sec>;
export const UNDER = { wordsmith: <><Prog on={5} /><em>Top 6%</em></>, hover: <><Prog on={4} /><em>4th among friends</em></>, freekick: <><Prog on={4} fresh /><em data-new="">Proven, now top 5%</em></> };
export const Rep = () => <Report><Outcome /><Sides /><Rating emblem={<Emb t="volt" s={54} />} /><Games under={UNDER} /><Moment /></Report>;

/** 3. Mastery: round one's clean game page and standing, with the stars and the charge cells in one row. */
import { Button, Disc, Name, Tile } from "../../source/kit";
import { G, Games, Moment, Move, Outcome, Page, Rating, Report, Sec, Sides, Strip, v } from "../../source/parts";
import { Emb, Prog } from "./parts";
const C = { sports: "var(--group-sports)", word: "var(--category-word)", retro: "var(--group-retro)", action: "var(--group-action)", logic: "var(--category-logic)", strategy: "var(--group-strategy)" };
const LAST = [171, 184, 166, 178, 190, 182, 187, 192, 185, 200], AVG = 183.5;
const Bars = ({ H }: { H: number }) => { const W = 334, y = (s: number) => H - 4 - ((s - 140) / 60) * (H - 8); return <svg className="cf-climb" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Your last ten scores">{LAST.map((s, i) => <g key={i}><rect x={i * 33.6 + 2} width="27" y={y(s)} height={H - 4 - y(s)} rx="4" fill={C.sports} opacity={i === 9 ? 1 : 0.5} /><text x={i * 33.6 + 15.5} y={H - 12} textAnchor="middle" className="in">{s}</text></g>)}<line x1="0" x2={W} y1={y(AVG)} y2={y(AVG)} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" /></svg>; };
/* ---- 1. One game */
export const Game = () => { const small = innerHeight < 700; return (
  <Page title={G("freekick")} right="Sports" cls="r2-game" foot={<Button variant="gold" size={52} block>Today’s trial</Button>}>
    <div className="cr-panel jz-lit cf-avg r2-avg" style={v({ "--c": C.sports })}><Tile type="freekick" s={64} /><div><small>Your average</small><b>183.5</b></div><Move d={3} /><div className="cf-avg-r"><div><b>Top 5%</b><span>of all players</span></div><div><b>402nd</b><span>of 8,940</span></div><div><b>1st</b><span>of your friends</span></div></div></div>
    <div className="cr-panel jz-lit r2-prog-p"><Prog on={4} c={C.sports} big part="1 of 3" /><p><b>Next, Master.</b> Two more wins at 175 or better.</p></div>
    <div className="cr-panel jz-lit cf-lead-p"><div className="cr-chart-head"><h2>Last ten scores</h2><small>Ranked and trials</small></div><Bars H={small ? 62 : 112} /></div>
    <Sec title="Friends"><ul className="cr-rows jz-lit cf-tab">{([["me", "183.5", 4], ["kez", "181.0", 5], ["finn", "169.9", 3]] as const).slice(0, small ? 1 : 3).map(([id, a, k], i) => <li key={id} data-me={id === "me" ? "" : undefined}><em data-p={i + 1}>{i + 1}</em><Disc id={id} s={34} /><Name id={id} className="cr-name" />{small ? <span /> : <Prog on={k} c={C.sports} />}<b>{a}</b></li>)}</ul></Sec>
  </Page>
); };
/* ---- 2. Every game: the career page's Games tab */
const ALL: [string, number, string, string, string][] = [["queens", 5, "191.2", "Top 1%", C.logic], ["wordsmith", 5, "184.0", "Top 6%", C.word], ["freekick", 4, "183.5", "Top 5%", C.sports], ["flow", 4, "178.9", "Top 11%", C.logic], ["matchup", 3, "171.4", "Top 22%", C.strategy], ["racing", 2, "168.0", "Top 30%", C.sports], ["hover", 2, "149.6", "Top 58%", C.action], ["rally", 1, "", "2 of 5 scores", C.retro]];
export const Table = () => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><b>Games</b><span>Rivals</span></div>
    <div className="cr-figs r2-figs" data-figures="3">{([["2", "Masters", "purple"], ["31", "Stars", "gold"], ["23", "Games played", "win"]] as const).map(([a, b, t]) => <div className="cr-fig" data-tone={t} key={b}><span className="cr-fig-value">{a}</span><span className="cr-fig-label">{b}</span></div>)}</div>
    <Sec title="Your games" more="All 103"><ul className="cr-rows jz-lit r2-list">{ALL.map(([g, k, a, t, c]) => <li key={g} data-full={k === 5 ? "" : undefined}><Tile type={g} s={42} /><div><h3>{G(g)}</h3><Prog on={k} c={c} /></div><span>{a ? <b>{a}</b> : null}<small>{t}</small></span></li>)}</ul></Sec>
  </Page>
);
/* ---- placements */
export const Home = () => <Strip art={<Tile type="freekick" s={48} />} title="One step from Master" line={<><Prog on={4} c={C.sports} /><span>Top Bins</span></>} end={<Button variant="secondary" size={44}>Play</Button>} />;
export const Career = () => <Sec title="Mastery" more="All games"><ul className="cr-rows jz-lit r2-list">{[2, 3, 4].map((i) => ALL[i]!).map(([g, k, a, t, c]) => <li key={g}><Tile type={g} s={42} /><div><h3>{G(g)}</h3><Prog on={k} c={c} /></div><span><b>{a}</b><small>{t}</small></span></li>)}</ul></Sec>;
export const UNDER = { wordsmith: <><Prog on={5} c={C.word} /><em>Top 6%</em></>, hover: <><Prog on={2} c={C.action} /><em>Top 58%</em></>, freekick: <><Prog on={4} c={C.sports} fresh /><em data-new="">Proven, now top 5%</em></> };
export const Rep = () => <Report><Outcome /><Sides /><Rating emblem={<Emb t="volt" s={54} />} /><Games under={UNDER} /><Moment /></Report>;

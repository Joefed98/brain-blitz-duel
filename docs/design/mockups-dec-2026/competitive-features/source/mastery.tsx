/** 3. Mastery. A: five charge cells, each one thing you did. B: an average that moves, like a batting average. */
import { FitText } from "@/components/app/FitText";
import { Button, Disc, Icon, Name, Tile } from "./kit";
import { Cells, G, Games, Mark, Moment, Move, Outcome, Page, Rating, Report, Sec, Sides, Strip, v } from "./parts";
const CAT: Record<string, string> = { sports: "var(--group-sports)", word: "var(--category-word)", retro: "var(--group-retro)", action: "var(--group-action)", logic: "var(--category-logic)", pattern: "var(--category-pattern)", cards: "var(--group-cards)", number: "var(--category-number)", strategy: "var(--group-strategy)", speed: "var(--category-speed)", attention: "var(--category-attention)" };
const STEPS: [string, string, number][] = [["Easy star", "175 on Easy in Practice", 1], ["Normal star", "175 on Normal", 1], ["Hard star", "175 on Hard. You’re an Adept", 1], ["Proven", "175 in a Ranked match or a trial", 1], ["Master", "Three Ranked or trial wins at 175", 0]];
export const Ladder = () => (
  <div className="cf-over"><div className="screen-background jz-results-bg jz-slate" /><div className="cf-hero"><img src="/posters/freekick.webp" alt="" /></div>
    <div className="cr-page cf-page cf-game" style={v({ "--c": CAT.sports! })}><header className="cr-head"><span className="cf-back"><Icon name="back" size={24} /></span><h1 className="cr-title">&nbsp;</h1><span className="cr-head-right">Sports</span></header>
      <div className="cf-game-t"><h1>{G("freekick")}</h1><p>Adept, one step from Master</p><Cells on={4} big /></div>
      <ol className="cr-rows jz-lit cf-steps">{STEPS.map(([t, s, d], i) => <li key={t} data-done={d ? "" : undefined}><i>{d ? <Mark r="won" /> : i + 1}</i><div><h3>{t}</h3><p>{s}</p>{d ? null : <span className="cf-of"><u data-on="" /><u /><u /></span>}</div>{d ? null : <b>1 of 3</b>}</li>)}</ol>
      <div className="jz-lit cf-prize"><Disc id="me" s={44} /><div><h3>Master of Top Bins</h3><p>The line on your player card</p></div></div>
    </div><div className="cf-foot"><Button variant="gold" size={52} block>Today’s trial</Button><p className="cf-foot-n">One go a day, against a recorded run. No rating at stake.</p></div></div>
);
const WALL: [string, number, string][] = [["freekick", 4, "sports"], ["wordsmith", 5, "word"], ["queens", 5, "logic"], ["flow", 4, "logic"], ["matchup", 3, "strategy"], ["hover", 2, "action"], ["racing", 3, "sports"], ["kakuro", 1, "number"], ["breaker", 3, "retro"], ["minesweeper", 2, "strategy"], ["pool", 1, "sports"], ["beat", 2, "action"], ["snake", 0, "retro"], ["mahjong", 1, "cards"], ["orbit", 0, "action"], ["bubble", 0, "retro"], ["skyline", 0, "action"], ["rally", 0, "retro"], ["curling", 0, "sports"], ["tripeaks", 0, "cards"]];
export const Wall = () => (
  <Page title="Mastery" right="103 games"><div className="cr-figs" data-figures="3">{([["2", "Masters", "gold"], ["9", "Adepts", "purple"], ["61", "Cells charged", "win"]] as const).map(([a, b, t]) => <div className="cr-fig" data-tone={t} key={b}><span className="cr-fig-value">{a}</span><span className="cr-fig-label">{b}</span></div>)}</div>
    <div className="cf-chips">{["Closest", "All", "Sports", "Word", "Logic"].map((c, i) => <span key={c} data-on={i ? undefined : ""}>{c}</span>)}</div>
    <ul className="cf-wall">{WALL.map(([g, k, c]) => <li key={g} data-k={k} style={v({ "--c": CAT[c]! })}><img src={`/tiles/${g}.webp`} alt="" /><span><FitT t={G(g)} /></span><Cells on={k} c={CAT[c]!} /></li>)}</ul></Page>
);
const FitT = ({ t }: { t: string }) => <FitText>{t}</FitText>;
/* ---- B. Your average */
const LAST = [171, 184, 166, 178, 190, 182, 187, 192, 185, 200], AVG = 183.5;
const Bars = () => { const W = 334, H = 128, y = (s: number) => H - 6 - ((s - 140) / 60) * (H - 12); return <svg className="cf-climb" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Your last ten Ranked scores in Top Bins">{LAST.map((s, i) => <g key={i}><rect x={i * 33.6 + 2} width="27" y={y(s)} height={H - 6 - y(s)} rx="4" fill={CAT.sports} opacity={i === 9 ? 1 : 0.55} /><text x={i * 33.6 + 15.5} y={H - 14} textAnchor="middle" className="in">{s}</text></g>)}<line x1="0" x2={W} y1={y(AVG)} y2={y(AVG)} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" /></svg>; };
export const Average = () => (
  <Page title={G("freekick")} right="Sports" foot={<Button variant="gold" size={52} block>Today’s trial</Button>}>
    <div className="cr-panel jz-lit cf-avg" style={v({ "--c": CAT.sports! })}><Tile type="freekick" s={64} /><div><small>Your average</small><b>183.5</b></div><Move d={3} /><div className="cf-avg-r"><div><b>312th</b><span>of 8,940</span></div><div><b>Top 4%</b><span>of all players</span></div><div><b>1st</b><span>of your friends</span></div></div></div>
    <div className="cr-panel jz-lit cf-lead-p"><div className="cr-chart-head"><h2>Last ten scores</h2><small>Ranked and trials</small></div><Bars /></div>
    <Sec title="Friends"><ul className="cr-rows jz-lit cf-tab">{([["me", "183.5", "10"], ["kez", "181.0", "10"], ["maya", "176.4", "8"], ["finn", "169.9", "10"]] as const).map(([id, a, k], i) => <li key={id} data-me={id === "me" ? "" : undefined}><em data-p={i + 1}>{i + 1}</em><Disc id={id} s={34} /><Name id={id} className="cr-name" /><span>{k} scores</span><b>{a}</b></li>)}</ul></Sec>
  </Page>
);
const TABLE: [string, string, string, string, string, string][] = [["queens", "191.2", "194", "7–1", "Top 1%", "logic"], ["wordsmith", "184.0", "192", "9–4", "Top 6%", "word"], ["freekick", "183.5", "200", "6–2", "Top 4%", "sports"], ["flow", "178.9", "188", "5–3", "Top 11%", "logic"], ["matchup", "171.4", "183", "4–4", "Top 22%", "strategy"], ["racing", "168.0", "181", "3–4", "Top 30%", "sports"], ["hover", "149.6", "179", "2–7", "Top 58%", "action"]];
export const Table = () => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><b>Games</b><span>Rivals</span></div>
    <Sec title="Your games" more="All 23"><table className="cf-table jz-lit"><thead><tr><th>Game</th><th>Average</th><th>Best</th><th>W–L</th></tr></thead><tbody>{TABLE.map(([g, a, b, w, t]) => <tr key={g}><td><Tile type={g} s={40} /><div><h3>{G(g)}</h3><small>{t}</small></div></td><td><b>{a}</b></td><td>{b}</td><td>{w}</td></tr>)}</tbody></table></Sec>
    <div className="jz-lit cr-panel cf-note"><h3>Not enough yet</h3><p>An average starts at five scores. Rally needs one more, Swish two.</p></div></Page>
);
/* ---- placements */
export const MasteryHome = () => <Strip art={<Tile type="freekick" s={48} />} title="One step from Master" line={<><Cells on={4} /><span>Top Bins</span></>} end={<Button variant="secondary" size={44}>Trial</Button>} />;
export const MasteryCareer = () => <Sec title="Mastery" more="All games"><ul className="cf-wall cf-wall4">{WALL.slice(0, 4).map(([g, k, c]) => <li key={g} data-k={k} style={v({ "--c": CAT[c]! })}><img src={`/tiles/${g}.webp`} alt="" /><span><FitT t={G(g)} /></span><Cells on={k} c={CAT[c]!} /></li>)}</ul></Sec>;
export const MasteryReport = () => <Report><Outcome /><Sides /><Rating /><Games under={{ wordsmith: <><Cells on={5} c={CAT.word!} /><em>Master</em></>, hover: <><Cells on={2} c={CAT.action!} /><em>Next, the Hard star</em></>, freekick: <><Cells on={4} fresh /><em data-new="">New cell, Proven</em></> }} /><Moment /></Report>;

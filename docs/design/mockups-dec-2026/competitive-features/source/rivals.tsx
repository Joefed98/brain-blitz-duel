/** 2. Rivals. A: the long record, told like two boxers' card. B: the bolt, played for in sets of first to five wins. */
import type { ReactNode } from "react";
import { RatedCard } from "@/components/rated/RatedMatchScreens";
import { Button, Disc, Name, Tile, Tier, name, ratedPlayer, tierName } from "./kit";
import { Bolt, G, Games, Mark, Moment, Outcome, Page, Rating, Report, Sec, Sides, Strip, v } from "./parts";
const ME = "var(--jz-player-4)", THEM = "var(--jz-player-14)";
const SEQ = "WLWLWWLWLWLLWLWLWWLWWW".split("").slice(0, 21).concat("W"); // 21 met before today, then today's win: 13–9
const Side = ({ id, side, under }: { id: string; side: "me" | "them"; under?: ReactNode }) => <div className={`rt-vs-side rt-vs-${side}`}><div className="rt-vs-label"><span className="rt-vs-who">{side === "me" ? "You" : "Your rival"}</span><span className="rt-vs-emblem"><Tier r={id === "me" ? 1482 : 1398} s={28} /><span className="rt-vs-tier">{tierName(id === "me" ? 1482 : 1398)}</span></span></div><div className="rt-vs-card"><RatedCard player={ratedPlayer(id)} /></div>{under ? <div className="rt-vs-under">{under}</div> : null}</div>;
const Vs = ({ title, sub, rail, foot }: { title: string; sub: string; rail: ReactNode; foot: ReactNode }) => (
  <div className="cf-over"><div className="screen-background jz-results-bg jz-slate" /><div className="rt-screen rt-vs cf-vs" style={v({ "--vs-them": THEM, "--vs-me": ME })}>
    <div className="rt-vs-top"><span className="rt-vs-kind">Ranked match</span><span className="cf-live">LIVE</span><div className="rt-vs-title"><div className="rt-vs-found"><h1>{title}</h1><p>{sub}</p></div></div></div>
    <Side id="finn" side="them" /><div className="cf-rail">{rail}</div>
    <Side id="me" side="me" under={<span className="rt-vs-stakes"><span className="jz-show-chip" data-win="">+8 win</span><span className="jz-show-chip" data-loss="">−8 loss</span></span>} />
    <div className="cf-vsfoot">{foot}</div></div></div>
);
const Line = () => <span className="rt-vs-line" />;
export const Before = () => <Vs title="Rival match" sub="Mixed, Best of 3" rail={<><b style={{ color: ME }} className="cf-n">12</b><span className="cf-vsmark">VS</span><b style={{ color: THEM }} className="cf-n">9</b></>} foot={
  <><div className="cf-last"><span>Last five</span>{["won", "won", "lost", "won", "won"].map((r, i) => <i key={i} data-r={r}><Mark r={r as "won"} /></i>)}</div>
    <div className="cf-tape"><div><Tile type="freekick" s={34} /><span>You own<b>{G("freekick")}</b></span></div><div><Tile type="hover" s={34} /><span>{name("finn")} owns<b>{G("hover")}</b></span></div></div></>} />;
/* A2. The whole record */
const Lead = () => { let l = 0; const P = [0, ...SEQ.map((c) => (l += c === "W" ? 1 : -1))], W = 330, H = 138, x = (i: number) => (i / (P.length - 1)) * (W - 44) + 2, y = (q: number) => H - 22 - ((q + 1.4) / 6.2) * (H - 34), d = P.map((q, i) => `${i ? `H${x(i).toFixed(1)}V${y(q).toFixed(1)}` : `M${x(0)} ${y(q)}`}`).join("");
  return <svg className="cf-climb" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Your lead over Finn, match by match"><line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--jz-lit-line)" /><path d={`${d}V${y(0)}H${x(0)}Z`} fill={ME} opacity=".3" /><path d={d} fill="none" stroke={ME} strokeWidth="3.5" strokeLinejoin="round" /><circle cx={x(P.length - 1)} cy={y(l)} r="6" fill={ME} stroke="#fff" strokeWidth="2" /><text x={W} y={y(l) + 5} textAnchor="end" className="big">+{l}</text><text x="0" y={H - 4}>First met 4 October</text><text x={W} y={H - 4} textAnchor="end">Today</text></svg>; };
const Own = ({ g, a, b }: { g: string; a: number; b: number }) => <li><Tile type={g} s={38} /><span>{G(g)}</span><b>{a}–{b}</b></li>;
export const Record = () => (
  <Page title="You and Finn" right="Met 22 times" cls="cr-report" tint={[ME, THEM]} foot={<div className="cf-two"><Button variant="secondary" size={52} block>Their career</Button><Button variant="gold" size={52} block>Challenge Finn</Button></div>}>
    <div className="cr-sides cf-sides"><span className="cr-side"><Disc id="me" s={72} /><Name id="me" className="cr-name" /></span><b className="cr-score">13–9</b><span className="cr-side"><Disc id="finn" s={72} /><Name id="finn" className="cr-name" /></span></div>
    <div className="cr-rival-bar cf-tug" style={v({ "--mine": ME, "--theirs": THEM })}><i style={{ width: `${(13 / 22) * 100}%` }} /></div>
    <div className="cr-panel jz-lit cf-lead-p"><div className="cr-chart-head"><h2>Your lead</h2><small>Three in a row now</small></div><Lead /></div>
    <div className="cf-own"><div className="jz-lit" style={v({ "--c": ME })}><h3>You win</h3><ul><Own g="freekick" a={5} b={0} /><Own g="wordsmith" a={6} b={2} /><Own g="queens" a={3} b={1} /></ul></div><div className="jz-lit" style={v({ "--c": THEM })}><h3>{name("finn")} wins</h3><ul><Own g="hover" a={1} b={5} /><Own g="snake" a={0} b={3} /><Own g="kakuro" a={1} b={3} /></ul></div></div>
    <Sec title="Matches" more="All 22"><ul className="cr-rows jz-lit"><li className="cr-match cf-m"><Mark r="won" /><span className="cr-match-who"><b className="cr-name">Decided on Top Bins</b><small>Today</small></span><b className="cr-match-score">2–1</b></li></ul></Sec>
  </Page>
);
/* ---- B. The bolt */
const Set = ({ id, on, now }: { id: string; on: number; now?: boolean }) => <div className="cf-set" style={v({ "--c": id === "me" ? ME : THEM })}><Disc id={id} s={34} /><span>{[1, 2, 3, 4, 5].map((i) => <i key={i} data-on={i <= on ? "" : undefined} data-new={now && i === on ? "" : undefined} />)}</span><b>{on}</b></div>;
export const SetPoint = () => <Vs title="Set point" sub="Mixed, Best of 3" rail={<><Line /><span className="cf-boltbox"><Bolt s={44} c="them" /></span><Line /></>} foot={
  <><p className="rt-vs-record">Win this and the bolt is yours</p><div className="cf-sets"><Set id="finn" on={1} /><Set id="me" on={4} /></div><p className="rt-vs-next">First to five wins. Finn has held it since 2 November.</p></>} />;
export const Taken = () => (
  <Page cls="cf-end cf-taken" tint={[ME, THEM]} foot={<div className="cf-two"><Button variant="secondary" size={52} block>Rematch, 6 s</Button><Button variant="gold" size={52} block>Next match</Button></div>}>
    <p className="cf-over-t">Set won, 5–1</p>
    <div className="cf-struck"><span className="cf-rays" /><Bolt s={176} /></div>
    <h1 className="cf-huge">The bolt is yours</h1>
    <p className="cf-lead">You took it from Finn. It sits by your name every time you two meet, until Finn wins a set.</p>
    <div className="jz-lit cf-setcard"><Set id="me" on={5} now /><Set id="finn" on={1} /></div>
    <div className="cf-hist jz-lit"><div><small>Sets</small><b>2–1</b></div><div><small>All matches</small><b>13–9</b></div><div><small>Held before</small><b>18 days</b></div></div>
  </Page>
);
/* ---- placements */
export const RivalHome = () => <Strip art={<Disc id="finn" s={48} />} tone="them" title="Finn is online" line="You lead 12–9. Set point" end={<Button variant="secondary" size={44}>Challenge</Button>} />;
const ROWS: [string, number, number, string][] = [["kez", 4, 6, "They hold the bolt"], ["jo", 5, 1, "You hold the bolt"], ["sol", 3, 2, "First set, 3–2"], ["bea", 2, 2, "First set, 2–2"]];
export const RivalCareer = () => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><span>Games</span><b>Rivals</b></div>
    <div className="cf-main jz-lit" style={v({ "--a": ME, "--b": THEM })}><small>Your biggest rival</small><div className="cr-sides cf-sides"><span className="cr-side"><Disc id="me" s={60} /><Name id="me" className="cr-name" /></span><b className="cr-score">12–9</b><span className="cr-side"><Disc id="finn" s={60} /><Name id="finn" className="cr-name" /></span></div><div className="cf-sets"><Set id="me" on={4} /><Set id="finn" on={1} /></div><p>Set point. Finn holds the bolt.</p></div>
    <Sec title="Other rivals" more="All 11"><ul className="cr-rows jz-lit">{ROWS.map(([id, a, b, s]) => <li key={id}><span className="cr-rival"><Disc id={id} s={40} /><span className="cr-rival-text"><span className="cr-rival-head"><Name id={id} className="cr-name" /><b>{a}–{b}</b></span><span className="cr-rival-bar" style={v({ "--mine": ME, "--theirs": `var(--jz-player-${{ kez: 0, jo: 19, sol: 5, bea: 8 }[id]})` })}><i style={{ width: `${(a / (a + b)) * 100}%` }} /></span><small>{s}</small></span></span></li>)}</ul></Sec>
  </Page>
);
export const RivalReport = () => <Report><Outcome /><Sides /><Band /><Rating /><Games /><Moment /></Report>;
const Record5 = () => <span className="cf-dots">{["won", "lost", "won", "won", "won"].map((r, i) => <i key={i} data-r={r} />)}</span>;
export const Band = () => <div className="cf-rband jz-lit" style={v({ "--a": ME, "--b": THEM })}><Bolt s={36} /><div><h3>The bolt is yours</h3><p>Set won 5–1. You lead 13–9.</p></div><Record5 /></div>;

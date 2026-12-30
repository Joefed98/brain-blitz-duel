/** 2. Rivals: you on the left on every page, the record overall and season by season, and the game that swung the match. */
import { RatedCard } from "@/components/rated/RatedMatchScreens";
import { Button, Disc, Name, Tier, Tile, ratedPlayer, tierName } from "../../source/kit";
import { G, GAMES, Games, Outcome, Rating, Report, Sec, Sides, Strip, v } from "../../source/parts";
import { Emb, Faces, Five, LIGHT, Page, Score, Seasons, lights, small } from "./parts";
import { Best } from "./moment";
const ME = "var(--jz-player-4)", THEM = "var(--jz-player-14)";
const Tug = ({ a, b, c = THEM }: { a: number; b: number; c?: string }) => <span className="cr-rival-bar r2-tug" style={v({ "--mine": ME, "--theirs": c })}><i style={{ width: `${(a / (a + b)) * 100}%` }} /></span>;
/* ---- 1. Before the match: round two's screen with both player cards; yours comes first and sits to the left, theirs to the right */
const Side = ({ id, side, r }: { id: string; side: "me" | "them"; r: number }) => <div className={`rt-vs-side rt-vs-${side}`}><div className="rt-vs-label"><span className="rt-vs-who">{side === "me" ? "You" : "Your rival"}</span><span className="rt-vs-emblem"><Tier r={r} s={28} /><span className="rt-vs-tier">{tierName(r)}</span></span></div><div className="rt-vs-card"><RatedCard player={ratedPlayer(id)} /></div></div>;
export const Before = () => (
  <div className="cf-over fn-bg" style={v({ ...lights("volt"), "--t2": LIGHT.surge[0], "--at": "14% 27%", "--at2": "98% 58%" })}><div className="rt-screen rt-vs cf-vs r2-vs fn-vs" style={v({ "--vs-them": THEM, "--vs-me": ME })}>
    <div className="rt-vs-top"><span className="rt-vs-kind">Ranked match</span><span className="cf-live">LIVE</span><div className="rt-vs-title"><div className="rt-vs-found"><h1>Rival match</h1><p>Mixed, Best of 3</p></div></div></div>
    <Side id="me" side="me" r={1482} /><div className="cf-rail"><span className="rt-vs-line" /><Score a={12} b={9} /><span className="rt-vs-line" /></div><Side id="finn" side="them" r={1506} />
    <span className="rt-vs-stakes"><span className="jz-show-chip" data-win="">+8 win</span><span className="jz-show-chip" data-loss="">−8 loss</span></span>
    <div className="r2-vsfoot"><h2>You lead by three</h2><div className="r2-card jz-lit"><div className="r2-lastrow"><span>Last five</span><Five r="WWLWW" /></div><div className="r2-owns"><div><Tile type="freekick" s={36} /><span>You own<b>{G("freekick")}</b></span></div><div><Tile type="hover" s={36} /><span>They own<b>{G("hover")}</b></span></div></div></div></div>
  </div></div>
);
/* ---- 2. After it */
const Own = ({ g, a, b }: { g: string; a: number; b: number }) => <li><Tile type={g} s={34} /><span>{G(g)}</span><b>{a}–{b}</b></li>;
export const Record = () => { const s = small(); return (
  <Page at="22% 20%" cls="cf-end r2-rec fn-rec" foot={<div className="cf-two"><Button variant="secondary" size={52} block>Rematch, 6 s</Button><Button variant="gold" size={52} block>Next match</Button></div>}>
    <Faces s={s ? 74 : 92} a={13} b={9} under={<small>All seasons</small>} />
    <h1 className="cf-huge">Top Bins swung it</h1>
    <p className="cf-lead">Level at 1–1, then you won the last game 200–188.</p>
    <ol className="fn-swing">{GAMES.map(([g, a, b]) => <li key={g} className="jz-lit" data-swing={g === "freekick" ? "" : undefined}><Tile type={g} s={s ? 34 : 44} /><b>{a}–{b}</b><small>{G(g)}</small></li>)}</ol>
    <Seasons now={[8, 5]} />
    <div className="cf-own r2-own"><div className="jz-lit" style={v({ "--c": ME })}><h3>You win</h3><ul><Own g="freekick" a={5} b={0} /><Own g="wordsmith" a={6} b={2} />{s ? null : <Own g="queens" a={3} b={1} />}</ul></div><div className="jz-lit" style={v({ "--c": THEM })}><h3>They win</h3><ul><Own g="hover" a={1} b={5} /><Own g="snake" a={0} b={3} />{s ? null : <Own g="kakuro" a={1} b={3} />}</ul></div></div>
    {s ? null : <div className="r2-lastrow r2-lastp jz-lit"><span>Last five</span><Five r="WLWWW" /></div>}
  </Page>
); };
/* ---- placements */
export const Home = () => <Strip art={<Disc id="finn" s={48} />} title={<Name id="finn" />} line={<><i className="r2-on" />You lead 13–9</>} end={<Button variant="secondary" size={44}>Challenge</Button>} />;
const ROWS: [string, number, number, string, number][] = [["kez", 4, 6, "Lost the last two", 0], ["jo", 5, 1, "Won the last four", 19], ["sol", 3, 2, "Won the last one", 5], ["bea", 2, 3, "Lost the last one", 8]];
export const Career = () => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><span>Games</span><b>Rivals</b></div>
    <div className="cf-main jz-lit r2-main fn-main" style={v({ "--a": ME, "--b": THEM })}><small>Your biggest rival</small><Faces s={64} a={13} b={9} under={<small>All seasons</small>} /><Seasons now={[8, 5]} /><div className="r2-lastrow"><span>Last five</span><Five r="WLWWW" /></div></div>
    <Sec title="Other rivals" more="All 11"><ul className="cr-rows jz-lit">{ROWS.map(([id, a, b, s, c]) => <li key={id}><span className="cr-rival"><Disc id={id} s={40} /><span className="cr-rival-text"><span className="cr-rival-head"><Name id={id} className="cr-name" /><Score a={a} b={b} s={18} /></span><Tug a={a} b={b} c={`var(--jz-player-${c})`} /><small>{s}</small></span></span></li>)}</ul></Sec>
  </Page>
);
export const Band = () => <div className="cf-rband jz-lit r2-band" style={v({ "--a": ME, "--b": THEM })}><Disc id="finn" s={40} /><div><h3>You lead 13–9</h3><p>Top Bins swung it</p></div><Five r="WLWWW" /></div>;
export const Rep = () => <Report><Outcome /><Sides /><Band /><Rating emblem={<Emb t="volt" s={54} />} /><Games /><Best /></Report>;

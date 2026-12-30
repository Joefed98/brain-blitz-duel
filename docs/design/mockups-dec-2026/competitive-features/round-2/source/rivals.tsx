/** 2. Rivals: round one's cleaner layout, holding the plain record. */
import type { ReactNode } from "react";
import { RatedCard } from "@/components/rated/RatedMatchScreens";
import { Button, Disc, Name, Tile, Tier, ratedPlayer, tierName } from "../../source/kit";
import { G, Games, Mark, Moment, Outcome, Page, Rating, Report, Sec, Sides, Strip, v } from "../../source/parts";
import { Emb } from "./parts";
const ME = "var(--jz-player-4)", THEM = "var(--jz-player-14)", TINT = { "--mine": ME, "--theirs": THEM };
const Side = ({ id, side, under }: { id: string; side: "me" | "them"; under?: ReactNode }) => { const r = side === "me" ? 1482 : 1398; return <div className={`rt-vs-side rt-vs-${side}`}><div className="rt-vs-label"><span className="rt-vs-who">{side === "me" ? "You" : "Your rival"}</span><span className="rt-vs-emblem"><Tier r={r} s={28} /><span className="rt-vs-tier">{tierName(r)}</span></span></div><div className="rt-vs-card"><RatedCard player={ratedPlayer(id)} /></div>{under ? <div className="rt-vs-under">{under}</div> : null}</div>; };
const Five = ({ r }: { r: string }) => <span className="r2-five" role="img" aria-label="Last five">{[...r].map((c, i) => <i key={i}><Mark r={c === "W" ? "won" : "lost"} /></i>)}</span>;
const Tug = ({ a, b, c = THEM }: { a: number; b: number; c?: string }) => <span className="cr-rival-bar r2-tug" style={v({ ...TINT, "--theirs": c })}><i style={{ width: `${(a / (a + b)) * 100}%` }} /></span>;
/* ---- 1. Before the match */
export const Before = () => (
  <div className="cf-over"><div className="rt-screen rt-vs cf-vs r2-vs" style={v({ "--vs-them": THEM, "--vs-me": ME })}>
    <div className="rt-vs-top"><span className="rt-vs-kind">Ranked match</span><span className="cf-live">LIVE</span><div className="rt-vs-title"><div className="rt-vs-found"><h1>Rival match</h1><p>Mixed, Best of 3</p></div></div></div>
    <Side id="finn" side="them" /><div className="cf-rail"><span className="rt-vs-line" /><b className="r2-score">12–9</b><span className="rt-vs-line" /></div>
    <Side id="me" side="me" under={<span className="rt-vs-stakes"><span className="jz-show-chip" data-win="">+8 win</span><span className="jz-show-chip" data-loss="">−8 loss</span></span>} />
    <div className="r2-vsfoot"><h2>You lead by three</h2><div className="r2-card jz-lit"><div className="r2-lastrow"><span>Last five</span><Five r="WWLWW" /></div><div className="r2-owns"><div><Tile type="freekick" s={36} /><span>You own<b>{G("freekick")}</b></span></div><div><Tile type="hover" s={36} /><span>They own<b>{G("hover")}</b></span></div></div></div></div>
  </div></div>
);
/* ---- 2. After it: the record, from the report or the career page */
const Own = ({ g, a, b }: { g: string; a: number; b: number }) => <li><Tile type={g} s={36} /><span>{G(g)}</span><b>{a}–{b}</b></li>;
const Faces = ({ s, score }: { s: number; score: string }) => <div className="cr-sides cf-sides"><span className="cr-side"><Disc id="me" s={s} /><Name id="me" className="cr-name" /></span><b className="cr-score">{score}</b><span className="cr-side"><Disc id="finn" s={s} /><Name id="finn" className="cr-name" /></span></div>;
export const Record = () => (
  <Page cls="cf-end r2-rec" tint={[ME, THEM]} foot={<div className="cf-two"><Button variant="secondary" size={52} block>Rematch, 6 s</Button><Button variant="gold" size={52} block>Next match</Button></div>}>
    <p className="cf-over-t">You’ve met 22 times</p>
    <Faces s={innerHeight < 700 ? 72 : 84} score="13–9" />
    <h1 className="cf-huge">You lead by four</h1>
    <p className="cf-lead">Three wins in a row, your best run against them.</p>
    <Tug a={13} b={9} />
    <div className="cf-own r2-own"><div className="jz-lit" style={v({ "--c": ME })}><h3>You win</h3><ul><Own g="freekick" a={5} b={0} /><Own g="wordsmith" a={6} b={2} /><Own g="queens" a={3} b={1} /></ul></div><div className="jz-lit" style={v({ "--c": THEM })}><h3>They win</h3><ul><Own g="hover" a={1} b={5} /><Own g="snake" a={0} b={3} /><Own g="kakuro" a={1} b={3} /></ul></div></div>
    <div className="r2-lastrow r2-lastp jz-lit"><span>Last five</span><Five r="WLWWW" /></div>
    <div className="cf-hist jz-lit"><div><small>This season</small><b>8–5</b></div><div><small>Games</small><b>31–25</b></div><div><small>First met</small><b>4 Oct</b></div></div>
  </Page>
);
/* ---- placements */
export const Home = () => <Strip art={<Disc id="finn" s={48} />} title={<Name id="finn" />} line={<><i className="r2-on" />You lead 13–9</>} end={<Button variant="secondary" size={44}>Challenge</Button>} />;
const ROWS: [string, number, number, string, number][] = [["kez", 4, 6, "Lost the last two", 0], ["jo", 5, 1, "Won the last four", 19], ["sol", 3, 2, "Won the last one", 5], ["bea", 2, 3, "Lost the last one", 8]];
export const Career = () => (
  <Page title="Career" right="Season 3"><div className="jz-seg cr-seg cf-seg"><span>Overview</span><span>Games</span><b>Rivals</b></div>
    <div className="cf-main jz-lit r2-main" style={v({ "--a": ME, "--b": THEM })}><small>Your biggest rival</small><Faces s={64} score="13–9" /><Tug a={13} b={9} /><div className="r2-lastrow"><span>Last five</span><Five r="WLWWW" /></div></div>
    <Sec title="Other rivals" more="All 11"><ul className="cr-rows jz-lit">{ROWS.map(([id, a, b, s, c]) => <li key={id}><span className="cr-rival"><Disc id={id} s={40} /><span className="cr-rival-text"><span className="cr-rival-head"><Name id={id} className="cr-name" /><b>{a}–{b}</b></span><Tug a={a} b={b} c={`var(--jz-player-${c})`} /><small>{s}</small></span></span></li>)}</ul></Sec>
  </Page>
);
export const Band = () => <div className="cf-rband jz-lit r2-band" style={v({ "--a": ME, "--b": THEM })}><Disc id="finn" s={40} /><div><h3>You lead 13–9</h3><p>Three wins in a row</p></div><Five r="WLWWW" /></div>;
export const Rep = () => <Report><Outcome /><Sides /><Band /><Rating emblem={<Emb t="volt" s={54} />} /><Games /><Moment /></Report>;

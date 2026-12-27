/** 1. Seasons: the season page with what is still to play for, the story that plays once, and Codex's finish card as its last page and its home afterwards. */
import type { ReactNode } from "react";
import { Button, Disc } from "../../source/kit";
import { Games, Mark, Outcome, Pools, Rating, Report, Sec, Sides, Strip } from "../../source/parts";
import { Dial, Emb, Faces, Lights, Page, small, type T } from "./parts";
import { Best, Shot } from "./moment";
const R = [1318, 1331, 1322, 1337, 1349, 1340, 1352, 1366, 1358, 1349, 1361, 1374, 1386, 1377, 1391, 1403, 1395, 1409, 1421, 1434, 1425, 1417, 1429, 1442, 1455, 1467, 1480, 1494, 1485, 1476, 1467, 1460, 1469, 1478, 1474, 1490];
const Climb = ({ h }: { h: number }) => {
  const W = 358, lo = 1290, hi = 1530, wk = (W - 12) / 8, x = (i: number) => 8 + (0.5 + (i / 35) * 6.75) * wk, y = (r: number) => h - 26 - ((r - lo) / (hi - lo)) * (h - 30), d = R.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r).toFixed(1)}`).join("");
  return <svg className="cf-climb r2-climb" viewBox={`0 0 ${W} ${h}`} role="img" aria-label="Your rating through the season"><defs><linearGradient id="fnc" x2="0" y2="1"><stop stopColor="#E9AC2E" stopOpacity=".5" /><stop offset="1" stopColor="#E9AC2E" stopOpacity="0" /></linearGradient></defs>
    {([[1500, "Surge III"], [1400, "Volt I"]] as const).map(([r, l]) => <g key={l}><line x1="0" x2={W} y1={y(r)} y2={y(r)} stroke="#fff" strokeOpacity=".22" strokeDasharray="3 5" /><text x="10" y={y(r) - 6}>{l}</text></g>)}
    <path d={`${d}V${h - 26}H${x(0)}Z`} fill="url(#fnc)" /><path d={d} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
    {([[0, "Placed 1,318", 2, 21, "start"], [27, "Best 1,494", -8, -9, "end"]] as const).map(([i, l, dx, dy, a]) => <g key={l}><circle cx={x(i)} cy={y(R[i]!)} r="5" fill="#2A303B" stroke="#fff" strokeWidth="2.5" /><text x={x(i) + dx} y={y(R[i]!) + dy} textAnchor={a} className="p">{l}</text></g>)}
    <circle cx={x(35)} cy={y(1490)} r="6.5" fill="#E9AC2E" stroke="#fff" strokeWidth="2.5" />
    {Array.from({ length: 8 }, (_, i) => <text key={i} x={8 + (i + 0.5) * wk} y={h - 7} textAnchor="middle" className={i === 7 ? "p" : ""}>{i ? i + 1 : "Week 1"}</text>)}</svg>;
};
/* ---- 1. While it runs: one target */
export const Season = () => (
  <Page at="24% 18%" title="Season 3" right="5 days left" foot={<Button variant="gold" size={52} block>Find a match</Button>}>
    <div className="r2-top fn-top"><Emb t="volt" s={small() ? 124 : 164} /><div><h2>Volt I</h2><b>1,490</b><p>24 won, 17 lost</p></div></div>
    <div className="jz-lit fn-p r2-climb-p"><Climb h={small() ? 146 : 236} /></div>
    <h2 className="cf-small l">Still to play for</h2>
    <ul className="jz-lit fn-p r2-goals">
      <li><Emb t="surge" s={46} /><div><h3>Surge III</h3><p>About two wins away</p></div><b>10</b></li>
      <li><Emb t="volt" s={46} /><div><h3>A new best</h3><p>Your best is 1,494, in week 6</p></div><b>5</b></li>
      <li><Disc id="kez" s={42} /><div><h3>Pass Kez</h3><p>First of your friends</p></div><b>45</b></li>
    </ul>
  </Page>
);
/* ---- 2. The finish card: the story's last page, and what the season opens to from then on */
const END: Record<T, [string, string, string, string]> = { spark: ["Spark I", "640", "12%", "+96"], charge: ["Charge I", "1,071", "31%", "+118"], volt: ["Volt I", "1,490", "78%", "+172"], surge: ["Surge II", "1,702", "91%", "+140"], storm: ["Storm III", "1,968", "97%", "+155"], lightning: ["Lightning III", "2,431", "99%", "+126"], top500: ["Top 500", "2,744", "99%", "+94"] };
const Bars = ({ n }: { n: number }) => <><div className="cf-story">{[1, 2, 3, 4, 5].map((i) => <i key={i} data-on={i <= n ? "" : undefined} />)}</div><div className="cf-recap-top"><span>Your Season 3</span><span>{n} of 5</span></div></>;
export const Finish = ({ t = "volt", story }: { t?: T; story?: boolean }) => { const [l, r, p, up] = END[t], s = small(); return (
  <Page t={t} at="50% 27%" cls="fn-finish" {...(story ? {} : { title: "Season 3", right: "Final" })} foot={<div className="cf-two"><Button variant="secondary" size={52} block>Past seasons</Button><Button variant="gold" size={52} block>Share finish</Button></div>}>
    {story ? <Bars n={5} /> : null}
    <p className="fn-name">TheInventor_2026</p>
    <div className="fn-hero"><Dial t={t} s={s ? 206 : 300} /><Lights l={l} s={s ? 13 : 16} /></div>
    <div className="r2-hero-t"><h1 data-long={l.length > 10 ? "" : undefined}>{l}</h1><p>{r} points, above {p} of players</p></div>
    <div className="fn-pair jz-lit"><div><b>{up}</b><small>Since placement</small></div><div><b>24–17</b><small>Won and lost</small></div></div>
    <ul className="fn-rows jz-lit"><li><div><h3>Best run</h3>{s ? null : <p>Week 6</p>}</div><b>6 wins</b></li><li><div><h3>Rival</h3><p>FinnTheFearless_</p></div><b>8–5</b></li></ul>
  </Page>
); };
/* ---- 3. The four pages before it. They play once */
const Told = ({ n, h, p, children }: { n: number; h: string; p: string; children: ReactNode }) => <Page at="50% 38%" cls="fn-told"><Bars n={n} /><div className="fn-told-in">{children}<h1>{h}</h1><p>{p}</p></div></Page>;
export const S1 = () => <Told n={1} h="41 matches took you up" p="From Volt II to Volt I, 172 points since placement"><div className="fn-steps"><div><Emb t="volt" s={104} /><Lights l="Volt II" /><b>1,318</b></div><span className="cf-chev"><svg viewBox="0 0 12 20" width="16" height="28"><path d="m2 2 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3" /></svg></span><div><Emb t="volt" s={148} /><Lights l="Volt I" /><b>1,490</b></div></div></Told>;
export const S2 = () => <Told n={2} h="Six wins in a row" p="Week 6, your longest run this season"><div className="fn-run">{[1, 2, 3, 4, 5, 6].map((i) => <i key={i}><Mark r="won" /></i>)}</div></Told>;
export const S3 = () => <Told n={3} h="First 200 in Top Bins" p="27 December, and the last kick won the match"><Shot h={small() ? 270 : 380} /></Told>;
export const S4 = () => <Told n={4} h="Your rival" p="You met 13 times this season"><Faces s={small() ? 84 : 100} a={8} b={5} /></Told>;
/* ---- placements */
export const Home = () => <Strip art={<Emb t="volt" s={52} />} title="5 more points for a new best" line="Season 3, 5 days left" />;
const Past = ({ t, l, a, b }: { t: T; l: string; a: string; b: string }) => <li><Emb t={t} s={84} /><Lights l={l} s={11} /><b>{l}</b><span>{a}</span><span>{b}</span></li>;
export const Career = () => <Sec title="Seasons" more="All 3"><ul className="cf-cab jz-lit r2-cab"><Past t="volt" l="Volt I" a="Season 3, now" b="23 wins" /><Past t="volt" l="Volt III" a="Season 2" b="31 wins" /><Past t="charge" l="Charge I" a="Season 1" b="12 wins" /></ul></Sec>;
export const SeasonRating = () => <Rating emblem={<Emb t="volt" s={58} />} extra={<div className="cf-season-row"><span>Season 3, 5 days left</span><span>5 more for a new best</span></div>} />;
export const Rep = () => <Report><Outcome /><Sides /><SeasonRating /><Games /><Best /><Pools /></Report>;

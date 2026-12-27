/** 1. Seasons. A: an emblem you build, and what is struck at the end. B: the season as a story. */
import { Button, Disc, Tile } from "./kit";
import { Emb, F, Games, Mark, Moment, Outcome, Page, Pools, Rating, Report, Season, Sec, Sides, Strip, TIERS } from "./parts";

/* ---- A1. Placement: five matches build the emblem, and the range closes in */
const RANGE: [string, number, number, "won" | "lost"][] = [["Match 1", 4, 78, "won"], ["Match 2", 16, 72, "lost"], ["Match 3", 26, 62, "won"]];
export const Placing = () => {
  const seg = (i: number) => { const a0 = -90 + i * 72 + 4, a1 = a0 + 64, p = (a: number) => `${130 + 112 * Math.cos((a * Math.PI) / 180)} ${130 + 112 * Math.sin((a * Math.PI) / 180)}`; return `M${p(a0)}A112 112 0 0 1 ${p(a1)}`; };
  return (
    <Page title="Placement" right="Season 3" foot={<Button variant="gold" size={52} block>Play match 4 of 5</Button>}>
      <div className="cf-forge"><svg viewBox="0 0 260 260" aria-hidden="true">{["won", "lost", "won", "", ""].map((r, i) => <path key={i} d={seg(i)} data-r={r} />)}</svg><img src="/identity/emblems/spark.webp" alt="" /><b>3 of 5</b></div>
      <h2 className="cf-big">Two matches to your emblem</h2>
      <p className="cf-lead">Every match closes in on your tier. You can’t drop a tier in placement, so play your own game.</p>
      <div className="cr-panel jz-lit cf-range"><div className="cf-range-t">{TIERS.map((t) => <Emb key={t} t={t} s={33} />)}</div>
        {RANGE.map(([l, a, b, r], i) => <div key={l} className="cf-range-w"><span><Mark r={r} />{l}</span><div className="cf-range-r" data-now={i === 2 ? "" : undefined}><i style={{ left: `${a}%`, width: `${b - a}%` }} /></div></div>)}
        <p>Right now you play like <b>Charge I to Surge III</b></p></div>
    </Page>
  );
};
/* ---- A2. The last day: the emblem is struck, and what is kept */
export const Struck = () => (
  <Page cls="cf-end" foot={<div className="cf-two"><Button variant="secondary" size={52} block>Share</Button><Button variant="gold" size={52} block>Start Season 4</Button></div>}>
    <p className="cf-over-t">Season 3 is over</p>
    <div className="cf-struck"><span className="cf-rays" /><Season tier="volt" season={3} studs={2} s={206} /></div>
    <h1 className="cf-huge">Volt I</h1>
    <p className="cf-lead">You finished on <b>1,490</b>, above 78% of players. 24 wins in 41 matches earned two studs.</p>
    <h2 className="cf-small">Yours to keep</h2>
    <ul className="cf-keep jz-lit">
      <li><Season tier="volt" season={3} s={46} /><span>Season emblem</span></li>
      <li><img src="/cosmetics/redrawn/card-art4.tier.volt.webp" alt="" className="cf-k-art" /><span>Volt card art</span></li>
      <li><span className="cf-k-fr"><Disc id="me" s={46} /></span><span>Season 3 frame</span></li>
      <li><span className="cf-k-ti">S3 Volt</span><span>Title</span></li>
    </ul>
    <p className="cf-next">Season 4 starts you on 1,416. Three matches to place.</p>
  </Page>
);
/* ---- B1. The season so far, as a climb through eight weeks */
const R = [1318, 1331, 1322, 1337, 1349, 1340, 1352, 1366, 1358, 1349, 1361, 1374, 1386, 1377, 1391, 1403, 1395, 1409, 1421, 1434, 1425, 1417, 1429, 1442, 1455, 1467, 1480, 1494, 1485, 1476, 1467, 1460, 1469, 1478, 1474, 1490];
export const Climb = ({ h = 356, live = true }: { h?: number; live?: boolean }) => {
  const W = 358, lo = 1290, hi = 1545, wk = (W - 12) / 8, end = live ? 6.7 : 8, x = (i: number) => 8 + (0.55 + (i / 35) * (end - 0.55)) * wk, y = (r: number) => h - (live ? 26 : 46) - ((r - lo) / (hi - lo)) * (h - 34), d = R.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r).toFixed(1)}`).join("");
  const B: [number, number, string, string][] = [[1290, 1400, "volt", "Volt II"], [1400, 1500, "volt", "Volt I"], [1500, 1545, "surge", "Surge III"]];
  return <svg className="cf-climb" viewBox={`0 0 ${W} ${h}`} role="img" aria-label="Rating over the season"><defs><linearGradient id="cfc" x2="0" y2="1"><stop stopColor="#22E4FF" stopOpacity=".55" /><stop offset="1" stopColor="#22E4FF" stopOpacity="0" /></linearGradient></defs>
    {B.map(([a, b, t, l], i) => <g key={l}><rect x="0" y={y(b)} width={W} height={y(a) - y(b)} fill={`var(--jz-tier-${t})`} opacity={live ? [0.05, 0.12, 0.2][i] : 0} />{i && live ? <line x1="0" x2={W} y1={y(a)} y2={y(a)} stroke={`var(--jz-tier-${t})`} strokeOpacity=".55" strokeDasharray="3 4" /> : null}{live ? <><image href={`/identity/emblems/${t}.webp`} x="1" y={y(b) + 1} width="36" height="36" /><text x="37" y={y(b) + 23} className="t">{l}</text></> : null}</g>)}
    <path d={`${d}L${x(35)} ${h - 26}L${x(0)} ${h - 26}Z`} fill="url(#cfc)" /><path d={d} fill="none" stroke="var(--jz-cyan)" strokeWidth="3.5" strokeLinejoin="round" />
    {live ? <rect x={x(35)} y="0" width={W - x(35)} height={h - 26} fill="url(#cfh)" /> : null}
    {([[0, "Placed 1,318", 4, 22, "start"], [27, "Peak 1,494", -10, -10, "end"]] as const).map(([i, l, dx, dy, a]) => <g key={l}><circle cx={x(i)} cy={y(R[i]!)} r="5.5" fill="var(--jz-lit-2)" stroke="#fff" strokeWidth="2.5" /><text x={x(i) + dx} y={y(R[i]!) + dy} textAnchor={a} className="p">{l}</text></g>)}
    <circle cx={x(35)} cy={y(1490)} r="6" fill="var(--jz-gold)" stroke="#fff" strokeWidth="2" />
    {Array.from({ length: 8 }, (_, i) => <text key={i} x={8 + (i + 0.5) * wk} y={h - 7} textAnchor="middle" className={live && i === 6 ? "p" : "w"}>{i ? i + 1 : "Week 1"}</text>)}</svg>;
};
export const Story = () => (
  <Page title="Season 3" right="9 days left" foot={<Button variant="gold" size={52} block>Find a match</Button>}>
    <div className="cr-panel jz-lit cf-climb-p"><div className="cf-climb-h"><div><b>1,490</b><span>Volt I, 10 to Surge III</span></div><Move8 /></div><Climb h={300} /></div>
    <h2 className="cf-small l">Still to play for</h2>
    <ul className="cr-rows jz-lit cf-goals">
      <li><Emb t="surge" s={46} /><div><h3>Surge III</h3><p>About one win away</p></div><b>10</b></li>
      <li><Season tier="volt" season={3} s={44} /><div><h3>A third stud</h3><p>24 of 30 Ranked wins</p><i className="cf-bar"><u style={{ width: "80%" }} /></i></div><b>6</b></li>
      <li><Disc id="kez" s={44} /><div><h3>Pass Kez</h3><p>First of your friends</p></div><b>19</b></li>
    </ul>
  </Page>
);
const Move8 = () => <span className="cr-move" data-change="up"><svg viewBox="0 0 10 9" width="10" height="9"><path d="M5 0 10 9H0Z" fill="currentColor" /></svg><span>172</span><small>since you placed</small></span>;
/* ---- B2. The recap: five cards told like a story, the last one to share */
export const Recap = () => (
  <div className="cf-over cf-recap"><img className="cf-recap-bg" src={`${F}/kick-flight.webp`} alt="" /><div className="cf-recap-in">
    <div className="cf-story">{[1, 1, 1, 1, 1].map((_, i) => <i key={i} data-on="" />)}</div>
    <div className="cf-recap-top"><span>Your Season 3</span><span>5 of 5</span></div>
    <div className="cf-recap-me"><Season tier="volt" season={3} studs={2} s={112} /><div><h1>Volt I</h1><p>1,490, above 78% of players</p></div></div>
    <div className="cf-recap-card"><Climb h={250} live={false} /></div>
    <dl className="cf-facts">{([["24–17", "Won and lost"], ["6", "Best run"], ["Top Bins", "Your game, 5–1"], ["13–9", "Against Finn"]] as const).map(([b, l]) => <div key={l}><dt>{l}</dt><dd>{b}</dd></div>)}</dl>
    <div className="cf-recap-m"><Tile type="freekick" s={48} /><div><small>Moment of the season</small><p>Last kick, top corner, a perfect 200</p></div></div>
    <div className="cf-two"><Button variant="secondary" size={52} block>What’s next</Button><Button variant="gold" size={52} block>Share</Button></div>
  </div></div>
);
/* ---- placements */
export const SeasonHome = () => <Strip tone="gold" art={<Season tier="volt" season={3} s={52} />} title="Final week, 5 days left" line="Finish here and keep Volt" />;
export const SeasonCabinet = () => <Sec title="Seasons" more="All 3"><ul className="cf-cab jz-lit"><li><Season tier="volt" season={3} studs={2} s={84} /><b>Volt I</b><span>Now, 23 wins</span></li><li><Season tier="volt" season={2} studs={3} s={84} /><b>Volt III</b><span>31 wins</span></li><li><Season tier="charge" season={1} studs={1} s={84} /><b>Charge I</b><span>12 wins</span></li></ul></Sec>;
export const SeasonReport = () => <Report><Outcome /><Sides /><Rating emblem={<Season tier="volt" season={3} studs={2} s={60} />} extra={<div className="cf-season-row"><span>Season 3, 5 days left</span><span>24 of 30 wins to a third stud</span></div>} /><Games /><Moment /><Pools /></Report>;

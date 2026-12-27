/** 1. Seasons: the season as a story, on a grey ground lit by the tier emblem. */
import { Button, Disc, Tile, tierName } from "../../source/kit";
import { Games, Moment, Move, Outcome, Pools, Rating, Report, Sec, Sides, Strip } from "../../source/parts";
import { Back, Big, Emb, LIGHT, Lights, v, type T } from "./parts";
/* ---- 1. The season so far */
const R = [1318, 1331, 1322, 1337, 1349, 1340, 1352, 1366, 1358, 1349, 1361, 1374, 1386, 1377, 1391, 1403, 1395, 1409, 1421, 1434, 1425, 1417, 1429, 1442, 1455, 1467, 1480, 1494, 1485, 1476, 1467, 1460, 1469, 1478, 1474, 1490];
const Climb = ({ h }: { h: number }) => {
  const W = 358, lo = 1290, hi = 1530, wk = (W - 12) / 8, x = (i: number) => 8 + (0.5 + (i / 35) * 6.75) * wk, y = (r: number) => h - 26 - ((r - lo) / (hi - lo)) * (h - 30), d = R.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r).toFixed(1)}`).join("");
  return <svg className="cf-climb r2-climb" viewBox={`0 0 ${W} ${h}`} role="img" aria-label="Your rating through the season"><defs><linearGradient id="r2c" x2="0" y2="1"><stop stopColor="var(--t1)" stopOpacity=".6" /><stop offset="1" stopColor="var(--t1)" stopOpacity="0" /></linearGradient></defs>
    {([[1500, "Surge III"], [1400, "Volt I"]] as const).map(([r, l]) => <g key={l}><line x1="0" x2={W} y1={y(r)} y2={y(r)} stroke="#fff" strokeOpacity=".22" strokeDasharray="3 5" /><text x="10" y={y(r) - 6}>{l}</text></g>)}
    <path d={`${d}V${h - 26}H${x(0)}Z`} fill="url(#r2c)" /><path d={d} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
    {([[0, "Placed 1,318", 2, 21, "start"], [27, "Best 1,494", -8, -9, "end"]] as const).map(([i, l, dx, dy, a]) => <g key={l}><circle cx={x(i)} cy={y(R[i]!)} r="5" fill="#2A303B" stroke="#fff" strokeWidth="2.5" /><text x={x(i) + dx} y={y(R[i]!) + dy} textAnchor={a} className="p">{l}</text></g>)}
    <circle cx={x(35)} cy={y(1490)} r="6.5" fill="var(--t1)" stroke="#fff" strokeWidth="2.5" />
    {Array.from({ length: 8 }, (_, i) => <text key={i} x={8 + (i + 0.5) * wk} y={h - 7} textAnchor="middle" className={i === 7 ? "p" : ""}>{i ? i + 1 : "Week 1"}</text>)}</svg>;
};
const short = () => innerHeight < 700;
export const Season = () => (
  <Back t="volt" at="24% 17%" title="Season 3" right="5 days left" foot={<Button variant="gold" size={52} block>Find a match</Button>}>
    <div className="r2-top"><Emb t="volt" s={short() ? 116 : 148} /><div><h2>Volt I</h2><b>1,490</b><i className="r2-bar"><u style={{ width: "90%" }} /></i><p>10 to Surge III</p></div></div>
    <div className="r2-p r2-climb-p"><Climb h={short() ? 154 : 236} /></div>
    <h2 className="cf-small l">Still to play for</h2>
    <ul className="r2-p r2-goals">
      <li><Emb t="surge" s={46} /><div><h3>Surge III</h3><p>About two wins away</p></div><b>10</b></li>
      <li><Emb t="volt" s={46} /><div><h3>Your best this season</h3><p>1,494, in week 6</p></div><b>4</b></li>
      <li><Disc id="kez" s={42} /><div><h3>Pass Kez</h3><p>First of your friends</p></div><b>45</b></li>
    </ul>
  </Back>
);
/* ---- 2. The end: five cards, the last one to share. No graph; the emblem is the picture */
export const END: Record<T, [string, string, string]> = { spark: ["Spark I", "884", "12%"], charge: ["Charge I", "1,071", "31%"], volt: ["Volt I", "1,490", "78%"], surge: ["Surge II", "1,702", "91%"], storm: ["Storm III", "1,968", "97%"], lightning: ["Lightning", "2,214", "99%"], top500: ["Top 500", "2,391", "99%"] };
export const Recap = ({ t = "volt", fixed }: { t?: T; fixed?: boolean }) => { const [l, r, p] = END[t]; return (
  <Back t={t} at="50% 27%" bg={fixed ? LIGHT.volt : undefined} foot={<div className="cf-two"><Button variant="secondary" size={52} block>What’s next</Button><Button variant="gold" size={52} block>Share</Button></div>}>
    <div className="cf-story">{[1, 2, 3, 4, 5].map((i) => <i key={i} data-on="" />)}</div>
    <div className="cf-recap-top"><span>Your Season 3</span><span>5 of 5</span></div>
    <div className="r2-hero"><Emb t={t} s={short() ? 214 : 292} /></div>
    <div className="r2-hero-t">{/I/.test(l) ? <Lights l={l} w={92} /> : null}<h1>{l}</h1><p>{r}, above {p} of players</p></div>
    <dl className="cf-facts r2-facts">{([["24–17", "Won and lost"], ["6", "Wins in a row"], ["Top Bins", "Your best game"], ["13–9", "Against your rival"]] as const).map(([b, q]) => <div className="r2-p" key={q}><dt>{q}</dt><dd>{b}</dd></div>)}</dl>
    {short() ? null : <div className="r2-p r2-mom"><Tile type="freekick" s={46} /><div><small>Moment of the season</small><p>Last kick, top corner, a perfect 200</p></div></div>}
  </Back>
); };
/* ---- placements */
export const Home = () => <Strip art={<Emb t="volt" s={52} />} title="Final week, 5 days left" line="See your season so far" />;
const Past = ({ t, l, a, b }: { t: T; l: string; a: string; b: string }) => <li><Emb t={t} s={84} /><Lights l={l} w={50} /><b>{l}</b><span>{a}</span><span>{b}</span></li>;
export const Career = () => <Sec title="Seasons" more="All 3"><ul className="cf-cab jz-lit r2-cab"><Past t="volt" l="Volt I" a="Season 3, now" b="23 wins" /><Past t="volt" l="Volt III" a="Season 2" b="31 wins" /><Past t="charge" l="Charge I" a="Season 1" b="12 wins" /></ul></Sec>;
export const SeasonRating = () => <Rating emblem={<Emb t="volt" s={58} />} extra={<div className="cf-season-row"><span>Season 3, 5 days left</span><span>4 off your season best</span></div>} />;
export const Rep = () => <Report><Outcome /><Sides /><SeasonRating /><Games /><Moment /><Pools /></Report>;
export { Big, Move, tierName, v };

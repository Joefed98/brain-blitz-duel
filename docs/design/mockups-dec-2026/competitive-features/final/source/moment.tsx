/** 4. Best moment: why it mattered comes first, the opponent is hidden until you choose otherwise, and a game with no replay gets a result card. */
import { Button, Disc, Icon, Name, Tile } from "../../source/kit";
import { F, Games, Moment, Outcome, Rating, Report, Sec, Sides, Strip, Thumb } from "../../source/parts";
import { Emb, Page, small } from "./parts";
const Tri = ({ w }: { w: number }) => <svg viewBox="0 0 12 14" width={w} height={w * 1.16}><path d="M1 1v12l10-6Z" fill="currentColor" /></svg>;
const Anon = () => <span className="fn-anon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="12" cy="8.5" r="4.5" /><path d="M3 23c0-5.5 4-8.5 9-8.5s9 3 9 8.5Z" /></svg></span>;
const WHY = "First 200 in Top Bins", WHAT = "Last kick, top corner";
export const Bug = () => <div className="cf-bug fn-bug"><Disc id="me" s={30} /><Name id="me" /><b>1–1</b><span className="fn-opp">Opponent</span><Anon /><small>Game 3 of 3</small></div>;
export const Cap = ({ t = WHY, w = `${WHAT}, and it won the match` }: { t?: string; w?: string }) => <div className="cf-cap"><small>Top Bins</small><h2>{t}</h2><p>{w}</p></div>;
/** The moment inside another page. */
export const Shot = ({ h }: { h: number }) => <div className="fn-shot" style={{ height: h }}><img src={`${F}/kick-flight.webp`} alt="" /><span className="cf-play"><Tri w={24} /></span><b>200</b></div>;
export const Best = () => <Moment><p>First 200 in Top Bins, and it won the match</p></Moment>;
export const Clip = () => (
  <div className="cf-over cf-clip r2-clip fn-clip"><img className="cf-clip-bg" src={`${F}/kick-flight.webp`} alt="" />
    <div className="cf-clip-in"><div className="cf-clip-h"><span className="cf-back"><Icon name="close" size={24} /></span><h1>Best moment</h1></div>
      <Bug /><span style={{ flex: 1 }} /><Cap />
      <div className="cf-scrub"><i><u style={{ width: "62%" }} /></i><span>0:03 of 0:06</span></div>
      <div className="cf-pick"><Thumb src="kick-hit" w={56} h={70} play={false} /><Thumb src="kick-strike" w={56} h={70} play={false} /><span className="cf-pick-t"><Tile type="wordsmith" s={56} /></span><p>Three to choose from</p></div>
      <div className="cf-row fn-hide"><div><b>Opponent hidden</b><small>Only your name is on the clip</small></div><span className="cf-sw" data-off="" /></div>
      <div className="cf-two"><Button variant="secondary" size={52} block>Save</Button><Button variant="gold" size={52} block>Share clip</Button></div></div></div>
);
/* ---- the collection: the reason is the title; the sixth kind has no play button because there is nothing to play */
const SET: [string, string, string, string, string, string][] = [["kick-flight", "First 200 in Top Bins", "Top Bins", "200", "Today", "60% 22%"], ["wavefront", "Ended a run of four losses", "Wavefront", "171", "Yesterday", "50% 0%"], ["", "Your fastest yet, in 0:41", "Crowns", "200", "23 December", ""], ["slipstream", "Won it from 0–1 down", "Slipstream", "176", "21 December", "70% 80%"], ["ricochet", "New personal best", "Moon Climb", "178", "18 December", "50% 30%"], ["matchup", "Beat a Storm player", "Gemstone", "200", "12 December", "50% 50%"]];
export const Album = () => (
  <Page title="Moments" right="41 kept"><div className="cf-chips">{["Newest", "Pinned", "Season 3", "Firsts"].map((c, i) => <span key={c} data-on={i ? undefined : ""}>{c}</span>)}</div>
    <div className="cf-album">{SET.map(([src, t, g, s, d, pos], i) => <div key={g} className="cf-card r2-mini" data-won={i ? undefined : ""}><div className="cf-card-i" data-result={src ? undefined : ""}><img src={!src ? "/posters/queens.webp" : src === "matchup" ? "/posters/matchup.webp" : `${F}/${src}.webp`} alt="" style={{ objectPosition: pos }} /><div className="cf-card-top"><span>{g}</span><b>{s}</b></div>{src ? <span className="cf-play" data-s=""><Tri w={16} /></span> : <span className="fn-tag">Result</span>}<div className="cf-card-b"><h2>{t}</h2><p>{d}</p></div></div></div>)}</div></Page>
);
/* ---- the result card, for the puzzles that keep no replay */
export const Result = () => (
  <Page at="50% 26%" title="Best moment" right="23 December" foot={<div className="cf-two"><Button variant="secondary" size={52} block>Save</Button><Button variant="gold" size={52} block>Share card</Button></div>}>
    <div className="fn-result jz-lit"><div className="fn-result-art"><img src="/posters/queens.webp" alt="" /><span>Crowns</span></div>
      <div className="fn-result-b"><h1>Your fastest yet</h1><p>Solved in 0:41, six seconds quicker than before</p>
        <div className="fn-pair"><div><b>200</b><small>Score</small></div><div><b>0:41</b><small>Time</small></div><div><b>2–0</b><small>Match won</small></div></div>
        <div className="fn-by"><Disc id="me" s={36} /><Name id="me" /><Emb t="volt" s={36} /></div></div></div>
    <p className="cf-lead">Crowns has no replay, so this is a card, not a clip.</p>
  </Page>
);
export const Landing = () => (
  <Page cls="cf-landp r2-landp" foot={<Button variant="gold" size={52} block>Take the same kicks</Button>}>
    <div className="cf-land"><img src={`${F}/kick-cheer.webp`} alt="" /><Bug /><span className="cf-play"><Tri w={26} /></span><Cap t={WHY} /></div>
    <div className="cf-land-t"><Disc id="me" s={48} /><div><h2><Name id="me" /></h2><p>Won 2–1 with a perfect 200 on the last game</p></div></div>
    <p className="cf-lead">The same ten kicks, dealt again for you. No account needed.</p>
  </Page>
);
/* ---- placements */
export const Replay = () => <div className="cf-replay fn-replay"><img src={`${F}/kick-flight.webp`} alt="" /><div className="cf-replay-t"><div><small>Best moment</small><h2>{WHY}</h2><p>{WHAT}</p></div><Button variant="secondary" size={44}>Share</Button></div><span className="cf-play" data-s=""><Tri w={18} /></span></div>;
export const Home = () => <Strip art={<Thumb src="kick-hit" w={48} h={52} pos="100% 22%" />} title={WHY} line="Your moment of the week" />;
export const Career = () => <Sec title="Moments" more="All 41"><div className="cf-shelf">{[SET[0]!, SET[1]!, SET[3]!].map(([src, t, g, , , pos]) => <div key={src}><Thumb src={src} w="100%" h={132} pos={pos} /><b>{t}</b><span>{g}</span></div>)}</div></Sec>;
export const Rep = () => <Report><Outcome /><Sides /><Replay /><Rating emblem={<Emb t="volt" s={54} />} /><Games /></Report>;
/** One picture of the clip itself. */
export const Film = ({ src, cap, end }: { src: string; cap: string; end?: number }) => { const last = cap === WHAT; return <div className="cf-film"><img src={src} alt="" /><Bug />{end ? null : <Cap t={last ? WHY : cap} w={last ? WHAT : "Level at one game each"} />}{end ? <div className="cf-film-end" style={{ opacity: end }}><b>200</b><h2>{WHY}</h2><p>TheInventor_2026 won 2–1</p><span className="jz-wordmark-text">Joulz</span><small>joulz.uk</small></div> : null}</div>; };

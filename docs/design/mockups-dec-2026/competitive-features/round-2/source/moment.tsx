/** 4. Best moment: round one's clip, and its collection of the different games. */
import { Button, Disc, Icon, Name, Tile, name } from "../../source/kit";
import { F, Games, Outcome, Page, Rating, Report, Sec, Sides, Strip, Thumb } from "../../source/parts";
import { Bug, Cap, Replay } from "../../source/moment";
import { Emb } from "./parts";
const Tri = ({ w }: { w: number }) => <svg viewBox="0 0 12 14" width={w} height={w * 1.16}><path d="M1 1v12l10-6Z" fill="currentColor" /></svg>;
export const Clip = () => (
  <div className="cf-over cf-clip r2-clip"><img className="cf-clip-bg" src={`${F}/kick-flight.webp`} alt="" />
    <div className="cf-clip-in"><div className="cf-clip-h"><span className="cf-back"><Icon name="close" size={24} /></span><h1>Best moment</h1></div>
      <Bug /><span style={{ flex: 1 }} /><Cap />
      <div className="cf-scrub"><i><u style={{ width: "62%" }} /></i><span>0:03 of 0:06</span></div>
      <div className="cf-pick"><Thumb src="kick-hit" w={56} h={70} play={false} /><Thumb src="kick-strike" w={56} h={70} play={false} /><span className="cf-pick-t"><Tile type="wordsmith" s={56} /></span><p>Three to choose from</p></div>
      <div className="cf-row"><span>Show their name</span><span className="cf-sw" /></div>
      <div className="cf-two"><Button variant="secondary" size={52} block>Save</Button><Button variant="gold" size={52} block>Share clip</Button></div></div></div>
);
const SET: [string, string, string, string, string, string][] = [["kick-flight", "Last kick, top corner", "Top Bins", "200", "Today", "60% 22%"], ["wavefront", "Boss down", "Wavefront", "200", "Yesterday", "50% 0%"], ["slipstream", "First over the line", "Slipstream", "200", "21 December", "70% 80%"], ["ricochet", "Reached the moon", "Moon Climb", "195", "18 December", "50% 30%"], ["orbit", "Every planet", "Orbit", "200", "12 December", "50% 40%"], ["bubble", "One big drop", "Coral Pop", "192", "9 December", "50% 20%"]];
export const Album = () => (
  <Page title="Moments" right="41 kept"><div className="cf-chips">{["Newest", "Pinned", "Season 3", "Perfect 200s"].map((c, i) => <span key={c} data-on={i ? undefined : ""}>{c}</span>)}</div>
    <div className="cf-album">{SET.map(([src, t, g, s, d, pos], i) => <div key={src} className="cf-card r2-mini" data-won={i ? undefined : ""}><div className="cf-card-i"><img src={`${F}/${src}.webp`} alt="" style={{ objectPosition: pos }} /><div className="cf-card-top"><span>{g}</span><b>{s}</b></div><span className="cf-play" data-s=""><Tri w={16} /></span><div className="cf-card-b"><h2>{t}</h2><p>{d}</p></div></div></div>)}</div></Page>
);
export const Landing = () => (
  <Page cls="cf-landp r2-landp" foot={<Button variant="gold" size={52} block>Take the same kicks</Button>}>
    <div className="cf-land"><img src={`${F}/kick-cheer.webp`} alt="" /><Bug /><span className="cf-play"><Tri w={26} /></span><Cap /></div>
    <div className="cf-land-t"><Disc id="me" s={48} /><div><h2><Name id="me" /></h2><p>Won 2–1 with a perfect 200 on the last game</p></div></div>
    <p className="cf-lead">The same ten kicks, dealt again for you. No account needed.</p>
  </Page>
);
export const Home = () => <Strip art={<Thumb src="kick-hit" w={48} h={52} pos="100% 22%" />} title="Your moment of the week" line="Last kick, top corner" />;
export const Career = () => <Sec title="Moments" more="All 41"><div className="cf-shelf">{SET.slice(0, 3).map(([src, t, g, , , pos]) => <div key={src}><Thumb src={src} w="100%" h={132} pos={pos} /><b>{t}</b><span>{g}</span></div>)}</div></Sec>;
export const Rep = () => <Report><Outcome /><Sides /><Replay /><Rating emblem={<Emb t="volt" s={54} />} /><Games /></Report>;
export { name };

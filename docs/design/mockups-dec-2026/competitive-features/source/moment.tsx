/** 4. Best moment. A: the clip. B: the card. Every picture is a stored run played back by the app's own replay drawer (film.ts). */
import { Button, Disc, Icon, Name, Tile, name } from "./kit";
import { Emb, F, Games, Outcome, Page, Rating, Report, Sec, Sides, Strip, Thumb } from "./parts";
/** The score bug and the caption that are part of the clip itself. */
export const Bug = ({ game = "Game 3 of 3" }: { game?: string }) => <div className="cf-bug"><Disc id="me" s={30} /><Name id="me" /><b>1–1</b><Name id="finn" /><Disc id="finn" s={30} /><small>{game}</small></div>;
export const Cap = ({ t = "Last kick, top corner" }: { t?: string }) => <div className="cf-cap"><small>Top Bins</small><h2>{t}</h2></div>;
export const Clip = () => (
  <div className="cf-over cf-clip"><img className="cf-clip-bg" src={`${F}/kick-flight.webp`} alt="" />
    <div className="cf-clip-in"><div className="cf-clip-h"><span className="cf-back"><Icon name="close" size={24} /></span><h1>Best moment</h1></div>
      <Bug /><span style={{ flex: 1 }} /><Cap />
      <div className="cf-scrub"><i><u style={{ width: "62%" }} /></i><span>0:03 of 0:06</span></div>
      <div className="cf-pick"><Thumb src="kick-hit" w={56} h={70} play={false} /><Thumb src="kick-strike" w={56} h={70} play={false} /><span className="cf-pick-t"><Tile type="wordsmith" s={56} /></span><p>Three to choose from</p></div>
      <div className="cf-row"><span>Show Finn’s name</span><span className="cf-sw" /></div>
      <div className="cf-two"><Button variant="secondary" size={52} block>Save</Button><Button variant="gold" size={52} block>Share clip</Button></div></div></div>
);
/** What a friend who taps the link sees. */
export const Landing = () => (
  <Page cls="cf-landp" foot={<Button variant="gold" size={52} block>Take the same kicks</Button>}>
    <div className="cf-land"><img src={`${F}/kick-cheer.webp`} alt="" /><Bug /><span className="cf-play"><svg viewBox="0 0 12 14" width="26" height="30"><path d="M1 1v12l10-6Z" fill="currentColor" /></svg></span><Cap /></div>
    <div className="cf-land-t"><Disc id="me" s={48} /><div><h2>{name("me")}</h2><p>Won 2–1 with a perfect 200 on the last game</p></div></div>
    <p className="cf-lead">The same ten kicks, dealt again for you. No account needed.</p>
  </Page>
);
/* ---- B. The card */
export const Card = ({ src = "kick-flight", t = "Last kick, top corner", g = "Top Bins", s = "200", big = true, k = "041", pos = "50% 22%" }: { src?: string; t?: string; g?: string; s?: string; big?: boolean; k?: string; pos?: string }) => (
  <div className="cf-card" data-big={big ? "" : undefined} data-won={big || src === "kick-flight" ? "" : undefined}><div className="cf-card-i"><img src={`${F}/${src}.webp`} alt="" style={{ objectPosition: pos }} /><div className="cf-card-top"><span>{g}</span><b>{s}</b></div><div className="cf-card-b"><h2>{t}</h2>{big ? <><p>To win the decider 200–188</p><div className="cf-card-w"><Disc id="me" s={34} /><span><Name id="me" /><small>27 December, Season 3</small></span><Emb t="volt" s={36} /></div></> : <p>No. {k}</p>}</div></div></div>
);
export const CardPage = () => <Page title="Best moment" right="No. 041" foot={<div className="cf-two"><Button variant="secondary" size={52} block>Watch it</Button><Button variant="gold" size={52} block>Share card</Button></div>}><div className="cf-card-wrap"><Card /></div><div className="cf-row jz-lit"><span>Pin to my player card</span><span className="cf-sw" data-off="" /></div></Page>;
const SET: [string, string, string, string, string, string][] = [["kick-flight", "Last kick, top corner", "Top Bins", "200", "041", "60% 22%"], ["wavefront", "Boss down", "Wavefront", "200", "038", "50% 0%"], ["slipstream", "First over the line", "Slipstream", "200", "033", "70% 80%"], ["ricochet", "Reached the moon", "Moon Climb", "195", "029", "50% 30%"], ["orbit", "Every planet", "Orbit", "200", "024", "50% 40%"], ["bubble", "One big drop", "Coral Pop", "192", "017", "50% 20%"]];
export const Album = () => <Page title="Moments" right="41 kept"><div className="cf-chips">{["Newest", "Pinned", "Season 3", "Perfect 200s"].map((c, i) => <span key={c} data-on={i ? undefined : ""}>{c}</span>)}</div><div className="cf-album">{SET.map(([src, t, g, s, k, pos]) => <Card key={src} src={src} t={t} g={g} s={s} k={k} pos={pos} big={false} />)}</div></Page>;
/* ---- placements */
export const MomentHome = () => <Strip art={<Thumb src="kick-hit" w={48} h={52} pos="100% 22%" />} title="Your moment of the week" line="Last kick, top corner, a perfect 200" />;
export const MomentCareer = () => <Sec title="Moments" more="All 41"><div className="cf-shelf">{SET.slice(0, 3).map(([src, t, g, , , pos]) => <div key={src}><Thumb src={src} w="100%" h={132} pos={pos} /><b>{t}</b><span>{g}</span></div>)}</div></Sec>;
export const MomentReport = () => <Report><Outcome /><Sides /><Replay /><Rating /><Games /></Report>;
export const Replay = () => <div className="cf-replay"><img src={`${F}/kick-flight.webp`} alt="" /><div className="cf-replay-t"><div><small>Best moment</small><h2>Last kick, top corner</h2></div><Button variant="secondary" size={44}>Share</Button></div><span className="cf-play" data-s=""><svg viewBox="0 0 12 14" width="18" height="21"><path d="M1 1v12l10-6Z" fill="currentColor" /></svg></span></div>;
/** One picture of the clip itself: the game's frame, the score, the caption; `end` is the last card. */
export const Film = ({ src, cap, end }: { src: string; cap: string; end?: number }) => <div className="cf-film"><img src={src} alt="" /><Bug />{end ? null : <Cap t={cap} />}{end ? <div className="cf-film-end" style={{ opacity: end }}><b>200</b><h2>Wins it on the last kick</h2><p>{name("me")} 2–1 {name("finn")}</p><span className="jz-wordmark-text">Joulz</span><small>joulz.uk</small></div> : null}</div>;

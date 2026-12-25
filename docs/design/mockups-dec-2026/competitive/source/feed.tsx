/** 1. The event feed: A the wire, B highlights, C rivals. */
import type { CSSProperties, ReactNode } from "react";
import { Button, Disc, Icon, Live, Name, PC, Sec, Tier, Tile, Up, Head, Eye, name, n, puzzleName, tierName, who } from "./kit";

type Kind = "challenge" | "tier" | "result" | "best" | "event" | "king" | "live" | "near" | "you" | "add";
interface Ev { k: Kind; id?: string; b: ReactNode; s: string; r?: ReactNode; c: string; big?: string; act?: string; art?: string; game?: string }
const G = (t: string) => puzzleName(t as never);
/** Eight things that happened, newest first. Each one can be read from a dated row the server already keeps. */
export const events = (): Ev[] => [
  { k: "challenge", id: "kez", b: <>challenged you at <em>{G("matchup")}</em></>, s: "2 min ago. Beat 171", r: <Tile type="matchup" s={40} />, c: "#FF9F1C", big: "171", act: "Beat it", art: "matchup" },
  { k: "live", id: "maya", b: <>is in a rated match</>, s: "Game 2 of 3, leading 1–0", r: <Live />, c: "#FF3B5C", big: "1–0", act: "Watch", art: "hover" },
  { k: "tier", id: "bea", b: <>reached <em>Surge III</em></>, s: "12 min ago. Now 1,503", r: <Tier r={1503} s={38} />, c: "#22E4FF", big: "Surge III", act: "See card", art: "" },
  { k: "best", id: "kit", b: <>set a new best at <em>{G("racing")}</em></>, s: "26 min ago. 188, you have 171", r: <b className="fig">188</b>, c: "#FF4D6D", big: "188", act: "Beat it", art: "racing" },
  { k: "event", b: <><em>Evening Arena</em> is open for entries</>, s: "Starts 8:00 pm. Free, Mixed", r: <span className="go">Enter</span>, c: "#8A65F0", big: "8:00 pm", act: "Enter", art: "tour" },
  { k: "result", id: "finn", b: <>beat {name("priya")}</>, s: "41 min ago. Rated, 2–1", r: <b className="fig">2–1</b>, c: "#3DDC84", big: "2–1", act: "See it", art: "queens" },
  { k: "king", id: "mar", b: <>is King of the Hill at <em>{G("snake")}</em></>, s: "1 h ago. 194 to beat this week", r: <Tile type="snake" s={40} />, c: "#F2B84B", big: "194", act: "Take it", art: "snake" },
  { k: "you", id: "me", b: <>earned <em>Hot Streak</em></>, s: "Yesterday. 5 rated wins in a row", r: <img className="bdg" src="/identity/badges/hot-streak.webp" alt="" />, c: "#3DDC84" },
];
/** With no friends: only public or your own. */
export const lonely = (): Ev[] => {
  const e = events();
  return [
    e[4]!, e[6]!,
    { k: "near", id: "sol", b: <>is 30 ahead of you</>, s: "Next above you on the UK board", r: <Tier r={1512} s={38} />, c: "#22E4FF", big: "30", act: "See the board", art: "" },
    { k: "live", id: "mar", b: <>is in a rated match</>, s: "Surge III, game 1 of 3", r: <Live />, c: "#FF3B5C", big: "Live", act: "Watch", art: "racing" },
    e[7]!,
  ];
};
const Face = ({ e, s = 40 }: { e: Ev; s?: number }) => (e.id ? <Disc id={e.id} s={s} /> : <span className="evt" style={{ width: s, height: s }}><img src="/nav/tournaments-2x.webp" alt="" /></span>);
const Row = ({ e }: { e: Ev }) => (
  <div className="fr" data-k={e.k} style={{ "--c": e.c } as CSSProperties}><Face e={e} /><div className="fr-t"><p>{e.id ? <b>{e.id === "me" ? "You" : name(e.id)}</b> : null} {e.b}</p><small>{e.s}</small></div><span className="fr-r">{e.r}</span></div>
);
const AddRow = () => <div className="fr add"><span className="evt" style={{ width: 40, height: 40 }}><Icon name="addfriend" size={22} /></span><div className="fr-t"><p><b>Add a friend</b></p><small>Their results, bests and challenges land here</small></div><span className="fr-r"><Icon name="chevron-right" size={20} /></span></div>;

/* ---- A. The wire */
export const WireStrip = ({ solo }: { solo?: boolean }) => { const e = solo ? lonely()[0]! : events()[0]!; return (
  <div className="wire" style={{ "--c": e.c } as CSSProperties}><Face e={e} s={34} /><p>{e.id ? <b>{name(e.id)}</b> : null} {e.b}</p><span className="wire-n">{solo ? 4 : 7} more<Icon name="chevron-right" size={16} /></span></div>); };
export const WirePanel = ({ solo }: { solo?: boolean }) => <Sec title="Happening now" more="All"><div className="pn rows">{(solo ? lonely() : events()).slice(0, 4).map((e, i) => <Row key={i} e={e} />)}</div></Sec>;
export const WirePage = ({ solo, open }: { solo?: boolean; open?: boolean }) => (
  <div className="pg"><Head title="Happening now" /><div className="chips"><span data-on="">Everything</span><span>Friends</span><span>Rated</span><span>Events</span></div>
    <div className="pn rows">{solo ? <><AddRow />{lonely().map((e, i) => <Row key={i} e={e} />)}</> : events().map((e, i) => <Row key={i} e={e} />)}</div>
    {solo ? <p className="end">That’s everything from today.</p> : null}
    {open ? <><div className="sheet-dim" /><div className="sheet" style={{ "--c": "#FF9F1C" } as CSSProperties}>
      <div className="sh-h"><Disc id="kez" s={56} /><div><Name id="kez" className="sh-n" /><small>Challenged you 2 min ago</small></div></div>
      <div className="sh-g"><Tile type="matchup" s={84} /><div><h3>{G("matchup")}</h3><p>Same board, same clock. {name("kez")} scored</p><b className="huge">171</b></div></div>
      <Button variant="gold" size={56} block>Play it now</Button><div className="sh-2"><span className="pill">Later</span><span className="pill">{"See "}{name("kez").length > 10 ? "player" : name("kez")}</span></div></div></> : null}
  </div>
);

/* ---- B. Highlights */
const bg = (e: Ev) => (e.art && e.art !== "tour" ? `url(/posters/${e.art}.webp)` : "none");
const Hi = ({ e, wide }: { e: Ev; wide?: boolean }) => (
  <div className={wide ? "hi wide" : "hi"} style={{ "--c": e.c } as CSSProperties}>
    <div className={e.art === "tour" ? "hi-a cup" : "hi-a"} style={{ backgroundImage: bg(e) }}>{e.k === "tier" || e.k === "near" ? <Tier r={e.k === "near" ? 1512 : 1503} s={wide ? 92 : 84} /> : null}{e.k === "live" ? <Live /> : null}</div>
    <div className="hi-b"><b className="hi-n" data-w={(e.big ?? "").length > 6 ? "" : undefined}>{e.big}</b><div className="hi-w"><Face e={e} s={26} /><p>{e.id ? <Name id={e.id} /> : null}<span>{HI[e.k]}</span></p></div><span className="pill">{e.act}</span></div>
  </div>
);
const HI: Record<Kind, string> = { challenge: "challenged you", live: "is playing now", tier: "went up a tier", best: "has a new best", event: "Evening Arena opens", result: "won a rated match", king: "is King of the Hill", near: "ahead of you", you: "", add: "" };
export const HiShelf = ({ solo }: { solo?: boolean }) => <Sec title="Highlights" more="All"><div className="shelf" data-off="">{(solo ? lonely().filter((e) => e.big) : events().filter((e) => e.big)).slice(0, 5).map((e, i) => <Hi key={i} e={e} />)}</div></Sec>;
export const HiStack = ({ solo }: { solo?: boolean }) => <Sec title="Highlights" more="All">{(solo ? lonely().filter((e) => e.big) : [events()[1]!, events()[2]!, events()[4]!]).slice(0, 3).map((e, i) => <Hi key={i} e={e} wide />)}</Sec>;
/** B's tap: no stop on the way, straight to the start of the game with the score to beat. */
export const HiTap = () => (
  <div className="pg tap" style={{ "--c": "#FF9F1C" } as CSSProperties}><Head title={G("matchup")} /><div className="tap-a" style={{ backgroundImage: "url(/posters/matchup.webp)" }} />
    <div className="tap-v"><div><Disc id="kez" s={52} /><Name id="kez" /><b className="huge">171</b></div><span>to beat</span><div><Disc id="me" s={52} /><Name id="me" /><b className="huge q">–</b></div></div>
    <p className="mut c">Same board and the same clock as {name("kez")}. One go.</p><Button variant="gold" size={56} block>Start</Button></div>
);

/* ---- C. Rivals */
const lad = (solo?: boolean) => (solo ? ["jo", "me", "sol", "mar"] : ["kit", "jo", "me", "maya", "sol"]);
const RIV = (solo?: boolean) => solo
  ? [{ id: "sol", t: <>is next above you. <em>30 to catch</em></>, s: "UK board, one place up", v: <Tier r={1512} s={34} /> }, { id: "jo", t: <>is next below. <em>15 behind you</em></>, s: "UK board, one place down", v: <Tier r={1467} s={34} /> }]
  : [{ id: "sol", t: <><em className="bad">passed you</em> with a 2–0 win</>, s: "4 min ago. 30 ahead", v: <Up v={-30} /> }, { id: "maya", t: <>is playing now. <em>7 ahead</em></>, s: "Game 2 of 3, leading 1–0", v: <Live /> }, { id: "jo", t: <>is <em>15 behind you</em></>, s: "Won twice today", v: <Up v={15} /> }, { id: "kit", t: <>beat your best at <em>{G("racing")}</em></>, s: "26 min ago. 188 to your 171", v: <Tile type="racing" s={38} /> }, { id: "kez", t: <>challenged you at <em>{G("matchup")}</em></>, s: "2 min ago. Beat 171", v: <Tile type="matchup" s={38} /> }];
export const Ladder = ({ solo }: { solo?: boolean }) => { const ids = lad(solo), lo = solo ? 1455 : 1443, hi = solo ? 1572 : 1520, at = (r: number) => `${6 + ((r - lo) / (hi - lo)) * 88}%`; return (
  <div className="lad"><i className="lad-l" /><i className="lad-t" style={{ left: at(1500) }}><img src="/identity/emblems/surge.webp" alt="Surge III" /><span>1,500</span></i>
    {ids.map((id, i) => <div key={id} className="lad-p" data-me={id === "me" ? "" : undefined} data-up={i % 2 && id !== "me" ? "" : undefined} style={{ left: at(who(id).rating) }}><Disc id={id} s={id === "me" ? 44 : 32} /><b>{n(who(id).rating)}</b></div>)}</div>); };
const RivRow = ({ r }: { r: ReturnType<typeof RIV>[number] }) => <div className="fr" style={{ "--c": PC[r.id] } as CSSProperties}><Disc id={r.id} s={40} /><div className="fr-t"><p><b>{name(r.id)}</b> {r.t}</p><small>{r.s}</small></div><span className="fr-r">{r.v}</span></div>;
export const RivBox = ({ solo, rows = 1 }: { solo?: boolean; rows?: number }) => <Sec title={solo ? "Around you" : "Your rivals"} more="All"><div className="pn rows"><Ladder {...(solo ? { solo } : {})} />{RIV(solo).slice(0, rows).map((r) => <RivRow key={r.id} r={r} />)}{solo && rows > 1 ? <AddRow /> : null}</div></Sec>;
export const RivTap = () => (
  <div className="pg h2h" style={{ "--a": PC.me, "--b": PC.sol } as CSSProperties}><Head title="Head to head" />
    <div className="h2-t"><div><Disc id="me" s={72} /><Name id="me" /><b>1,482</b><span>{tierName(1482)}</span></div><i>30</i><div><Disc id="sol" s={72} /><Name id="sol" /><b>1,512</b><span>{tierName(1512)}</span></div></div>
    <p className="c big2">{name("sol")} passed you 4 min ago</p>
    <div className="pn h2-s"><h3>Rated matches between you</h3><div className="h2-b"><b>3</b><i><u style={{ width: "60%" }} /></i><b>2</b></div><div className="h2-l">{[["wordsmith", "2–1", true, "2 days ago"], ["hover", "0–2", false, "6 days ago"], ["flow", "2–0", true, "11 days ago"]].map(([g, sc, w, d]) => <div key={g as string}><Tile type={g as string} s={34} /><span>{w ? "You won" : "You lost"}</span><b>{sc}</b><small>{d}</small></div>)}</div></div>
    <Button variant="gold" size={56} block>Challenge {name("sol")}</Button><p className="mut c s">Friend challenges never change your rating.</p></div>
);
export const Items = ({ dir }: { dir: string }) => (
  <div className="pg items">{dir === "A" ? <div className="pn rows">{events().slice(0, 5).map((e, i) => <Row key={i} e={e} />)}</div> : dir === "B" ? <div className="shelf two">{events().slice(0, 4).map((e, i) => <Hi key={i} e={e} />)}</div> : <div className="pn rows"><Ladder />{RIV().slice(0, 4).map((r) => <RivRow key={r.id} r={r} />)}</div>}</div>
);

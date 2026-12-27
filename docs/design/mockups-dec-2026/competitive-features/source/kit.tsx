/** Shared by every page of this round: the cast, and the app's own components under short names. No app code is changed. */
import type { CSSProperties, ReactNode } from "react";
import { FitText } from "@/components/app/FitText";
import { Emblem } from "@/design/art";
import { Button, Icon } from "@/design/components";
import { GameTile } from "@/design/components/GameTile";
import { FullCard, MiniPlayerCard, PlayerBand, PlayerDisc } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import { puzzleName } from "@/lib/duel/catalogue";
import { tierFor } from "@/lib/rated/tiers";

export { Button, Emblem, FitName, FitText, FullCard, GameTile, Icon, MiniPlayerCard, PlayerBand, PlayerDisc, puzzleName };

export interface Who { id: string; name: string; colour: number; av: string; art: string; frame: string; nc?: string; rating: number; title: string; badges?: string[] }
const w = (id: string, name: string, colour: number, av: string, art: string, frame: string, rating: number, nc?: string, badges: string[] = [], title = "Rookie"): Who => ({ id, name, colour, av, art, frame, rating, title, badges, ...(nc ? { nc } : {}) });

/** The cast. `long` swaps every name for a realistic one at the 16-character limit. */
const LONG: Record<string, string> = { mar: "AlexandriaRiver1", kez: "Sam_Speedrunner1", maya: "MegaVoltage_2026", kit: "Quintessential_1", jo: "Thunderstruck_22", sol: "Lightning_Bolt_7", bea: "Electromagnetic9", finn: "FinnTheFearless_", priya: "NightOwl_Gaming_", nate: "Nathaniel_Woods1", ivy: "IvyLeagueGamer22", ravi: "RaviTheMagician_", lou: "LouLou_Wonders99", tess: "TesseractMaster1", omar: "OmarComesAgain_7" };
export const CAST: Record<string, Who> = {
  me: w("me", "TheInventor_2026", 4, "captain-joulz", "neon-skyline", "gold", 1482, undefined, ["hot-streak", "comeback-kid"], "Founding Player"),
  mar: w("mar", "Marlowe", 16, "flightpath", "galaxy", "diamond", 1559, undefined, ["century"], "Arena Champion"),
  kez: w("kez", "Kez", 0, "meteor", "static", "gold", 1534, undefined, ["champion"]),
  maya: w("maya", "Maya", 7, "orbit", "neon-circuit", "diamond", 1489),
  kit: w("kit", "Kit", 18, "iron-wall", "sunset", "obsidian", 1451),
  jo: w("jo", "Jo", 19, "apex", "grid-runner", "gold", 1467),
  sol: w("sol", "Sol", 5, "hover", "frost", "silver", 1512),
  bea: w("bea", "Bea", 8, "gemstone", "emerald", "bronze", 1503),
  finn: w("finn", "Finn", 14, "pinball", "neon-wave", "neon-circuit", 1398),
  priya: w("priya", "Priya_P", 3, "tempo", "crimson", "silver", 1420),
  // Six more for a full room of 16 (round 3).
  nate: w("nate", "Nate", 2, "hover", "static", "bronze", 1388), ivy: w("ivy", "Ivy", 10, "gemstone", "emerald", "silver", 1475), ravi: w("ravi", "Ravi_10", 1, "apex", "sunset", "gold", 1440),
  lou: w("lou", "Lou", 6, "orbit", "frost", "bronze", 1362), tess: w("tess", "Tess", 20, "pinball", "neon-wave", "silver", 1431), omar: w("omar", "Omar", 22, "meteor", "galaxy", "gold", 1498),
};
export let LONG_ON = false;
export const setLong = (v: boolean) => { LONG_ON = v; };
export const who = (id: string): Who => ({ ...CAST[id]!, name: LONG_ON && LONG[id] ? LONG[id]! : CAST[id]!.name });
export const name = (id: string) => who(id).name;
export const pcol = (id: string) => `var(--jz-player-${CAST[id]!.colour})`;
export const PC: Record<string, string> = { me: "#8A65F0", mar: "#0087C7", kez: "#DFD855", maya: "#76F4F4", kit: "#FF7F7F", jo: "#FFAF00", sol: "#8D97F4", bea: "#A7E9A4", finn: "#FF87FF", priya: "#D45389", nate: "#ED3920", ivy: "#00A85D", ravi: "#E3945F", lou: "#77C1DD", tess: "#FFCFEF", omar: "#00C73F" };
export const look = (p: Who) => ({ cardArt: `card-art.${p.art}`, frame: `frame.${p.frame}`, nameColour: p.nc ?? null, avatar: { id: p.av, colour: p.colour, gem: null } });
export const rank = (r: number) => ({ ...tierFor(r, null), rating: r });
export const card = (id: string) => {
  const p = who(id);
  return { kind: "card", name: p.name, look: look(p), playerNumber: 40 + p.colour, title: p.title, signature: null, rank: rank(p.rating), pins: p.badges ?? [] } as never;
};
export const ratedPlayer = (id: string) => {
  const p = who(id);
  return { userId: p.id, username: p.name, playerNumber: 40 + p.colour, look: look(p), title: p.title, badges: p.badges ?? [], rank: rank(p.rating), guest: false, deleted: false } as never;
};
export const n = (v: number) => v.toLocaleString("en-GB");
export const Disc = ({ id, s = 36 }: { id: string; s?: number }) => <PlayerDisc player={card(id)} size={s} />;
export const Name = ({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) => <FitName text={name(id)} className={`nm ${className ?? ""}`} {...((style ? { style } : {}) as object)} />;
export const Tile = ({ type, s = 44 }: { type: string; s?: number }) => <span className="tile" style={{ width: s, height: s }}><img src={`/tiles/${type}.webp`} alt={puzzleName(type as never)} /></span>;
export const Tier = ({ r, s = 28 }: { r: number; s?: number }) => <img className="emb" src={`/identity/emblems/${tierFor(r, null).tier}.webp`} alt={tierFor(r, null).label} style={{ width: s, height: s }} />;
export const tierName = (r: number) => tierFor(r, null).label;
export const Eye = ({ s = 16 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
export const Up = ({ v }: { v: number }) => <span className={v >= 0 ? "mv up" : "mv dn"}><svg viewBox="0 0 10 9" width="10" height="9" aria-hidden="true"><path d={v >= 0 ? "M5 0 10 9H0Z" : "M5 9 0 0H10Z"} fill="currentColor" /></svg>{Math.abs(v)}</span>;
export const WL = ({ won, s = 20 }: { won: boolean; s?: number }) => <span className={won ? "wl w" : "wl l"} style={{ width: s, height: s }} role="img" aria-label={won ? "Won" : "Lost"}><Icon name={won ? "check" : "close"} size={18} /></span>;
export const Live = ({ children = "Live" }: { children?: ReactNode }) => <span className="live">{children}</span>;
export const Head = ({ title, right, back = true }: { title: ReactNode; right?: ReactNode; back?: boolean }) => (
  <header className="hd">{back ? <span className="hd-back"><Icon name="back" size={22} /></span> : null}<h1><FitText>{title as string}</FitText></h1>{right ? <span className="hd-r">{right}</span> : null}</header>
);
export const Sec = ({ title, more, children }: { title: string; more?: string; children: ReactNode }) => (
  <section className="sec"><div className="sec-h"><h2>{title}</h2>{more ? <span className="more">{more}<Icon name="chevron-right" size={18} /></span> : null}</div>{children}</section>
);
export const TabBar = ({ on = "You" }: { on?: string }) => (
  <nav className="tb">{[["home", "Home"], ["games", "Games"], ["tournaments", "Compete"], ["shop", "Shop"], ["profile", "You"]].map(([i, l]) => <span key={l} data-on={l === on ? "" : undefined}><img src={`/nav/${i}-2x.webp`} alt="" />{l}</span>)}</nav>
);

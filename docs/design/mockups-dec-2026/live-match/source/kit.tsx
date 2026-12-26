/** The cast and small parts every page shares. App components are imported as they are. */
import type { CSSProperties, ReactNode } from "react";
import { FitText } from "@/components/app/FitText";
import { Button, Icon } from "@/design/components";
import { PlayerDisc } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import { tierFor } from "@/lib/rated/tiers";
export { Button, FitText, Icon };
interface Who { name: string; colour: number; av: string; art: string; frame: string; rating: number; title: string; hex: string; badges?: string[] }
/** Marlowe is the rival of the signed Match found picture; Priya and Sam are the signed TV show's. */
const CAST: Record<string, Who> = {
  me: { name: "TheInventor_2026", colour: 4, av: "captain-joulz", art: "neon-skyline", frame: "gold", rating: 1482, title: "Founding Player", hex: "#8A65F0", badges: ["hot-streak", "comeback-kid"] },
  mar: { name: "Marlowe", colour: 16, av: "flightpath", art: "galaxy", frame: "diamond", rating: 1559, title: "Arena Champion", hex: "#0087C7", badges: ["century"] },
  priya: { name: "Priya", colour: 3, av: "meteor", art: "sunset", frame: "obsidian", rating: 1420, title: "Rookie", hex: "#D45389" },
  sam: { name: "Sam", colour: 26, av: "orbit", art: "aurora", frame: "diamond", rating: 1512, title: "Rookie", hex: "#00BF9F" },
};
let long = false; export const setLong = (v: boolean) => { long = v; };
export const who = (id: string) => (long && id === "mar" ? { ...CAST[id]!, name: "AlexandriaRiver1" } : CAST[id]!);
export const nm = (id: string) => who(id).name;
const look = (p: Who) => ({ cardArt: `card-art.${p.art}`, frame: `frame.${p.frame}`, nameColour: null, avatar: { id: p.av, colour: p.colour, gem: null } });
const rank = (r: number) => ({ ...tierFor(r, null), rating: r });
export const ratedPlayer = (id: string) => { const p = who(id); return { userId: id, username: p.name, playerNumber: 40 + p.colour, look: look(p), title: p.title, badges: p.badges ?? [], rank: rank(p.rating), guest: false, deleted: false } as never; };
export { rank };
const card = (id: string) => { const p = who(id); return { kind: "card", name: p.name, look: look(p), playerNumber: 40 + p.colour, title: p.title, signature: null, rank: rank(p.rating), pins: p.badges ?? [] } as never; };
export const Disc = ({ id, s = 36, ring, dim }: { id: string; s?: number; ring?: string; dim?: boolean }) => <span className="disc" style={{ width: s, height: s, boxShadow: ring ? `0 0 0 ${Math.max(2, s * 0.045)}px ${ring}` : undefined, filter: dim ? "grayscale(1) brightness(.62)" : undefined }}><PlayerDisc player={card(id)} size={s} /></span>;
export const Name = ({ id, className = "", style }: { id: string; className?: string; style?: CSSProperties }) => <FitName text={id === "me" ? "You" : nm(id)} className={`nm ${className}`} {...((style ? { style } : {}) as object)} />;
export const bz = (n: number) => n;
export const Cut = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) => <div className={`cut ${className}`} style={style}>{children}</div>;
export const Mark = ({ won, s = 22 }: { won: boolean; s?: number }) => <span className={`mark ${won ? "w" : "l"}`} style={{ width: s, height: s }}><Icon name={won ? "check" : "close"} size={18} /></span>;
export const Bolt = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 1 4 14h6.6L8.8 23 20 9.6h-7.2z" fill="var(--jz-gold)" /></svg>;
const T5 = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
/** The app's own timer colours: four quarters, then the last ten seconds. */
export const timeInk = (left: number, full: number, last = 10) => (left <= last ? T5[4]! : T5[Math.min(3, Math.floor((1 - (left - last) / (full - last)) * 4))]!);
export function Ring({ s, left, full, ink, w = 4, children, track = "rgba(255,255,255,.13)" }: { s: number; left: number; full: number; ink: string; w?: number; children?: ReactNode; track?: string }) {
  const r = s / 2 - w / 2, C = 2 * Math.PI * r;
  return <span className="rng" style={{ width: s, height: s }}><svg width={s} height={s}><g transform={`rotate(-90 ${s / 2} ${s / 2})`} fill="none" strokeWidth={w}><circle cx={s / 2} cy={s / 2} r={r} stroke={track} /><circle cx={s / 2} cy={s / 2} r={r} stroke={ink} strokeLinecap="round" strokeDasharray={`${C * Math.max(0, Math.min(1, left / full))} ${C}`} /></g></svg><span className="rng-in">{children}</span></span>;
}
export const Ic = ({ n, s = 24 }: { n: "pause" | "again" | "left"; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{n === "pause" ? <path d="M8 5v14M16 5v14" strokeWidth="4" /> : n === "left" ? <path d="m15 5-7 7 7 7" /> : <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4.5v4.6h4.6" />}</svg>;
export const Off = ({ s = 20 }: { s?: number }) => <Icon name="offline" size={24} style={{ width: s, height: s } as never} />;

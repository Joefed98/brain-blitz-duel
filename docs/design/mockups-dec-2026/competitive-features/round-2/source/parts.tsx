/** This round's shared pieces: the Flight emblems (cut from Codex's sheets, PR 1009), the grey ground, the progress row. */
import type { ReactNode } from "react";
import { Icon } from "../../source/kit";
import { v } from "../../source/parts";
export { v };
export type T = "spark" | "charge" | "volt" | "surge" | "storm" | "lightning" | "top500";
export const ART = "/docs/design/mockups-dec-2026/competitive-features/round-2/emblems";
/** The two lights on the grey: the emblem's own colour, and cyan (gold where the emblem is already blue). */
export const LIGHT: Record<T, [string, string]> = { spark: ["#F0601C", "#22C9E8"], charge: ["#3A8BE6", "#E0A63A"], volt: ["#E9AC2E", "#22C9E8"], surge: ["#2FCB8E", "#22C9E8"], storm: ["#8A5BEA", "#22C9E8"], lightning: ["#22BEE0", "#E0A63A"], top500: ["#F0245E", "#E0A63A"] };
/** The whole emblem in a square: the art keeps its own size from tier to tier, so the higher tiers stand larger. */
export const Emb = ({ t, s }: { t: T; s: number }) => <span className="r2-emb" style={{ width: s, height: s }}><img src={`${ART}/${t}.webp`} alt="" /></span>;
export const Lights = ({ l, w }: { l: string; w: number }) => { const n = /I+$/.exec(l)?.[0].length ?? 0; return n ? <img className="r2-lights" src={`${ART}/division-${n}.webp`} alt="" style={{ width: w }} /> : null; };
export const Big = ({ children }: { children: ReactNode }) => <h1 className="cf-huge">{children}</h1>;
export const Back = ({ t, at, bg, title, right, foot, children }: { t: T; at: string; bg?: [string, string]; title?: string; right?: string; foot: ReactNode; children: ReactNode }) => { const [a, b] = bg ?? LIGHT[t]; return (
  <div className="cf-over r2-bg" style={v({ "--t1": a, "--t2": b, "--at": at })}><div className="cr-page cf-page r2-page">
    {title ? <header className="cr-head"><span className="cf-back"><Icon name="back" size={24} /></span><h1 className="cr-title">{title}</h1><span className="cr-head-right">{right}</span></header> : null}
    {children}</div><div className="cf-foot">{foot}</div></div>
); };
/** A game's progress at a glance: five stars, all one kind. Three from Practice, two from Ranked. Big, each star sits in a ring on one
 * line: a full ring is earned, a part ring is how far the next one is, a plain ring is still to come. */
const STEP = ["Easy", "Normal", "Hard", "Proven", "Master"];
export const Prog = ({ on, big, fresh, part = 0 }: { on: number; big?: boolean; fresh?: boolean; part?: number }) => {
  const stars = STEP.map((s, i) => { const lit = i < on; return big
    ? <span key={s} data-on={lit ? "" : undefined} data-next={i === on ? "" : undefined} data-joined={i && lit ? "" : undefined} style={v({ "--p": lit ? 1 : i === on ? part : 0 })}><em><i data-on={lit ? "" : undefined} /></em>{s}</span>
    : <span key={s} data-new={fresh && i === on - 1 ? "" : undefined}><i data-on={lit ? "" : undefined} /></span>; });
  return big ? <div className="r2-ladder" role="img" aria-label={`${on} of 5 stars`}><div className="r2-ladder-h"><b>Practice</b><b>Ranked</b></div><div className="r2-ladder-s">{stars}</div></div>
    : <span className="r2-prog" role="img" aria-label={`${on} of 5 stars`}>{stars}</span>;
};

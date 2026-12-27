/** The final set's shared pieces: Codex's gradient in the player's tier colour, the final emblems (PR 1009), the pages' frame. */
import type { ReactNode } from "react";
import { Icon, Disc, Name } from "../../source/kit";
import { Mark, v } from "../../source/parts";
export { v };
export type T = "spark" | "charge" | "volt" | "surge" | "storm" | "lightning" | "top500";
export const ART = "/docs/design/mockups-dec-2026/competitive-features/final/emblems";
/** Behind the emblem: the tier's own colour. Then the two lights at the right and the foot, which keep the ground from going flat. */
export const LIGHT: Record<T, [string, string, string]> = { spark: ["#C2491A", "#14708A", "#4A1E5E"], charge: ["#1F6FD0", "#12808F", "#3E2478"], volt: ["#B5832A", "#12758A", "#2C2A6E"], surge: ["#12936A", "#175FA0", "#3A2372"], storm: ["#6E3FD0", "#1A5FA6", "#6A1E62"], lightning: ["#1597BC", "#2456B8", "#7A5A1E"], top500: ["#C41E50", "#5A2A96", "#8A6420"] };
export const lights = (t: T) => ({ "--t1": LIGHT[t][0], "--t2": LIGHT[t][1], "--t3": LIGHT[t][2] });
export const Emb = ({ t, s }: { t: T; s: number }) => <span className="fn-emb" style={{ width: s, height: s }}><img src={`${ART}/${t}${t === "top500" ? "-large" : ""}.webp`} alt="" /></span>;
export const Lights = ({ l, s = 16 }: { l: string; s?: number }) => { const n = /I+$/.exec(l)?.[0].length ?? 0; return n ? <span className="fn-lights" style={v({ "--s": `${s}px` })}>{[1, 2, 3].map((i) => <i key={i} data-on={i <= 4 - n ? "" : undefined} />)}</span> : null; };
/** The big emblem in its dial (Codex's finish card). */
export const Dial = ({ t, s }: { t: T; s: number }) => <span className="fn-dial" style={{ width: s, height: s }}><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="none" stroke="#fff" strokeOpacity=".22" /><circle cx="100" cy="100" r="95" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeDasharray=".7 5.93" /></svg><Emb t={t} s={s * 0.79} /></span>;
export const Page = ({ t = "volt", at = "50% 24%", title, right, children, cls = "", foot, them }: { t?: T; /** the rival's tier, for the light on their side */ them?: T; at?: string; title?: string; right?: ReactNode; children: ReactNode; cls?: string; foot?: ReactNode }) => (
  <div className="cf-over fn-bg" style={v({ ...lights(t), "--at": at, ...(them ? { "--t2": LIGHT[them][0], "--at2": "96% 30%" } : {}) })}><div className={`cr-page cf-page fn-page ${cls}`}>
    {title ? <header className="cr-head"><span className="cf-back"><Icon name="back" size={24} /></span><h1 className="cr-title">{title}</h1>{right ? <span className="cr-head-right">{right}</span> : null}</header> : null}
    {children}</div>{foot ? <div className="cf-foot">{foot}</div> : null}</div>
);
/** Your number is always on the left, and gold. */
export const Score = ({ a, b, s }: { a: number; b: number; s?: number }) => <b className="fn-score" style={s ? { fontSize: s, lineHeight: 1.06 } : undefined}><em>{a}</em>–{b}</b>;
export const Faces = ({ s, a, b, under }: { s: number; a: number; b: number; under?: ReactNode }) => <div className="cr-sides cf-sides fn-faces"><span className="cr-side"><Disc id="me" s={s} /><Name id="me" className="cr-name" /></span><span className="fn-mid"><Score a={a} b={b} />{under}</span><span className="cr-side"><Disc id="finn" s={s} /><Name id="finn" className="cr-name" /></span></div>;
export const Five = ({ r }: { r: string }) => <span className="r2-five" role="img" aria-label="Last five">{[...r].map((c, i) => <i key={i}><Mark r={c === "W" ? "won" : "lost"} /></i>)}</span>;
/** Match wins season by season; the newest first. */
export const Seasons = ({ now }: { now: [number, number] }) => <div className="fn-seasons jz-lit">{([["Season 3", ...now], ["Season 2", 3, 3], ["Season 1", 2, 1]] as [string, number, number][]).map(([l, a, b]) => <div key={l}><small>{l}</small><Score a={a} b={b} /></div>)}</div>;
/** A game's progress: the same five stars everywhere (round two's ladder). */
const STEP = ["Easy", "Normal", "Hard", "Proven", "Master"];
export const Prog = ({ on, big, fresh, part = 0 }: { on: number; big?: boolean; fresh?: boolean; part?: number }) => {
  const stars = STEP.map((s, i) => { const lit = i < on; return big
    ? <span key={s} data-on={lit ? "" : undefined} data-next={i === on ? "" : undefined} data-joined={i && lit ? "" : undefined} style={v({ "--p": lit ? 1 : i === on ? part : 0 })}><em><i data-on={lit ? "" : undefined} /></em>{s}</span>
    : <span key={s} data-new={fresh && i === on - 1 ? "" : undefined}><i data-on={lit ? "" : undefined} /></span>; });
  return big ? <div className="r2-ladder" role="img" aria-label={`${on} of 5 stars`}><div className="r2-ladder-h"><b>Practice</b><b>Ranked</b></div><div className="r2-ladder-s">{stars}</div></div>
    : <span className="r2-prog" role="img" aria-label={`${on} of 5 stars`}>{stars}</span>;
};
export const small = () => innerHeight < 700;

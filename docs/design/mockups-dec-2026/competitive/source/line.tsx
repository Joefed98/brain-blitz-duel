/**
 * The in-game event line: short lines during a round that say what the others are doing. A the slot (Joe's 13 December choice: 30 px kept
 * under the header, each line on its player's side), B the header (the game's name turns over to the line), C the bench (the others' faces along
 * the foot; a line slides out of the face it's about). Nothing is ever drawn over the game. Real game screens underneath.
 */
import type { CSSProperties, ReactNode } from "react";
import { GameMotif } from "@/design/components/GameMotif";
import { Disc, FitText, Icon, PC, name } from "./kit";
import { io, out, seg } from "./search";
import { Rec, live, small } from "./rec";
const v = (o: Record<string, string | number>) => o as CSSProperties;
export interface LP { dir: "A" | "B" | "C"; scene: "arcade" | "puzzle" | "ranked" | "hidden" | "over" | "last" | "none"; t?: number; long?: boolean }
type Kind = "lead" | "you" | "done" | "life";
interface Ev { at: number; to: number; who: string[]; kind: Kind; more?: number }
const SHOW = 2400;
/** What happens, by scene. The last three land within a third of a second. */
const TL: Record<string, Ev[]> = {
  arcade: [{ at: 700, to: 3100, who: ["sol"], kind: "lead" }, { at: 3700, to: 5200, who: ["kit"], kind: "life" }, { at: 5200, to: 7600, who: ["bea", "jo", "finn"], kind: "done" }],
  puzzle: [{ at: 700, to: 3100, who: ["sol"], kind: "done" }, { at: 3700, to: 5200, who: ["kez"], kind: "done" }, { at: 5200, to: 7600, who: ["bea", "jo", "maya"], kind: "done" }],
  ranked: [{ at: 700, to: 3100, who: ["mar"], kind: "lead" }, { at: 3700, to: 5600, who: ["me"], kind: "you" }, { at: 5600, to: 7600, who: ["mar"], kind: "life" }],
};
TL.hidden = TL.over = TL.none = []; TL.last = [{ at: 700, to: 3100, who: ["sol"], kind: "done" }];
const list = (w: string[]) => (w.length < 3 ? w.map(name).join(" and ") : `${name(w[0]!)} and ${w.length - 1} others`);
const said = (e: Ev) => (e.kind === "lead" ? ["takes the lead"] : e.kind === "you" ? ["You’re back in front"] : e.kind === "life" ? [e.who.length > 1 ? "are on their last life" : "is on their last life"] : ["finished"])[0]!;
const col = (e: Ev) => (e.kind === "you" ? "#F2C14E" : PC[e.who[0]!]!);
const Glyph = ({ k, s = 16 }: { k: Kind; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{k === "done" ? <path d="M4 13l5 5L20 7" /> : k === "life" ? <path d="M12 20s-8-4.9-8-11a4.4 4.4 0 0 1 8-2.5A4.4 4.4 0 0 1 20 9c0 6.100-8 11-8 11Z" fill="currentColor" /> : <path d="M4 17l6-6 4 4 6-8M14 7h6v6" />}</svg>;
const now = (s: string, t: number) => { const e = TL[s]!.find((q) => t >= q.at && t < q.to); return e ? { e, k: out(seg(t, e.at, e.at + 220)), o: 1 - seg(t, e.to - 260, e.to) } : null; };
const doneBy = (s: string, t: number) => { const base = s === "puzzle" ? [] : []; return new Set<string>([...base, ...TL[s]!.filter((e) => e.kind === "done" && t >= e.at).flatMap((e) => e.who)]); };
/** One line, never cut: its size comes from its length and the room it has. */
const Say = ({ e, base, room }: { e: Ev; base: number; room: number }) => { const nm = e.kind === "you" ? "" : list(e.who), sz = Math.min(base, room / ((nm.length + said(e).length + 1) * 0.555)); return <p className="say" style={{ fontSize: Math.max(11, sz) }}>{nm ? <b>{nm}</b> : null} <span>{said(e)}</span></p>; };
const isR = (s: string) => s === "ranked" || s === "hidden";
const mine = (t: number) => live("breaker-great-11", t, 2700).score;
/** The other scores round mine: behind until the line that says so. */
const theirs = (s: string, t: number) => { const m = mine(t), e = TL.ranked!; return t < e[0]!.at ? m - 4 : t < e[1]!.at ? m + 5 : m - 3; };

const Ring = ({ p, type }: { p: number; type: string }) => <span className="gh-r"><svg viewBox="0 0 46 46" width="46" height="46" aria-hidden="true"><circle cx="23" cy="23" r="20.5" fill="none" stroke="#26304F" strokeWidth="3.5" /><circle cx="23" cy="23" r="20.5" fill="none" stroke="#3DDC84" strokeWidth="3.5" strokeDasharray={`${p * 128.8} 200`} transform="rotate(-90 23 23)" strokeLinecap="round" /></svg><GameMotif type={type as never} size={28} /></span>;
const Strip = ({ t, final }: { t: number; final?: boolean }) => <span className="gh-s">{final ? <em>FINAL</em> : [["kit", 12], ["finn", 20], ["jo", 31], ["maya", 38], ["bea", 46], ["kez", 52], ["sol", 60]].map(([id, x]) => <i key={id} style={{ left: `${(x as number) + (id === "sol" && t > 700 ? 6 : 0)}%`, background: PC[id as string] }} />)}<u style={{ left: "58%" }} /></span>;
function Head({ dir, scene, t }: LP & { t: number }) {
  const pz = scene === "puzzle" || scene === "none" || scene === "last", n = dir === "B" ? now(scene, t) : null, ty = pz ? "flow" : "breaker", up = n ? Math.min(n.k, n.o) : 0;
  return <header className="gh"><Ring p={pz ? 0.62 : 0.5 - t / 180000} type={ty} /><div className="gh-l"><div className="gh-n" style={{ transform: `translateY(${-100 * up}%)`, opacity: 1 - up }}><FitText as="b">{pz ? "Chroma Lines" : "Breaker"}</FitText>{scene === "last" ? <Strip t={t} final /> : pz || isR(scene) ? null : <Strip t={t} />}</div>
    {n ? <div className="gh-e" data-you={n.e.kind === "you" ? "" : undefined} style={{ ...v({ "--c": col(n.e) }), transform: `translateY(${100 * (1 - up)}%)`, opacity: up }}><span className="ds3">{n.e.who.slice(0, 3).map((id) => <Disc key={id} id={id} s={n.e.who.length > 1 ? 26 : 34} />)}</span><div>{n.e.kind === "you" ? <><b>You</b><small>are back in front</small></> : <><b style={{ fontSize: Math.max(10.5, Math.min(16, (innerWidth - (isR(scene) ? 238 : pz ? 172 : 214) - n.e.who.length * 17) / (list(n.e.who).length * 0.6))) }}>{list(n.e.who)}</b><small>{said(n.e)}</small></>}</div></div> : null}</div>
    {isR(scene) ? <div className="gh-2"><span><Disc id="me" s={20} /><b className="au">{mine(t)}</b></span><span><Disc id="mar" s={20} /><b>{scene === "hidden" ? "?" : theirs(scene, t)}</b></span></div> : pz ? <span className="gh-p">{n || dir !== "B" || scene === "last" || scene === "none" ? "" : `${Math.min(7, doneBy(scene, t).size)} of 7 done`}</span> : <b className="gh-v">{mine(t)}</b>}
    <span className="gh-m"><svg width="20" height="20" viewBox="0 0 20 20" fill="#C3CDEB" aria-hidden="true"><circle cx="10" cy="4" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="10" cy="16" r="1.7" /></svg></span></header>;
}
const RIV = ["sol", "kez", "bea", "jo", "maya", "kit", "finn"];
/** A's slot at rest is never empty: it says where you stand, or who's done where no live score exists. */
const Quiet = ({ scene, t }: { scene: string; t: number }) => {
  if (scene === "over") return <div className="ln-o"><b>OVERCHARGE</b><span>Double points</span><em>8s</em></div>;
  if (scene === "hidden") return <div className="ln-q c"><Icon name="lock" size={16} /><FitText as="span">Scores hidden until you both finish</FitText></div>;
  if (scene === "ranked") { const d = mine(t) - theirs(scene, t); return <div className="ln-t"><i style={{ width: `${50 + d * 3}%` }} /><b>{d > 0 ? `${d} ahead` : ""}</b><b>{d < 0 ? `${-d} behind` : ""}</b></div>; }
  if (scene === "arcade") return <div className="ln-q"><b>{t < 700 ? "1st" : "2nd"} of 8</b><FitText as="span">{t < 700 ? `4 ahead of ${name("sol")}` : `5 behind ${name("sol")}`}</FitText></div>;
  const d = doneBy(scene, t); return <div className="ln-q"><b>{d.size ? `${d.size} of 7 done` : "Nobody’s finished yet"}</b><span className="ds4">{RIV.map((id) => <span key={id} data-in={d.has(id) ? "" : undefined}><Disc id={id} s={20} /></span>)}</span></div>;
};
const Slot = ({ scene, t }: LP & { t: number }) => { const n = now(scene, t), q = n ? Math.min(n.k, n.o) : 0, me = n?.e.kind === "you", rt = isR(scene) && n && !me; return <div className="ln" data-r={rt ? "" : undefined}><div className="ln-i" style={{ opacity: Math.max(0, 1 - 2.4 * q) }}><Quiet scene={scene} t={t} /></div>{n ? <div className="ln-e" data-you={me ? "" : undefined} style={{ ...v({ "--c": col(n.e) }), transform: `translateX(${(rt ? 1 : -1) * 26 * (1 - n.k)}px)`, opacity: Math.min(n.k, n.o) }}><span className="ds3">{n.e.who.slice(0, 3).map((id) => <Disc key={id} id={id} s={22} />)}</span><Say e={n.e} base={15} room={innerWidth - 70 - n.e.who.length * 16} /><em><Glyph k={n.e.kind} /></em></div> : null}</div>; };
const Bench = ({ scene, t }: LP & { t: number }) => {
  const n = now(scene, t), q = n ? Math.min(io(seg(t, n.e.at, n.e.at + 300)), n.o) : 0, d = doneBy(scene, t), all = isR(scene) ? ["mar"] : RIV, w = innerWidth, at = n ? all.indexOf(n.e.who[0]!) : 0, me = n?.e.kind === "you";
  const rest = scene === "hidden" ? "Scores hidden until you both finish" : scene === "over" ? "Overcharge: double points" : isR(scene) ? `${name("mar")} is ${mine(t) - theirs(scene, t) > 0 ? `${mine(t) - theirs(scene, t)} behind` : `${theirs(scene, t) - mine(t)} ahead`}` : scene === "arcade" ? "2nd of 8" : d.size ? `${d.size} done` : "None done";
  return <div className="bn-c"><div className="bn-r" style={{ opacity: Math.max(0, 1 - 1.6 * q) }}>{all.map((id) => <span key={id} data-in={d.has(id) ? "" : undefined} data-life={scene === "arcade" && id === "kit" && t > 3700 && !d.has(id) ? "" : undefined}><Disc id={id} s={28} /></span>)}<FitText as="b">{rest}</FitText></div>
    {n ? <div className="bn-e" data-you={me ? "" : undefined} style={{ ...v({ "--c": col(n.e) }), opacity: Math.min(1, q * 2), left: (1 - q) * (8 + at * 34), right: (1 - q) * Math.max(0, w - 44 - at * 34) }}><span className="ds3">{n.e.who.slice(0, 3).map((id) => <Disc key={id} id={id} s={28} />)}</span><div style={{ opacity: seg(q, 0.6, 1) }}><Say e={n.e} base={17} room={innerWidth - 84 - n.e.who.length * 20} /></div><em style={{ opacity: seg(q, 0.6, 1) }}><Glyph k={n.e.kind} s={18} /></em></div> : null}</div>;
};
export function Round(o: LP): ReactNode {
  const t = o.t ?? 1700, pz = ["puzzle", "none", "last"].includes(o.scene), s = small(), H = o.dir === "B" ? (s ? 599 : 776) : s ? 569 : 746;
  // The puzzle's own screen carries its play forward slowly; the arcade run plays at full speed.
  const src = pz ? (o.dir === "B" ? (s ? "flow-me-776" : "flow-a-776") : "flow-me-746") : `brk-me-${o.dir === "B" ? 776 : 746}`;
  return <div className="rd" data-pz={pz ? "" : undefined}><Head {...o} t={t} />{o.dir === "A" ? <Slot {...o} t={t} /> : null}<div className="rd-a" style={{ height: H }}><Rec id={src} ms={pz ? Math.max(1000, t) : t} /></div>{o.dir === "C" ? <Bench {...o} t={t} /> : null}</div>;
}
void SHOW;

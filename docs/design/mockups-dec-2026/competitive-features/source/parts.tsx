/** Pieces every feature shares: the app's own career and match report markup (its classes, src/polish-layout/career.css) with this round's story in it. */
import type { CSSProperties, ReactNode } from "react";
import { FitText } from "@/components/app/FitText";
import { Icon } from "@/design/components";
import { Button, Disc, Name, Tile, puzzleName, tierName, n } from "./kit";
export const F = "/docs/design/mockups-dec-2026/competitive-features/frames";
export const v = (o: Record<string, string | number>) => o as CSSProperties;
export const G = (t: string) => puzzleName(t as never);
export const TIERS = ["spark", "charge", "volt", "surge", "storm", "lightning"] as const;
export const Mark = ({ r }: { r: "won" | "lost" }) => <span className="cr-mark" data-result={r}><Icon name={r === "won" ? "check" : "close"} size={18} /></span>;
export const Move = ({ d }: { d: number }) => <span className="cr-move" data-change={d >= 0 ? "up" : "down"}><svg viewBox="0 0 10 9" width="10" height="9" aria-hidden="true"><path d={d >= 0 ? "M5 0 10 9H0Z" : "M5 9 0 0H10Z"} fill="currentColor" /></svg><span>{Math.abs(d)}</span></span>;
export const Chev = () => <span className="cf-chev"><Icon name="chevron-right" size={20} /></span>;
export const Page = ({ title, right, children, cls = "", foot, tint }: { title?: string; right?: ReactNode; children: ReactNode; cls?: string; foot?: ReactNode; tint?: [string, string] }) => (
  <div className="cf-over"><div className="screen-background jz-results-bg jz-slate" /><div className={`cr-page cf-page ${cls}`} style={tint ? v({ "--a": tint[0], "--b": tint[1] }) : undefined}>
    {title ? <header className="cr-head"><span className="cf-back"><Icon name="back" size={24} /></span><h1 className="cr-title">{title}</h1>{right ? <span className="cr-head-right">{right}</span> : null}</header> : null}
    {children}</div>{foot ? <div className="cf-foot">{foot}</div> : null}</div>
);
export const Sec = ({ title, more, children, cls = "" }: { title: string; more?: string; children: ReactNode; cls?: string }) => <section className={`cr-section ${cls}`}><div className="jz-section-head cf-sec"><h2>{title}</h2>{more ? <span className="cf-more">{more}<Icon name="chevron-right" size={18} /></span> : null}</div>{children}</section>;
/** The signed tier emblem, trimmed to its shield (the file carries a wide clear edge). */
export const Emb = ({ t, s = 40 }: { t: string; s?: number }) => <span className="cf-tier" style={{ width: s, height: s * 0.94 }}><img src={`/identity/emblems/${t}.webp`} alt="" /></span>;
/** The season emblem: the signed tier emblem on a plate that says which season it was won in, with a stud for every ten Ranked wins (five at most). */
export const Season = ({ tier, season, studs = 0, s = 96, dim }: { tier: string; season: number; studs?: number; s?: number; dim?: boolean }) => (
  <span className="cf-em" data-tier={tier} data-dim={dim ? "" : undefined} style={v({ "--s": `${s}px`, "--m": `var(--jz-tier-${tier})` })}><Emb t={tier} s={s} /><span className="cf-plate"><b>S{season}</b>{s >= 60 ? <span>{[0, 1, 2, 3, 4].map((i) => <i key={i} data-on={i < studs ? "" : undefined} />)}</span> : null}</span></span>
);
/** Five charge cells: how far a game is mastered. */
export const Cells = ({ on, c = "var(--group-sports)", fresh, big }: { on: number; c?: string; fresh?: boolean; big?: boolean }) => <span className="cf-cells" data-big={big ? "" : undefined} data-full={on === 5 ? "" : undefined} style={v({ "--c": c })} role="img" aria-label={`${on} of 5 charged`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} data-on={i <= on ? "" : undefined} data-new={fresh && i === on ? "" : undefined} />)}</span>;
/** The bolt two rivals play for. */
export const Bolt = ({ s = 40, c = "gold" }: { s?: number; c?: "gold" | "them" | "none" }) => <svg className="cf-bolt" data-c={c} width={s} height={s * 1.18} viewBox="0 0 44 52" aria-hidden="true"><path d="M27 1 4 30h14l-5 21 27-31H25l6-19Z" /><path className="hi" d="M26 4 8 28h12l-1 5L28 21h-6Z" /></svg>;
/** Home's one line under the hero. */
export const Strip = ({ art, title, line, end, tone = "" }: { art: ReactNode; title: ReactNode; line: ReactNode; end?: ReactNode; tone?: string }) => <div className="cf-strip jz-lit" data-tone={tone}><span className="cf-strip-art">{art}</span><div><h3>{title}</h3><p>{line}</p></div>{end ?? <Chev />}</div>;

/* ---- the match report: You against Finn, decided on Top Bins (the stored run the clip is made of scored 200) */
export const Outcome = () => <p className="cr-outcome" data-won="">You win</p>;
export const Sides = ({ s = 72 }: { s?: number }) => <div className="cr-sides">{(["me", "finn"] as const).map((id, i) => [i ? <b key="s" className="cr-score">2–1</b> : null, <span className="cr-side" key={id}><Disc id={id} s={s} /><Name id={id} className="cr-name" /></span>])}</div>;
export const Rating = ({ emblem, foot, extra }: { emblem?: ReactNode; foot?: ReactNode; extra?: ReactNode }) => (
  <div className="cr-panel cr-rating jz-lit">{emblem ?? <Emb t="volt" s={50} />}<div className="cr-rating-text"><small>Joulz Rating, {tierName(1490)}</small><b>{n(1490)}</b></div><Move d={8} /><div className="cr-bar"><i style={{ width: "82%" }} /><i data-moved="up" style={{ left: "82%", width: "8%" }} /></div><div className="cr-rating-foot">{foot ?? <><span>10 to Surge III</span><span>Was 1,482</span></>}</div>{extra}</div>
);
export const GAMES: [string, number, number][] = [["wordsmith", 164, 151], ["hover", 131, 158], ["freekick", 200, 188]];
export const Games = ({ under, only }: { under?: Record<string, ReactNode>; only?: boolean }) => <ol className="cr-rows jz-lit cf-games">{GAMES.map(([g, a, b], i) => <li className="cr-game" key={g}><span className="cr-art"><Tile type={g} s={44} /></span><span className="cr-game-text"><h3>{G(g)}</h3>{only ? null : <small><Mark r={a > b ? "won" : "lost"} />{a > b ? "Won" : "Lost"} game {i + 1}</small>}</span><span className="cr-game-score">{a}<em>{b}</em></span>{under?.[g] ? <span className="cf-under">{under[g]}</span> : null}</li>)}</ol>;
export const Moment = ({ thumb = <Tile type="freekick" s={52} />, children = <p>Top Bins, a perfect 200 to win it by 12</p> }: { thumb?: ReactNode; children?: ReactNode }) => <div className="cr-moment"><div><small>Best moment</small>{children}</div>{thumb}</div>;
export const Pools = () => <div className="cr-pools jz-lit"><div><span>Puzzles</span><b>1,539</b><Move d={9} /></div><div><span>Arcade</span><b>1,403</b><Move d={2} /></div></div>;
export const Foot = ({ left = "Rematch, 6 s", right = "Next match", gold = true }: { left?: ReactNode; right?: ReactNode; gold?: boolean }) => <div className="cf-two"><Button variant="secondary" size={52} block>{left as string}</Button><Button variant={gold ? "gold" : "secondary"} size={52} block>{right as string}</Button></div>;
export const Report = ({ children, foot = <Foot /> }: { children: ReactNode; foot?: ReactNode }) => <Page title="Ranked match" right="Mixed, Best of 3" cls="cr-report" tint={["var(--jz-player-4)", "var(--jz-player-14)"]} foot={foot}>{children}</Page>;
export const Thumb = ({ src, w = 64, h = 76, play = true, pos = "50% 24%" }: { src: string; w?: number | string; h?: number; play?: boolean; pos?: string }) => <span className="cf-thumb" style={{ width: w, height: h }}><img src={`${F}/${src}.webp`} alt="" style={{ objectPosition: pos }} />{play ? <i><svg viewBox="0 0 12 14" width="11" height="13"><path d="M1 1v12l10-6Z" fill="currentColor" /></svg></i> : null}</span>;
export { FitText };

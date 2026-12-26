/** Round 2's pictures: Practice's own screens, one header for each game, and words only when a match needs them. */
import { useEffect, useState, type ReactNode } from "react";
import { POOL_H, POOL_W } from "@/lib/arcade/pool";
import { POOL_PRESENT } from "@/lib/arcade/poolV6.renderer";
import { Bz, bzBox, coming, Curl, Puck, puckOf, puckXY, PoolMap, stackOf, Walls } from "./fields2";
import { Gauge, Pool3D, Rally } from "./fields";
import { ballsOf, BlockHead, CueHead, CurlHead, PuckHead, RallyHead, shotLeft, type HeadOpts } from "./heads";
import { Disc, Off, Ring } from "./kit";
import { cueAt, nextShot, run } from "./play";
import { Edge, Lanes, Lost } from "./pages";
const D = (f: () => ReactNode) => ({ draw: f });
type Tone = "you" | "them" | "plain";
/** Words over the edge of the field, never on it. */
const Words = ({ children, sub, top, left = 0, width = 390, tone = "plain", pill, strip, ink, icon }: { children: ReactNode; sub?: ReactNode; top: number; left?: number; width?: number; tone?: Tone; pill?: boolean; strip?: boolean; ink?: string; icon?: ReactNode }) => <div className={`wd ${pill ? "pill" : ""} ${strip ? "strip" : ""}`} data-tone={tone} style={{ top, left, width, ...(ink ? { ["--ink" as never]: ink } : {}) }}><span style={pill ? undefined : { display: "grid", justifyItems: "center" }}><b style={icon ? { display: "flex", gap: 7, alignItems: "center" } : undefined}>{icon}{children}</b>{sub ? <small>{sub}</small> : null}</span></div>;
/* ---------- Rally */
const R = ({ t, id = "r-win", o, h, children }: { t: number; id?: string; o?: object; h?: Partial<HeadOpts>; children?: ReactNode }) => <><div className="f"><Rally id={id} t={t} floor={false} {...o} /></div><RallyHead id={id} t={t} {...h} />{children}</>;
const RW = (p: { children: ReactNode; sub?: ReactNode; tone?: Tone; icon?: ReactNode }) => <Words pill top={60} {...p} />;
/* ---------- Blockzone: the free place between the turn mark and the next pieces is where the match speaks */
const Strip = (p: { children: ReactNode; sub?: ReactNode; tone?: Tone; ink?: string }) => <Words strip top={58} left={109} width={98} {...p} />;
const B = ({ t, id = "b-win", o, h, walls = true, hit, children }: { t: number; id?: string; o?: object; h?: Partial<HeadOpts>; walls?: boolean; hit?: { rows: number }; children?: ReactNode }) => { const q = coming(id, t, 0); return <><Bz id={id} t={t} {...o} />{hit ? <Walls rows={hit.rows} left={3} hit /> : walls && q.rows ? <Walls rows={q.rows} left={q.left} /> : null}<BlockHead id={id} t={t} {...h} />{children}</>; };
/* ---------- Cue Ball: one table. Yours from behind the white, theirs from above */
const View = () => <span className="vw"><svg viewBox="0 0 32 32" width={30} height={30} fill="none" stroke="#F2C75C" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M11 9l5-4 5 4M11 15l5-4 5 4" /><path d="M5 23l11-4 11 4-11 4z" /></svg></span>;
const Tip = () => <svg viewBox="0 0 48 48" width={48} height={48} style={{ flex: "none" }}><circle cx={24} cy={24} r={23.2} fill="#0E0A08" stroke="#C9985A" strokeWidth={1.4} /><circle cx={24} cy={24} r={20.6} fill="#F1E7CF" /><path d="M24 7v34M7 24h34" stroke="rgba(0,0,0,0.12)" strokeWidth={0.8} /><circle cx={24} cy={24} r={3.4} fill="#D8262C" /></svg>;
const Foot = ({ mine, b, small, power = 0, controls = mine }: { mine: boolean | null; b: ReactNode; small: ReactNode; power?: number; controls?: boolean }) => <footer className="rail" data-turn={mine === null ? undefined : mine ? "you" : "them"}>{mine === false ? <Disc id="mar" s={40} ring="var(--them)" /> : null}<span className="rail-w"><b>{b}</b><small>{small}</small></span>{controls ? <><View /><Gauge w={52} h={34} power={power} /><Tip /></> : null}</footer>;
const nx = (id: string, t: number, seat: number) => { const q = ballsOf(id, t, seat); return q.togo ? `${q.togo === 1 ? "One more" : q.togo === 4 ? "Any four" : q.togo === 3 ? "Three more" : "Two more"}, then the black` : seat ? "On the black" : "Pot the black to win"; };
/** Marlowe's cue, seen from above, so their shot is somebody's: the 3D table draws no cue from up there. */
const Stick = ({ id, t, pull }: { id: string; t: number; pull: number }) => { const [p, set] = useState<{ x: number; y: number; a: number } | null>(null);
  useEffect(() => { const i = setInterval(() => { if (document.querySelector(".p3 [data-wait]") || !POOL_PRESENT.toView) return; const w = cueAt(id, t).play.table.balls.find((b) => b.id === 0)!, n = nextShot(id, t); if (!n) return; const k = 390 / POOL_W, top = 52 + (724 - k * POOL_H) / 2, v = (x: number, y: number) => { const q = POOL_PRESENT.toView!(x, y); return { x: q.x * k, y: q.y * k + top }; }, l = Math.hypot(n.a, n.b), A = v(w.x / 256, w.y / 256), B = v(w.x / 256 + (n.a / l) * 60, w.y / 256 + (n.b / l) * 60); set({ ...A, a: Math.atan2(B.y - A.y, B.x - A.x) }); clearInterval(i); }, 60); return () => clearInterval(i); }, []);
  return p ? <svg style={{ position: "absolute", inset: 0, zIndex: 5 }} width="390" height="844"><defs><linearGradient id="ck" x1="0" x2="1"><stop offset="0" stopColor="#3A150A" /><stop offset=".34" stopColor="#8E3A18" /><stop offset=".36" stopColor="#FF8657" /><stop offset=".4" stopColor="#E9C28C" /><stop offset="1" stopColor="#F2D9AE" /></linearGradient><clipPath id="cc"><rect y="52" width="390" height="724" /></clipPath></defs><g clipPath="url(#cc)"><g transform={`translate(${p.x} ${p.y}) rotate(${(p.a * 180) / Math.PI}) translate(${-(14 + pull * 34)} 0)`}><path d="M-300 9L0 7V11L-300 17Z" fill="rgba(0,0,0,.35)" /><path d="M-300 -5.5L-4 -2.4V2.4L-300 5.5Z" fill="url(#ck)" stroke="none" /><rect x="-7" y="-2.4" width="3" height="4.8" fill="#fff" /><rect x="-4" y="-2.4" width="4" height="4.8" rx="1.2" fill="#2F7BD8" /></g></g></svg> : <i data-wait="1" />; };
const C = ({ t, id = "c-win", above, pull = 0.55, aiming = true, hold, h, shot, foot, last, map = true, children }: { t: number; id?: string; above?: boolean; pull?: number; aiming?: boolean; hold?: { x: number; y: number }; h?: Partial<HeadOpts>; shot?: number; foot?: ReactNode; last?: boolean; map?: boolean; children?: ReactNode }) => {
  const s = cueAt(id, t), mine = s.play.turn === run(id).me, up = above ?? !mine, n = nextShot(id, t);
  return <><div className="f"><Pool3D id={id} t={t} h={724} above={up} pull={pull} aiming={aiming} hold={hold} /></div>{!mine && aiming && !hold && n ? <Stick id={id} t={t} pull={pull * (n.c / 1000)} /> : null}{map && !up ? <PoolMap id={id} t={t} aim={aiming} hold={hold} /> : null}{last ? <><Edge left={shot ?? shotLeft(id, t)} theirs={!mine} h={724} /></> : null}{foot ?? <Foot mine={mine} b={mine ? "Your shot" : "Marlowe’s shot"} small={mine ? nx(id, t, 0) : nx(id, t, 1)} power={aiming && n ? (pull * n.c) / 1000 : 0} />}<CueHead id={id} t={t} {...(shot !== undefined ? { shot } : {})} {...h} />{children}</>;
};
/* ---------- Puck Rush */
const Own = ({ ink = "#FFB21C" }: { ink?: string }) => { const [a, b] = [puckXY(-0.3575, -1.8, 0.08), puckXY(0.3575, -1.8, 0.08)]; return <svg style={{ position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none" }} width="390" height="844"><defs><filter id="og" x="-20%" width="140%" y="-600%" height="1300%"><feGaussianBlur stdDeviation="7" /></filter></defs><rect x={a.x} y={a.y - 4} width={b.x - a.x} height="26" fill="#05060F" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ink} strokeWidth="14" filter="url(#og)" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ink} strokeWidth="6" strokeLinecap="round" /></svg>; };
const P = ({ t, id = "p-win", o, h, children }: { t: number; id?: string; o?: object; h?: Partial<HeadOpts>; children?: ReactNode }) => <><Puck id={id} t={t} {...o} /><Own /><PuckHead id={id} t={t} {...h} />{children}</>;
const PW = (p: { children: ReactNode; sub?: ReactNode; tone?: Tone; ink?: string; icon?: ReactNode }) => <Words pill top={62} {...p} />;
/** The seven-second rule, at the puck itself. */
const Hold = ({ x, y, n }: { x: number; y: number; n: number }) => { const p = puckXY(x, y), s = 74; return <div style={{ position: "absolute", left: p.x - s / 2, top: p.y - s / 2, zIndex: 6 }}><Ring s={s} left={n} full={7} w={5} ink="#FF4A4F" track="rgba(5,6,20,.5)"><span /></Ring><b style={{ position: "absolute", left: Math.min(0, 384 - (p.x + s / 2)), width: s, top: -50, textAlign: "center", fontSize: 40, lineHeight: "44px", fontWeight: 900, textShadow: "0 2px 10px #000" }}>{n}</b></div>; };
/* ---------- Curl Champ */
const K = ({ t, id = "k-win", count, h, mid, children, hold }: { t: number; id?: string; count?: boolean; h?: Partial<HeadOpts>; mid?: [string, string]; children?: ReactNode; hold?: boolean }) => <><Curl id={id} t={t} count={count} hold={hold} /><CurlHead id={id} t={t} {...(mid ? { mid } : {})} {...h} />{children}</>;
const KW = ({ ink, ...p }: { children: ReactNode; sub?: ReactNode; tone?: Tone; ink?: string; icon?: ReactNode }) => <Words pill top={66} left={112} width={270} {...p} ink={ink ?? (p.tone === "them" ? "#FF8A96" : p.tone === "you" ? "#FFC94F" : undefined)} />;
const Joining = ({ top, left }: { top: number; left?: number }) => <div className="wait" style={{ top }}>{left === undefined ? <Disc id="mar" s={84} dim ring="#66708C" /> : <Ring s={102} left={left} full={15} ink="#FF8657" w={5}><Disc id="mar" s={84} /></Ring>}<h2>{left === undefined ? "Marlowe is connecting" : `Marlowe has ${left} seconds`}</h2>{left === undefined ? null : <p>If they don’t make it, you win the game.</p>}</div>;
const bx = bzBox(); void bx; void stackOf; void puckOf;
export const PAGES2: Record<string, { draw: (o: Record<string, never>) => ReactNode }> = {
  "n-r-1-play": D(() => <R t={27} />),
  "n-r-2-wait": D(() => <R t={0} o={{ theirs: "dark", noBall: true }} h={{ zero: true, wait: true, left: 60 }}><Joining top={150} /></R>),
  "n-r-3-won": D(() => <R t={51.75} o={{ hit: "me", noBall: true, floor: true, words: { them: "" } }} h={{ flash: 0 }} />),
  "n-r-4-lost": D(() => <R t={33.25} o={{ hit: "them", noBall: true, floor: true, words: { me: "" } }} h={{ flash: 1 }} />),
  "n-r-5-point": D(() => <R t={54.7}><RW tone="you">Match point</RW></R>),
  "n-r-6-quiet": D(() => <R t={43.4} o={{ theirs: "away" }} h={{ away: 7 }}><RW icon={<Off />} sub="Play on">Marlowe’s gone quiet</RW></R>),
  "n-r-7-drop": D(() => <R t={43.4}><Lost title="Reconnecting" note="The match is still going. You have 6 seconds to get back." /></R>),
  "n-r-8-extra": D(() => <R id="r-extra" t={68}><RW>Next point wins</RW></R>),
  "n-r-9-back": D(() => <R t={44.6}><RW tone="them">Marlowe’s back</RW></R>),
  "n-b-12-back": D(() => <B t={54}><Strip tone="them" sub="is back">Marlowe</Strip></B>),
  "n-c-13-back": D(() => <C t={85.5} aiming={false} foot={<Foot mine={false} b="Marlowe’s back" small="Still their shot" />} />),
  "n-b-1-play": D(() => <B t={41} />),
  "n-b-2-wait": D(() => <B t={0} o={{ empty: true }} walls={false} h={{ zero: true, wait: true, left: 90 }}><Joining top={330} left={11} /></B>),
  "n-b-3-send": D(() => <B t={64.85} h={{ flash: 0 }}><Strip tone="you" sub="to Marlowe">4 rows</Strip></B>),
  "n-b-4-coming": D(() => <B t={24.2}><Strip tone="them" sub="Clear to cancel">3 rows in {Math.ceil(coming("b-win", 24.2, 0).left)}</Strip></B>),
  "n-b-5-cancel": D(() => <B t={23.25}><Strip tone="you" sub={`${coming("b-win", 23.25, 0).rows} still coming`}>1 cancelled</Strip></B>),
  "n-b-6-landed": D(() => <B t={25.75} hit={{ rows: 3 }} h={{ flash: 1 }}><Strip tone="them" sub="from Marlowe">3 rows</Strip></B>),
  "n-b-7-high": D(() => <B t={71}><Strip tone="you" sub="Marlowe’s well">Nearly full</Strip></B>),
  "n-b-8-theirs-full": D(() => <B t={74.7} h={{ flash: 0 }}><Strip tone="you" sub="Marlowe’s well">Full</Strip></B>),
  "n-b-9-yours-full": D(() => <B id="b-loss" t={89.3} o={{ dead: true }} walls={false}><div className="wait" style={{ top: 420 }}><h2 style={{ fontSize: 30, lineHeight: "34px" }}>Your well is full</h2></div></B>),
  "n-b-10-quiet": D(() => <B t={50} h={{ away: 7 }}><Strip sub="Play on">Quiet</Strip></B>),
  "n-b-11-extra": D(() => <B id="b-extra" t={91.6}><Strip sub="Extra time" ink="#FF8792">Next row wins</Strip></B>),
  "n-c-1-yours": D(() => <C t={71.2} />),
  "n-c-2-theirs": D(() => <C t={85.5} pull={0.75} />),
  "n-c-3-last": D(() => <C t={72.2} shot={3} last foot={<Foot mine b={<span className="hot" style={{ color: "#FF9A90" }}>3 seconds</span>} small="Shoot, or it’s Marlowe’s turn" power={0.3} />} />),
  "n-c-4-pot": D(() => <C t={64.0} above aiming={false} foot={<Foot mine controls={false} b="In. You go again" small="Two more, then the black" />} />),
  "n-c-5-handover": D(() => <C t={120.4} pull={0.1} shot={12} foot={<Foot mine b="Your turn" small="Pot the black to win" />} />),
  "n-c-6-hand": D(() => <C t={83.4} aiming={false} hold={{ x: 236, y: 420 }} above foot={<Foot mine={false} b="Marlowe places the white" small="Your foul: the white went in" />} />),
  "n-c-7-black": D(() => <C t={121.6} pull={0.7} />),
  "n-c-8-quiet": D(() => <C t={103.2} aiming={false} shot={6} h={{ away: 6 }} foot={<Foot mine={false} b="Marlowe’s gone quiet" small="Their shot clock keeps running" />} />),
  "n-c-9-wait": D(() => <C t={5.8} above aiming={false} h={{ on: null, zero: true, wait: true, left: 180 }} foot={<Foot mine={null} controls={false} b="You’re in" small="The match starts when you both are" />}><div style={{ position: "absolute", inset: "52px 0 68px", background: "rgb(4 8 6/.72)", zIndex: 6 }} /><Joining top={250} left={12} /></C>),
  "n-c-10-lag": D(() => <C t={5.8} above aiming={false} hold={{ x: -900, y: 300 }} h={{ on: null, left: 178 }} foot={<Foot mine={null} b="Lag for the break" small="Nearest the bottom cushion" />}><Lanes me={0.3} them={0.52} /></C>),
  "n-c-11-time": D(() => <C id="c-extra" t={134.5} h={{ left: 16 }} foot={<Foot mine b="16 seconds left" small="Level on points. A pot puts you ahead" power={0.3} />} />),
  "n-c-12-extra": D(() => <C id="c-extra" t={151} foot={<Foot mine b="Next lead wins" small="Pot this and the match is yours" />} />),
  "n-p-1-play": D(() => <P t={34} />),
  "n-p-2-goal": D(() => <P t={22.55} o={{ lit: "you" }} h={{ flash: 0 }}><PW tone="you" ink="#FFC94F">Goal</PW></P>),
  "n-p-3-conceded": D(() => <P t={37.25} o={{ lit: "them" }} h={{ flash: 1 }}><PW tone="them" ink="#FF9A80">Marlowe scores</PW></P>),
  "n-p-4-hold": D(() => { const q = puckOf("p-extra", 24.4); return <P id="p-extra" t={24.4}><Hold x={q.x} y={q.y} n={3} /><PW sub="or the puck goes to Marlowe">Shoot</PW></P>; }),
  "n-p-5-quiet": D(() => <P t={34} o={{ away: true }} h={{ away: 7 }}><PW icon={<Off />} sub="Play on">Marlowe’s gone quiet</PW></P>),
  "n-p-6-extra": D(() => <P id="p-extra" t={62.5}><PW>Next goal wins</PW></P>),
  "n-p-7-wait": D(() => <P t={0.2} h={{ zero: true, wait: true, left: 60 }}><div style={{ position: "absolute", inset: "52px 0 0", background: "rgb(4 5 18/.66)", zIndex: 6 }} /><Joining top={250} /></P>),
  "n-k-1-yours": D(() => <K t={61} />),
  "n-k-2-theirs": D(() => <K t={51} />),
  "n-k-3-sweep": D(() => <K t={145.2}><KW tone="you" sub="Brush ahead of the stone">Your stone</KW></K>),
  "n-k-4-running": D(() => <K t={57.5} />),
  "n-k-5-count": D(() => <K t={82} count h={{ flash: 1 }}><KW tone="them" sub="Next end: Marlowe first, you last">Marlowe scores 1</KW></K>),
  "n-k-6-last": D(() => <K t={138.4}><KW tone="you" sub="Two nearest wins the match">Your last stone</KW></K>),
  "n-k-7-opener": D(() => <K t={2.4} mid={["First", "stone"]} h={{ zero: true, on: null }}><KW sub="You both throw one at once">Nearest picks the order</KW></K>),
  "n-k-8-choose": D(() => <K id="k-extra" t={12.4} mid={["First", "stone"]} h={{ zero: true, on: null }}><KW tone="you" sub="You choose. 5 seconds">Yours is nearer</KW><div className="pick" style={{ bottom: 40 }}><span>Throw first</span><span data-gold="">Throw last<small>The last stone is yours</small></span></div></K>),
  "n-k-9-extra": D(() => <K id="k-extra" t={165}><KW tone="you" sub="Nearer than Marlowe’s wins">One stone each</KW></K>),
  "n-k-10-quiet": D(() => <K t={51} h={{ away: 5 }}><KW icon={<Off />} sub="Their shot clock keeps running">Marlowe’s gone quiet</KW></K>),
};

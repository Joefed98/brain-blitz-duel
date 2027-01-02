/** The next three live matches (Jan 2027): Puck Rush, Cue Ball and Curl Champ, every state, at 390 by 844 and 375 by 667. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "@/lib/live/games/rally/rally-live.css";
import "./next.css";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { Button } from "@/design/components";
import { POOL_CUE, POOL_H, POOL_W } from "@/lib/arcade/pool";
import { POOL_PRESENT, poolV6Reset } from "@/lib/arcade/poolV6.renderer";
import { drawPoolMap } from "@/lib/arcade/poolV9.renderer";
import { CU, CURL_AIM, curlThrowOutlook, CURLING_H_V5, CURLING_W, type CurlingState } from "@/lib/arcade/curling";
import { CURL_PRESENT, curlStateView, type CurlAim } from "@/lib/arcade/curling.renderer";
import { CurlGuideMaker, curl9AidsFor, type CurlGuide, type CurlTone } from "@/lib/arcade/curlingGuide";
import { drawCurlGuideHud } from "@/lib/arcade/curlingGuide.renderer";
import { drawCurlScreen } from "@/lib/arcade/curlingHall.renderer";
import { PR_LIVE, PR_SERVE, PR_U, prInit, PUCKRUSH_REV_STICK } from "@/lib/arcade/puckrush";
import { prAt, prCamera } from "@/lib/arcade/puckrushView";
import { LAG_X } from "@/lib/live/games/cueball/lag";
import { cueBallPoints } from "@/lib/live/games/cueball/game";
import { curlChampSheet, curlCounting, curlOpenerSheet } from "@/lib/live/games/curlchamp/view";
import { curlCount } from "@/lib/live/games/curlchamp/sheet";
import { loadLook } from "@/lib/three/games/lookKit3d";
import { PUCKHALL_3D } from "@/lib/three/games/puckhall3d.data";
import { threeView } from "@/lib/three/games/pool3d";
import { createHost } from "@/lib/three/host";
import { createCurlArena } from "./gen/curl3d";
import { puckHallOn } from "./gen/puck3d";
import { Canvas, Gauge, poolAt, shotAim } from "./fields";
import { ballsOf, CueHead, CurlHead, curlShot, PuckHead, shotLeft, type HeadOpts } from "./heads";
import { Disc, Icon, Name, Off, Ring, Ic } from "./kit";
import { cueAt, curlAt, nextShot, puckAt, run } from "./play";

const S = () => ({ W: innerWidth, H: innerHeight, slot: innerHeight - 52, small: innerWidth < 385 });
const cl = (n: number) => Math.max(0, Math.ceil(n)), clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;

/* ---------- a 3D game drawn once and kept as a plain picture */
function Shot({ w, h, box, make }: { w: number; h: number; box?: string; make: (c: HTMLCanvasElement) => Promise<{ draw: (n: number) => void; dispose: () => void } | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let off = false, v: Awaited<ReturnType<typeof make>> = null; const c = ref.current!; c.setAttribute("data-wait", "1");
    void (async () => {
      try { v = await make(c); } catch (e) { console.error("shot", e); }
      if (!v || off) { c.removeAttribute("data-wait"); return; }
      for (let n = 0; n < 5 && !off; n++) { v.draw(n); await new Promise((r) => setTimeout(r, n ? 80 : 900)); }
      if (off) return; v.draw(5); const keep = document.createElement("canvas"); keep.width = c.width; keep.height = c.height; keep.getContext("2d")!.drawImage(c, 0, 0); keep.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`; c.after(keep); c.removeAttribute("data-wait");
    })();
    return () => { off = true; try { v?.dispose(); } catch { /* gone */ } };
  }, []);
  return <div style={{ position: "relative", width: w, height: h, overflow: "hidden" }}><canvas ref={ref} {...(box ? { "data-box": box, "data-three-fill": "" } : {})} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "block" }} /></div>;
}

/* ---------- words and panels: Rally's own */
type Tone = "you" | "them" | "plain";
const Word = ({ children, small, tone = "plain", ink, off }: { children: ReactNode; small?: ReactNode; tone?: Tone; ink?: string; off?: boolean }) => <div className="rll-word" data-tone={tone} style={{ top: 60 }}><b style={ink ? { color: ink } : undefined}>{off ? <Off /> : null}{children}</b>{small ? <small>{small}</small> : null}</div>;
const Waiting = ({ left, h }: { left?: number; h: number }) => <div className="nx-over scrim" style={{ height: h }}><div className="rll-seat" data-side="them" {...(left !== undefined ? { "data-counting": "" } : {})}>{left === undefined ? <Disc id="mar" s={84} dim ring="#66708C" /> : <Ring s={102} left={left} full={15} ink="#FF8657" w={5}><Disc id="mar" s={84} /></Ring>}<h2>{left === undefined ? "Marlowe is connecting" : `Marlowe has ${left} seconds`}</h2>{left === undefined ? null : <p>If they don’t make it, nobody scores this round.</p>}</div><div className="rll-seat" data-side="me"><h2>You’re in</h2></div></div>;
const Count = ({ n, pale }: { n: number; pale?: boolean }) => <div className="nx-over" style={pale ? { background: "rgb(3 5 16/.5)" } : undefined}><div className="rll-count"><CountdownCharge secondsLeft={n} rich final={false} /></div></div>;
const Drop = ({ n }: { n: number }) => <LostPanel note={`The match is still going. You have ${n} seconds to get back.`} onTry={() => {}} />;
const Edge = ({ left, full, theirs, h }: { left: number; full: number; theirs?: boolean; h: number }) => { const { W } = S(), L = 2 * (W - 8 + h - 8), ink = left <= 3 ? "#FF4A4F" : theirs ? "#FF8657" : "#22E4FF"; return <svg className="nx-edge" width={W} height={h}><defs><filter id="eg"><feGaussianBlur stdDeviation="7" /></filter></defs>{[1, 0].map((g) => <path key={g} d={`M${W / 2} 4H${W - 4}V${h - 4}H4V4H${W / 2}`} fill="none" stroke={ink} strokeWidth={g ? 14 : 6} opacity={g ? 0.55 : 1} filter={g ? "url(#eg)" : undefined} strokeDasharray={`${(L * left) / full} ${L}`} />)}</svg>; };

/* ================================================================== Puck Rush */
const puckBox = () => { const { W, H } = S(); return { w: W, h: Math.min(Math.round((W * 730) / 390), H - 68) }; };
interface PuckO { away?: boolean; lit?: "you" | "them" }
const puckSolo = (id: string, t: number, o: PuckO) => { const s = puckAt(id, t), me = run(id).me, turn = me ? -1 : 1, a = s.sticks[me]!, b = s.sticks[1 - me]!, serve = s.phase === 2;
  return { ...prInit(1, "normal", PUCKRUSH_REV_STICK), tick: s.tick + 1000, phase: serve ? PR_SERVE : PR_LIVE, phaseTick: serve ? s.tick + 1000 - 18 : 900, x: s.x * turn, y: s.y * turn, vx: s.vx * turn, vy: s.vy * turn, mx: a.x, my: a.y, kx: 0, hits: 1, goals: 0,
    live: { x: -b.x / PR_U, y: -b.y / PR_U, away: o.away, lit: o.lit, goals: [s.goals[me], s.goals[1 - me]], fresh: o.lit ? s.goals[o.lit === "you" ? me : 1 - me]! - 1 : -1, glow: o.lit ? [{ x: 0, y: o.lit === "you" ? 1.55 : -1.55, r: 1.15, rgb: o.lit === "you" ? [255, 190, 60] : [255, 84, 40], a: 0.85 }] : [] } }; };
const pxy = (x: number, y: number, h = 0) => { const b = puckBox(), p = prAt(prCamera(b.w, b.h, "stick"), x, y, h); return { x: p.x, y: p.y + 52 }; };
const Own = () => { const { W, H } = S(), [a, b] = [pxy(-0.3575, -1.8, 0.08), pxy(0.3575, -1.8, 0.08)]; return <svg style={{ position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none" }} width={W} height={H}><defs><filter id="og" x="-20%" width="140%" y="-600%" height="1300%"><feGaussianBlur stdDeviation="7" /></filter></defs><rect x={a.x} y={a.y - 4} width={b.x - a.x} height="26" fill="#05060F" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFB21C" strokeWidth="14" filter="url(#og)" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFB21C" strokeWidth="6" strokeLinecap="round" /></svg>; };
const PuckField = ({ id, t, o = {} }: { id: string; t: number; o?: PuckO }) => { const { slot } = S(), size = puckBox(); return <div className="f-slot" style={{ width: size.w, height: slot, background: "#04050F" }}><Shot w={size.w} h={size.h} make={async (c) => { const parts = await loadLook(PUCKHALL_3D), host = createHost(c, () => {}); if (!host) return null; const s = puckSolo(id, t, o), v = puckHallOn(host, parts, s as never), sz = { width: size.w, height: size.h };
  return { draw: (n) => { if (n === 5) for (let i = 16; i > 0; i--) v.draw(puckSolo(id, t - i / 60, o) as never, sz, 2, 0); v.draw(s as never, sz, 2, 0); }, dispose: () => v.dispose() }; }} /></div>; };
const P = ({ t, id = "p-win", o, h, children }: { t: number; id?: string; o?: PuckO; h?: Partial<HeadOpts>; children?: ReactNode }) => <><PuckField id={id} t={t} {...(o ? { o } : {})} /><Own /><PuckHead id={id} t={t} {...h} />{children}</>;
const Hold = ({ id, t, n }: { id: string; t: number; n: number }) => { const { W } = S(), q = puckAt(id, t), p = pxy(q.x / PR_U, q.y / PR_U), s = 74; return <div style={{ position: "absolute", left: p.x - s / 2, top: p.y - s / 2, zIndex: 6 }}><Ring s={s} left={n} full={7} w={5} ink="#FF4A4F" track="rgba(5,6,20,.5)"><span /></Ring><b style={{ position: "absolute", left: Math.min(0, W - 6 - (p.x + s / 2)), width: s, top: -50, textAlign: "center", fontSize: 40, lineHeight: "44px", fontWeight: 900, textShadow: "0 2px 10px #000" }}>{n}</b></div>; };
const PY = "#FFC94F", PT = "#FF9A80";

/* ================================================================== Cue Ball */
const poolBox = () => { const { W, H } = S(), h = H - 52 - 68, k = Math.min(W / POOL_W, Math.max(h / POOL_H, W < 385 ? 0 : 1)); return { w: W, h, k, bw: POOL_W * k, bh: POOL_H * k, x: (W - POOL_W * k) / 2, y: (h - POOL_H * k) / 2 }; };
function Pool({ id, t, above, aiming = true, pull = 0.55, hold, whites }: { id: string; t: number; above?: boolean | undefined; aiming?: boolean | undefined; pull?: number | undefined; hold?: { x: number; y: number } | undefined; whites?: boolean | undefined }) {
  const ref = useRef<HTMLCanvasElement>(null), b = poolBox();
  useEffect(() => {
    let off = false, view: Awaited<ReturnType<typeof threeView.create>> = null; const c = ref.current!, { s: s0 } = poolAt(id, t), shot = nextShot(id, t);
    const s = hold ? { ...s0, balls: s0.balls.map((q) => (q.id === POOL_CUE ? { ...q, x: hold.x * 256, y: hold.y * 256 } : q)) } : whites ? { ...s0, balls: s0.balls.map((q) => (q.id === POOL_CUE ? { ...q, x: -900 * 256 } : q)) } : s0;
    c.setAttribute("data-wait", "1"); const size = { width: b.bw, height: b.bh };
    void (async () => {
      view = await threeView.create(c, s, () => {}); if (!view || off) { c.removeAttribute("data-wait"); return; }
      poolV6Reset(); const aim = aiming && shot && !hold ? { ...shotAim(shot, s.level as never, pull), back: 16 + 90 * pull * (shot.c / 1000) } : null;
      POOL_PRESENT.aim = aim; POOL_PRESENT.aimFor = () => aim; POOL_PRESENT.facing = () => (shot ? Math.atan2(shot.b, shot.a) : -Math.PI / 2);
      const cam = POOL_PRESENT.cam; let n = 0; view.draw(s, size, devicePixelRatio, 5000); cam.behindOk = true; if (above && !cam.above()) cam.toggle(-1e8);
      await new Promise((r) => setTimeout(r, 900));
      const go = () => { if (off) return; for (let i = 0; i < 3; i++) view!.draw(s, size, devicePixelRatio, 5000 + n * 700); if (n++ < 4) setTimeout(go, 60); else { const keep = document.createElement("canvas"); keep.width = c.width; keep.height = c.height; view!.draw(s, size, devicePixelRatio, 9000); keep.getContext("2d")!.drawImage(c, 0, 0); keep.style.cssText = c.style.cssText; c.after(keep); c.removeAttribute("data-wait"); } }; go();
    })();
    return () => { off = true; try { view?.dispose(); } catch { /* gone */ } };
  }, []);
  return <div className="p3 f-slot" data-arena-slot="" style={{ width: b.w, height: b.h, overflow: "hidden" }}><div style={{ position: "absolute", left: b.x, top: b.y, width: b.bw, height: b.bh }}><canvas ref={ref} style={{ position: "absolute", display: "block" }} /></div></div>;
}
/** The view drawn from above maps world px like this: read once the table has settled. */
function Above({ children }: { children: (v: (x: number, y: number) => { x: number; y: number }) => ReactNode }) {
  const [ok, set] = useState(false), b = poolBox(), { W, H } = S();
  useEffect(() => { const i = setInterval(() => { if (document.querySelector(".p3 [data-wait]") || !POOL_PRESENT.toView) return; set(true); clearInterval(i); }, 60); return () => clearInterval(i); }, []);
  if (!ok) return <i data-wait="1" />; const v = (x: number, y: number) => { const q = POOL_PRESENT.toView!(x, y); return { x: q.x * b.k + b.x, y: q.y * b.k + b.y + 52 }; };
  return <svg style={{ position: "absolute", inset: 0, zIndex: 5 }} width={W} height={H}><defs><linearGradient id="ck" x1="0" x2="1"><stop offset="0" stopColor="#3A150A" /><stop offset=".34" stopColor="#8E3A18" /><stop offset=".36" stopColor="#FF8657" /><stop offset=".4" stopColor="#E9C28C" /><stop offset="1" stopColor="#F2D9AE" /></linearGradient><clipPath id="cc"><rect y="52" width={W} height={b.h} /></clipPath></defs><g clipPath="url(#cc)">{children(v)}</g></svg>;
}
/** Marlowe's cue, seen from above, so their shot is somebody's: the 3D table draws no cue from up there. */
const Stick = ({ id, t, pull }: { id: string; t: number; pull: number }) => <Above>{(v) => { const w = cueAt(id, t).play.table.balls.find((b) => b.id === 0)!, n = nextShot(id, t)!, l = Math.hypot(n.a, n.b), A = v(w.x / 256, w.y / 256), B = v(w.x / 256 + (n.a / l) * 60, w.y / 256 + (n.b / l) * 60), a = Math.atan2(B.y - A.y, B.x - A.x); return <g transform={`translate(${A.x} ${A.y}) rotate(${(a * 180) / Math.PI}) translate(${-(14 + pull * 44)} 0)`}><path d="M-300 9L0 7V11L-300 17Z" fill="rgba(0,0,0,.35)" /><path d="M-300 -5.5L-4 -2.4V2.4L-300 5.5Z" fill="url(#ck)" /><rect x="-7" y="-2.4" width="3" height="4.8" fill="#fff" /><rect x="-4" y="-2.4" width="4" height="4.8" rx="1.2" fill="#2F7BD8" /></g>; }}</Above>;
/** The lag: each white on its own side, from the match's own opener. */
const Lag = ({ id, t }: { id: string; t: number }) => <Above>{(v) => { const o = cueAt(id, t).opener, near = v(0, o.line / 256), me = run(id).me; return <>{[0, 1].map((k) => { const seat = k ? 1 - me : me, b = o.whites[seat]!, ink = k ? "#FF8657" : "#22E4FF", p = v(b.x / 256, b.y / 256), s0 = v(LAG_X[seat]!, o.line / 256), top = o.far[seat] ? v(LAG_X[seat]!, 40).y : p.y; return <g key={k}><rect x={p.x - 20} width="40" y={top} height={Math.max(0, (o.far[seat] ? Math.max(p.y, s0.y) : s0.y) - top)} fill={ink} opacity=".24" rx="20" /><circle cx={p.x} cy={p.y} r="10.5" fill="#F6F2E6" /><circle cx={p.x} cy={p.y} r="16" fill="none" stroke={ink} strokeWidth="3" /></g>; })}<line x1={v(LAG_X[0], 0).x - 60} x2={v(LAG_X[1], 0).x + 60} y1={near.y} y2={near.y} stroke="#fff" strokeWidth="2" strokeDasharray="6 6" opacity=".9" /></>; }}</Above>;
const View = () => <span className="vw"><svg viewBox="0 0 32 32" width={30} height={30} fill="none" stroke="#F2C75C" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M11 9l5-4 5 4M11 15l5-4 5 4" /><path d="M5 23l11-4 11 4-11 4z" /></svg></span>;
const Tip = () => <svg viewBox="0 0 48 48" width={48} height={48} style={{ flex: "none" }}><circle cx={24} cy={24} r={23.2} fill="#0E0A08" stroke="#C9985A" strokeWidth={1.4} /><circle cx={24} cy={24} r={20.6} fill="#F1E7CF" /><path d="M24 7v34M7 24h34" stroke="rgba(0,0,0,0.12)" strokeWidth={0.8} /><circle cx={24} cy={24} r={3.4} fill="#D8262C" /></svg>;
const Foot = ({ mine, b, small, power = 0, controls = mine, face = mine === false }: { mine: boolean | null; b: ReactNode; small: ReactNode; power?: number; controls?: boolean | null; face?: boolean }) => <footer className="rail" data-turn={mine === null ? undefined : mine ? "you" : "them"}>{face ? <Disc id="mar" s={40} ring="var(--them)" /> : null}<span className="rail-w"><b>{b}</b><small>{small}</small></span>{controls ? <><View /><Gauge w={52} h={34} power={power} /><Tip /></> : null}</footer>;
const nx = (id: string, t: number, seat: number) => { const q = ballsOf(id, t, seat); return q.togo ? `${q.togo === 1 ? "One more" : q.togo === 4 ? "Any four" : q.togo === 3 ? "Three more" : "Two more"}, then the black` : seat ? "On the black" : "Pot the black to win"; };
const Map = ({ id, t, aim }: { id: string; t: number; aim?: boolean }) => { const { H, small } = S(), w = small ? 72 : 90, h = small ? 128 : 160; return <Canvas w={w} h={h} k={`${id}${t}`} style={{ position: "absolute", left: 10, top: H - 68 - 12 - h, zIndex: 5 }} draw={(c) => { const { s } = poolAt(id, t), shot = nextShot(id, t); drawPoolMap(c, w, h, s, aim && shot ? shotAim(shot, s.level as never, 0.6) : null); }} />; };
const C = ({ t, id = "c-win", above, pull = 0.55, aiming = true, hold, h, shot, foot, edge, lag, stick = true, map = true, children }: { t: number; id?: string; above?: boolean; pull?: number; aiming?: boolean; hold?: { x: number; y: number }; h?: Partial<HeadOpts>; shot?: number; foot?: ReactNode; edge?: boolean; lag?: boolean; stick?: boolean; map?: boolean; children?: ReactNode }) => {
  const s = cueAt(id, t), mine = s.play.turn === run(id).me, up = above ?? !mine, n = nextShot(id, t), b = poolBox();
  return <><Pool id={id} t={t} above={up} pull={pull} aiming={aiming} hold={hold} whites={lag} />{lag ? <Lag id={id} t={t} /> : null}{!mine && aiming && !hold && n && stick && !lag ? <Stick id={id} t={t} pull={pull * (n.c / 1000)} /> : null}{map && !up ? <Map id={id} t={t} aim={aiming} /> : null}{edge ? <Edge left={shot ?? shotLeft(id, t)} full={12} theirs={!mine} h={b.h} /> : null}{foot ?? <Foot mine={mine} b={mine ? "Your shot" : "Marlowe’s shot"} small={nx(id, t, mine ? 0 : 1)} power={aiming && n ? (pull * n.c) / 1000 : 0} />}<CueHead id={id} t={t} {...(shot !== undefined ? { shot } : {})} {...h} />{children}</>;
};

/* ================================================================== Curl Champ, on curlRev 9's ice */
const MINE = 1, aids9 = curl9AidsFor("normal");
const liveSheet = (id: string, t: number) => { const s = curlAt(id, t); return s.openedAt ? s.play.table.sheet : s.opener.sheets[run(id).me]!; };
const turnOf = (id: string, t: number) => { const s = curlAt(id, t); return s.openedAt ? s.play.turn : run(id).me; };
/** The match as Practice's own state: the reds first, then mine, and the frost the stone in hand will cross. */
function sheet9(id: string, t: number): CurlingState & { rivalTurn?: boolean } {
  const s = curlAt(id, t), me = run(id).me, raw = liveSheet(id, t); if (!s.openedAt) { const o = curlOpenerSheet(s.opener, me); return order(o, raw, false, !!o.over); }
  const sh = curlChampSheet(s.play.table, me, s.play.turn, 3); return order(sh, raw, s.play.turn !== me, curlCounting(s.play.table));
}
function order(s: CurlingState, raw: CurlingState, rivalTurn: boolean, count: boolean): CurlingState & { rivalTurn?: boolean } {
  const ix = s.x.map((_, i) => i), go = [...ix.filter((i) => s.team[i] !== MINE_TEAM), ...ix.filter((i) => s.team[i] === MINE_TEAM)], reds = go.filter((i) => s.team[i] !== MINE_TEAM).length, pick = (a: readonly number[]) => go.map((i) => a[i] ?? 0);
  const k = raw.phase === 1 ? raw.active : raw.x.length, mine = go.length - reds;
  return { ...s, x: pick(s.x), y: pick(s.y), vx: pick(s.vx), vy: pick(s.vy), team: pick(s.team), live: pick(s.live), curl: pick(s.curl), theirs: reds, thrown: mine, active: s.active < 0 ? -1 : go.indexOf(s.active), frost: Array(8).fill((raw.frost ?? [])[k] ?? []) as never, rivalTurn, tick: s.tick + 2000, restTick: count ? s.tick + 2000 : s.tick, hitTick: s.hitTick + 2000, redPlan: count ? ([[0, mine]] as never) : [], redNext: count ? 1 : 0 };
}
const MINE_TEAM = MINE === 1 ? curlOpenerSheet({ winner: null, sheets: [{ x: [0], phase: 0 }] } as never, 0).team[0]! : 0;
/** The throw in hand at t, or the one running: when it began, what was called, and where it came to rest. */
function throwAt(id: string, t: number) {
  const step = 1 / 60; let a = t; while (a > 0 && liveSheet(id, a).phase !== CURL_AIM) a -= step; let b = Math.max(t, a) ; while (b < t + 14 && !liveSheet(id, b).held) b += step; const held = liveSheet(id, b).held; if (!held) return null;
  let r = b; while (r < b + 16 && liveSheet(id, r).phase !== CURL_AIM) r += step; const before = liveSheet(id, r - step * 2), i = before.x.length - 1, [, , c, sx] = held;
  return { aimAt: a, startX: sx!, turn: c! & 1, ghost: { x: before.x[i]! / CU, y: before.y[i]! / CU }, live: !!before.live[i] };
}
export function guideAt(id: string, t: number, push: number | null, ghost?: { x: number; y: number }): { s: CurlingState; aim: CurlAim } {
  const s = sheet9(id, t), th = throwAt(id, t); const none = { s, aim: null as never }; if (!th || s.over) return none;
  const maker = new CurlGuideMaker(aids9), hold = { ghost: ghost ?? { x: Math.max(-120, Math.min(120, Math.round(th.ghost.x))), y: Math.max(-150, Math.min(150, Math.round(th.ghost.y))) }, startX: th.startX, turn: th.turn, pushPx: push, nudge: 0 }, first = s.phase === CURL_AIM ? null : maker.make(sheet9(id, th.aimAt), { ...hold, pushPx: null }); void first;
  let g: CurlGuide; if ((s as never as { rivalTurn: boolean }).rivalTurn) g = { say: "", sub: "", tone: "red", lit: -1, strike: false, ghost: hold.ghost, call: { broomX: 0, weight: 316 }, look: null, push: null, frost: 0 }; else g = maker.make(s, hold);
  return { s, aim: { broomX: g.call.broomX, broomY: 0, turn: th.turn, startX: th.startX, swipe: null, path: null, keyWeight: null, guide: g, aids9 } as never };
}
type Say = { say?: string; sub?: string; tone?: CurlTone };
const K = ({ t, id = "k-win", push = null, words, count, h, mid, edge, shot, ghost, turnKey = true, plain, noGhost, children }: { t: number; id?: string; push?: number | null; words?: Say; count?: boolean; h?: Partial<HeadOpts>; mid?: [string, string]; edge?: boolean; shot?: number; ghost?: { x: number; y: number }; turnKey?: boolean; plain?: boolean; noGhost?: boolean; children?: ReactNode }) => {
  const { W, H, slot } = S(), b = { k: Math.min(W / CURLING_W, (H - 68) / CURLING_H_V5) }, bw = CURLING_W * b.k, bh = CURLING_H_V5 * b.k, x = (W - bw) / 2, q = useRef<ReturnType<typeof guideAt> | null>(null); q.current ??= guideAt(id, t, push, ghost);
  const { s, aim } = q.current, g = (aim as { guide?: CurlGuide } | null)?.guide, said: CurlGuide = { ...(g ?? { ghost: { x: 0, y: 0 }, call: { broomX: 0, weight: 300 }, look: null, push: null, lit: -1, strike: false, frost: 0, say: "", sub: "", tone: "plain" as CurlTone }), ...words }, table = curlAt(id, t).play.table, rival = (s as { rivalTurn?: boolean }).rivalTurn, aiming = s.phase === CURL_AIM && !s.over;
  return <><div className="f-slot" style={{ width: W, height: slot }}><Shot w={W} h={slot} box={`${x.toFixed(1)},0`} make={async (c) => { const v = await createCurlArena(c, () => {}); if (!v) return null; c.dataset["box"] = `${x.toFixed(1)},0`; return { draw: (n) => { CURL_PRESENT.aim = plain ? null : aim; v.draw({ ...s, noGhost } as never, { width: bw, height: bh }, 2, 5000 + n * 1000); }, dispose: () => { CURL_PRESENT.aim = null; v.dispose(); } }; }} />
    <Canvas w={W} h={slot} k={`${id}${t}`} style={{ position: "absolute", left: 0, top: 0 }} draw={(c) => { c.translate(x, 0); c.scale(b.k, b.k); c.save(); c.beginPath(); c.rect(0, 0, 108, 107); c.clip(); drawCurlScreen(c, s, rival || plain ? null : aim, null, 0); c.restore(); if (count) { const n = curlCount(table.sheet, table.owner).counting; c.strokeStyle = "#0b1a3c"; c.lineWidth = 2; for (const i of n) { c.beginPath(); c.arc(17 + 41 + (table.sheet.x[i]! / CU) * 0.2, 19 + 41 + (table.sheet.y[i]! / CU) * 0.2, 6.4, 0, 7); c.stroke(); } } drawCurlGuideHud(c, { ...s, over: 0, phase: aiming && !rival && !plain ? CURL_AIM : 9 } as never, said, aids9, curlStateView(s), 0); }} /></div>
    {aiming && !rival && turnKey && !plain ? <span className="nx-turn" style={{ top: 52 + Math.min(bh, slot) - 52 }}>{(aim as CurlAim).turn === 0 ? "Curls right ↷" : "↶ Curls left"}</span> : null}{edge ? <Edge left={shot ?? curlShot(id, t)} full={10} theirs={!!rival} h={slot} /> : null}<CurlHead id={id} t={t} {...(mid ? { mid } : {})} {...h} />{children}</>;
};

/* ================================================================== after the match */
interface Mark { t: number; me: boolean; kind: "point" | "pot" | "black" | "miss" | "foul" | "stone"; n?: number }
const marksOf = (id: string): Mark[] => { const out: Mark[] = [], end = run(id).end, me = run(id).me;
  if (id[0] === "p") { let p = puckAt(id, 0).goals; for (let i = 1; i <= end; i++) { const q = puckAt(id, i / 60).goals; for (const k of [0, 1]) if (q[k] !== p[k]) out.push({ t: i / 60, me: k === me, kind: "point", n: q[k]! }); p = q; } }
  if (id[0] === "c") { let last: unknown = null; for (let i = 1; i <= end; i++) { const s = cueAt(id, i / 60), c = s.play.table.call; if (!s.openedAt || !c || c === last) continue; last = c; out.push({ t: i / 60, me: c.seat === me, kind: c.what === "pot" ? "pot" : c.what === "black-won" ? "black" : c.what === "miss" || c.what === "weak-break" ? "miss" : "foul" }); } }
  if (id[0] === "k") { let last: unknown = null, was = [0, 0]; for (let i = 1; i <= end; i++) { const s = curlAt(id, i / 60), T = s.play.table, c = T.call; if (!s.openedAt || !c || c === last) continue; last = c; if (c.seat !== undefined) out.push({ t: i / 60, me: c.seat === me, kind: "stone" }); if (c.what === "end" || c.what === "extra" || i >= end - 1) { for (const k of [0, 1]) if (T.points[k]! > was[k]!) out.push({ t: i / 60, me: k === me, kind: "point", n: T.points[k]! }); was = [...T.points]; } } }
  return out; };
const kept: Record<string, Mark[]> = {};
const Line = ({ id, w, h, full, now }: { id: string; w: number; h: number; full: number; now?: number }) => { const all = (kept[id] ??= marksOf(id)), P = now === undefined ? 10 : 14, X = (t: number) => P + (t / full) * (w - 2 * P), mid = h / 2, end = run(id).end / 60, Y = "var(--jz-live-you)", T = "var(--jz-live-them)", lost = "var(--jz-live-lost)"; let prev: { x: number; me: boolean; high: boolean } | null = null;
  return <svg className="nx-story" viewBox={`0 0 ${w} ${h}`}><line x1={P} x2={X(end)} y1={mid} y2={mid} stroke={lost} strokeWidth={2} strokeLinecap="round" /><line x1={X(end)} x2={w - P} y1={mid} y2={mid} stroke={lost} strokeDasharray="3 5" opacity={0.5} />{all.map((m, i) => { const x = X(m.t), up = m.me ? -1 : 1, ink = m.me ? Y : T, small = id[0] === "k" && m.kind === "point" ? 20 : 15;
    if (m.kind === "point") { const high = h > 90 && id[0] === "p" && !!prev && prev.me === m.me && x - prev.x < 21 && !prev.high; prev = { x, me: m.me, high }; const at = mid + up * (h < 110 && id[0] === "p" ? (high ? 35 : 15) : high ? 44 : Math.min(id[0] === "k" ? 34 : 24, mid - 10)); void small; return <g key={i}><line x1={x} x2={x} y1={mid} y2={at - up * 8} stroke={ink} strokeWidth={2} /><circle cx={x} cy={at} r={9.5} fill={ink} /><text x={x} y={at + 4} fontSize={11} fontWeight={900} textAnchor="middle" fill="var(--jz-live-dark)">{m.n}</text></g>; }
    const y = mid + up * 14; if (m.kind === "foul") return <g key={i} stroke={ink} strokeWidth={2.6} strokeLinecap="round">{[1, -1].map((d) => <line key={d} x1={x - 4.5} x2={x + 4.5} y1={y - 4.5 * d} y2={y + 4.5 * d} />)}</g>;
    if (m.kind === "black") return <circle key={i} cx={x} cy={y} r={8} fill="#05060A" stroke={ink} strokeWidth={2.5} />; return <circle key={i} cx={x} cy={y} r={m.kind === "pot" ? 6.5 : m.kind === "stone" ? 3.4 : 2.6} fill={ink} opacity={m.kind === "pot" ? 1 : 0.75} />; })}{now === undefined ? null : <line x1={X(now)} x2={X(now)} y1={1.5} y2={h - 1.5} stroke="#fff" strokeWidth={3} strokeLinecap="round" />}</svg>; };
const INKS: Record<string, CSSProperties> = { c: {}, p: { "--jz-live-you": "#FFC34A", "--jz-live-you-ink": "#FFC94F", "--jz-live-them": "#FF7A5E", "--jz-live-them-ink": "#FF9A80" } as never, k: { "--jz-live-you": "#FFC34A", "--jz-live-you-ink": "#FFC94F", "--jz-live-them": "#FF6A78", "--jz-live-them-ink": "#FF97A0" } as never };
const Top = () => <div className="rll-top"><span>Round 1 of 3</span><span className="nx-menu"><Icon name="menu" size={20} /></span></div>;
const Next = () => <p className="rll-next">Round results in 9 s</p>;
const totals = (id: string): { final: [number, number]; pts: [number, number] } => { const e = run(id).end / 60, me = run(id).me; let f: number[], p: number[]; if (id[0] === "p") { f = [...puckAt(id, e).goals]; p = f.map((n) => Math.min(200, n * 40)); } else if (id[0] === "k") { f = [...curlAt(id, e).play.table.points]; p = f.map((n) => Math.min(200, n * 40)); } else { const T = cueAt(id, e).play.table; f = [ballsOf(id, e, 0).down, ballsOf(id, e, 1).down]; p = [cueBallPoints(T, 0), cueBallPoints(T, 1)]; } const o = (a: number[]) => [a[me]!, a[1 - me]!] as [number, number]; return { final: o(f), pts: o(p) }; };
const Result = ({ id, won, why, full, story, keyed, note, big }: { id: string; won: boolean | null; why: string; full: number; story: string; keyed: string; note: string; big?: [ReactNode, ReactNode] }) => { const { final, pts } = totals(id), hi = Math.max(...pts), lo = Math.min(...pts), score = won === null ? pts : won ? [hi, lo] : [lo, hi], f = big ?? final, { W, small } = S();
  return <div className="rll-page" data-won={won === null ? "draw" : won ? "yes" : "no"} style={INKS[id[0]!]}><Top /><h1 className="rll-title">{won === null ? "A draw" : won ? "You win" : "Marlowe wins"}</h1><p className="rll-why">{why}</p>
    <div className="rll-final"><div data-lost={won === false ? "" : undefined}><Disc id="me" s={small ? 56 : 68} ring={won ? "var(--jz-gold)" : "var(--jz-live-you)"} /><Name id="me" className="rll-name" /></div><p className="rll-big"><span data-lost={won === false ? "" : undefined}>{f[0]}</span><i>–</i><span data-lost={won ? "" : undefined}>{f[1]}</span></p><div data-lost={won ? "" : undefined}><Disc id="mar" s={small ? 56 : 68} ring="var(--jz-live-them)" /><Name id="mar" className="rll-name" /></div></div>
    <div className="rll-panel"><h3>{story}<span>{clock(run(id).end / 60)}</span></h3><Line id={id} w={W - 72} h={small ? 92 : 126} full={Math.max(full, run(id).end / 60)} /><p className="rll-keys"><span>You above the line</span><span>Marlowe below</span></p>{small ? null : <p style={{ marginTop: 4, fontSize: 12, lineHeight: "16px", color: "var(--jz-live-soft)", fontWeight: 600 }}>{keyed}</p>}</div>
    <div className="rll-panel"><h3>Points this round</h3><div className="rll-points"><b>{score[0]}</b><span>{note}</span><b>{score[1]}</b></div></div>
    <div className="rll-acts"><Button block size={52} variant="secondary"><Icon name="rematch" size={22} />Watch the replay</Button><Next /></div></div>; };
const Never = () => <div className="rll-page"><Top /><div className="rll-none"><div><Disc id="mar" s={104} dim ring="#66708C" /></div><h1 className="rll-title">Marlowe didn’t connect</h1><p className="rll-why">Nobody scores this round. Your totals stay as they were.</p></div><Next /></div>;
/** The replay: the field as it was played, above the same dock as Rally's. The field is drawn at its match size and the dock covers its foot. */
const Replay = ({ id, name, sub, now, full, moment, last, children }: { id: string; name: string; sub: string; now: number; full: number; moment: string; last: string; children: ReactNode }) => { const { W } = S(); return <div style={{ position: "absolute", inset: 0, ...INKS[id[0]!] }}>{children}<div className="rll-replay-head" style={{ position: "absolute", zIndex: 30, left: 0, right: 0, top: 0, background: "var(--jz-live-page)" }}><span className="rll-back"><Icon name="back" size={24} /></span><h1>{name}<small>{sub}</small></h1></div>
  <div className="rll-dock" style={{ position: "absolute", zIndex: 30, left: 0, right: 0, bottom: 0 }}><p className="rll-moment">{moment}<span>{clock(now)} / {clock(run(id).end / 60)}</span></p><div className="rll-scrub"><Line id={id} w={W - 36} h={66} full={Math.max(full, run(id).end / 60)} now={now} /></div><div className="rll-keyrow">{([["½ speed"], [<Icon key="b" name="back" size={22} />], [<svg key="p" viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>, 1], [<Icon key="n" name="chevron-right" size={24} />], [last]] as [ReactNode, number?][]).map(([c, play], i) => <button key={i} type="button" className={play ? "rll-play" : ""}>{c}</button>)}</div></div></div>; };
void Ic;

/* ================================================================== the pages */
const D = (label: string, f: () => ReactNode) => ({ label, draw: f });
const Kcount = { zero: true, on: null } as const;
export const PAGES: Record<string, { label: string; draw: (o: Record<string, never>) => ReactNode }> = {
  "p-01": D("Waiting for the rival", () => <P t={0.2} h={{ zero: true, wait: true, left: 60 }}><Waiting h={puckBox().h} /></P>),
  "p-02": D("Still waiting: their seconds", () => <P t={0.2} h={{ zero: true, wait: true, left: 60 }}><Waiting left={9} h={puckBox().h} /></P>),
  "p-03": D("3, 2, 1", () => <P t={0.2} h={{ zero: true, left: 60 }}><Count n={2} /></P>),
  "p-04": D("Playing: puck in their half", () => <P t={34} />),
  "p-05": D("Playing: your strike", () => <P t={21.4} />),
  "p-06": D("You score", () => <P t={22.55} o={{ lit: "you" }} h={{ flash: 0 }}><Word ink={PY}>Goal</Word></P>),
  "p-07": D("They score", () => <P t={37.25} o={{ lit: "them" }} h={{ flash: 1 }}><Word ink={PT}>Marlowe scores</Word></P>),
  "p-08": D("Match point to you", () => <P t={32.2}><Word ink={PY}>Match point</Word></P>),
  "p-09": D("Match point to them", () => <P id="p-loss" t={41}><Word ink={PT} small="Marlowe">Match point</Word></P>),
  "p-10": D("4–4: the next goal wins", () => <P id="p-draw" t={56.6}><Word>Next goal wins</Word></P>),
  "p-11": D("Held too long: 7 second rule", () => <P id="p-extra" t={24.4}><Hold id="p-extra" t={24.4} n={3} /><Word small="or the puck goes to Marlowe">Shoot</Word></P>),
  "p-12": D("The rival goes quiet", () => <P t={34} o={{ away: true }} h={{ away: 7 }}><Word off small="Play on">Marlowe’s gone quiet</Word></P>),
  "p-13": D("The rival is back", () => <P t={36.3}><Word ink={PT}>Marlowe’s back</Word></P>),
  "p-14": D("Your line drops", () => <P t={36.3}><Drop n={6} /></P>),
  "p-15": D("Extra time (last round, level)", () => <P id="p-extra" t={62.5}><Word>Next goal wins</Word></P>),
  "p-16": D("Result: won", () => <Result id="p-win" won why={`First to five, with ${Math.floor(60 - run("p-win").end / 60)} seconds left.`} full={60} story="Every goal" keyed="Each number is that player’s goals so far" note="40 for each goal" />),
  "p-17": D("Result: lost", () => <Result id="p-loss" won={false} why={`Marlowe got to five with ${Math.floor(60 - run("p-loss").end / 60)} seconds left.`} full={60} story="Every goal" keyed="Each number is that player’s goals so far" note="40 for each goal" />),
  "p-18": D("Result: a draw", () => <Result id="p-draw" won={null} why="Four each after 60 seconds." full={60} story="Every goal" keyed="Each number is that player’s goals so far" note="40 for each goal" />),
  "p-19": D("The replay", () => <Replay id="p-win" name="Puck Rush" sub="You 5–3 Marlowe" now={22.1} full={60} moment="Your third goal" last="Turn round"><div className="nx-shrink"><PuckField id="p-win" t={22.1} /></div></Replay>),
  "p-20": D("They never came", () => <Never />),

  "c-01": D("Waiting for the rival", () => <C t={0.1} above aiming={false} map={false} h={{ on: null, zero: true, wait: true, left: 180 }} foot={<Foot mine={null} controls={false} b="Cue Ball" small="Any four of yours, then the black" />}><Waiting h={poolBox().h} /></C>),
  "c-02": D("Still waiting: their seconds", () => <C t={0.1} above aiming={false} map={false} h={{ on: null, zero: true, wait: true, left: 180 }} foot={<Foot mine={null} controls={false} b="Cue Ball" small="Any four of yours, then the black" />}><Waiting left={9} h={poolBox().h} /></C>),
  "c-03": D("3, 2, 1", () => <C t={0.1} above aiming={false} map={false} h={{ on: null, zero: true, left: 180 }} foot={<Foot mine={null} controls={false} b="Cue Ball" small="Any four of yours, then the black" />}><Count n={2} /></C>),
  "c-04": D("Who breaks: both play at once", () => <C t={3.2} above aiming={false} lag h={{ on: null, left: 177 }} foot={<Foot mine={null} b="Who breaks?" small="Up and back: nearest the foot" power={0.55} />} />),
  "c-05": D("You break", () => <C t={5.2} above aiming={false} lag h={{ on: 0, left: 175 }} shot={12} foot={<Foot mine b="You break" small="Yours is nearer the foot" />} />),
  "c-06": D("Your shot", () => <C t={71.2} />),
  "c-07": D("Your shot: pulling back", () => <C t={62.2} pull={1} foot={<Foot mine b="Let go to shoot" small="Push back up to think again" power={(nextShot("c-win", 62.2)!.c) / 1000} />} />),
  "c-08": D("Your shot, running", () => <C t={70.55} aiming={false} map={false} foot={<Foot mine controls={false} b="Your shot" small={nx("c-win", 70.55, 0)} />} />),
  "c-09": D("In: you go again", () => <C t={64.15} above aiming={false} foot={<Foot mine controls={false} b="In. You go again" small={nx("c-win", 64.15, 0)} />} />),
  "c-10": D("Their shot: you see their cue", () => <C t={85.5} pull={0.75} />),
  "c-11": D("Their shot, running", () => <C t={87.1} aiming={false} foot={<Foot mine={false} b="Marlowe’s shot" small={nx("c-win", 87.1, 1)} />} />),
  "c-12": D("They pot one and stay on", () => <C t={106.5} aiming={false} foot={<Foot mine={false} b="Marlowe pots one" small={`They go again. ${nx("c-win", 106.5, 1)}`} />} />),
  "c-13": D("Your foul: they place the white", () => <C t={83.4} aiming={false} hold={{ x: 236, y: 420 }} above foot={<Foot mine={false} b="Marlowe places the white" small="Your foul: the white went in" />} />),
  "c-14": D("Shot clock nearly out", () => <C t={72.2} shot={3} edge foot={<Foot mine b={<span style={{ color: "#FF9A90" }}>3 seconds</span>} small="Shoot, or it’s Marlowe’s turn" power={0.3} />} />),
  "c-15": D("Match point to you: the black", () => <C t={121.6} pull={0.7} foot={<Foot mine b="For the match" small="Pot the black to win" power={0.5} />} />),
  "c-16": D("Match point to them", () => <C id="c-loss" t={128.9} pull={0.7} foot={<Foot mine={false} b="For the match" small="Marlowe is on the black" />} />),
  "c-17": D("The rival goes quiet", () => <C t={103.2} aiming={false} shot={6} h={{ away: 6 }} foot={<Foot mine={false} b="Marlowe’s gone quiet" small="Their shot clock keeps running" />} />),
  "c-18": D("The rival is back", () => <C t={103.9} pull={0.2} foot={<Foot mine={false} b="Marlowe’s back" small="Still their shot" />} />),
  "c-19": D("Your line drops", () => <C t={71.2}><Drop n={6} /></C>),
  "c-20": D("Nearly time", () => <C id="c-extra" t={134.5} h={{ left: 16 }} foot={<Foot mine b="16 seconds left" small="Level. A pot puts you ahead" power={0.3} />} />),
  "c-21": D("Extra time (last round, level)", () => <C id="c-extra" t={151} foot={<Foot mine b="Next lead wins" small="Pot this and the match is yours" />} />),
  "c-22": D("Result: won", () => <Result id="c-win" won why="Both on the black, and you potted it." full={180} story="Every shot" keyed="Big dots are pots, small ones misses, a cross a foul" note="Balls, position and the black" big={[5, 4]} />),
  "c-23": D("Result: lost", () => <Result id="c-loss" won={false} why="Both on the black, and Marlowe potted it." full={180} story="Every shot" keyed="Big dots are pots, small ones misses, a cross a foul" note="Balls, position and the black" big={[4, 5]} />),
  "c-24": D("Result: a draw", () => <Result id="c-draw" won={null} why="Level on points when the time ran out." full={180} story="Every shot" keyed="Big dots are pots, small ones misses, a cross a foul" note="Balls and position" />),
  "c-25": D("The replay", () => <Replay id="c-win" name="Cue Ball" sub="You won on the black" now={123} full={180} moment="Shot 19, the black" last="From above"><Pool id="c-win" t={123} pull={0.7} /></Replay>),
  "c-26": D("They never came", () => <Never />),

  "k-01": D("Waiting for the rival", () => <K t={0.2} plain words={{ say: "", sub: "" }} mid={["First", "stone"]} h={{ ...Kcount, wait: true }}><Waiting h={S().slot} /></K>),
  "k-02": D("Still waiting: their seconds", () => <K t={0.2} plain words={{ say: "", sub: "" }} mid={["First", "stone"]} h={{ ...Kcount, wait: true }}><Waiting left={9} h={S().slot} /></K>),
  "k-03": D("3, 2, 1", () => <K t={0.2} plain words={{ say: "", sub: "" }} mid={["First", "stone"]} h={Kcount}><Count n={2} pale /></K>),
  "k-04": D("First stone: you both throw at once", () => <K t={2.4} words={{ say: "Nearest picks the order", sub: "You both throw one, hidden till they stop", tone: "gold" }} mid={["First", "stone"]} h={Kcount} />),
  "k-05": D("You were nearer: you choose", () => <K id="k-loss" t={12.6} plain words={{ say: "Yours is nearer", sub: "You choose. 5 seconds", tone: "gold" }} mid={["First", "stone"]} h={Kcount}><div className="nx-pick" style={{ bottom: 40 }}><span>Throw first</span><span data-gold="">Throw last<small>The last stone is yours</small></span></div></K>),
  "k-06": D("Your stone: drag to aim", () => <K t={42} words={{ sub: "Stone 2 of 3. Drag to aim, push up to throw" }} />),
  "k-07": D("Your stone: pushing", () => <K t={43.5} push={150} />),
  "k-08": D("Your stone, running: sweep the frost", () => <K t={130.35} />),
  "k-09": D("Their stone: you see where they aim", () => <K t={53.6} words={{ say: "Marlowe’s stone", sub: "The red ring is where they’re aiming", tone: "red" }} />),
  "k-10": D("Their stone, running", () => <K t={58} words={{ say: "Marlowe’s stone", sub: "Watch where it stops", tone: "red" }} />),
  "k-11": D("Shot clock nearly out", () => <K t={64.6} edge shot={3} h={{}} words={{ say: "3 seconds", sub: "Throw, or you lose this stone", tone: "red" }} />),
  "k-12": D("The end is counted: you score", () => <K id="k-loss" t={84.6} count plain h={{ flash: 0 }} words={{ say: "You score 1", sub: "Next end: you first, Marlowe last", tone: "good" }} />),
  "k-13": D("The end is counted: they score", () => <K t={86.2} count plain h={{ flash: 1 }} words={{ say: "Marlowe scores 1", sub: "Next end: Marlowe first, you last", tone: "red" }} />),
  "k-14": D("Match point to you: the last stone", () => <K t={147} words={{ say: "For the match", sub: "Your last stone. Two nearest wins it", tone: "gold" }} />),
  "k-15": D("Match point to them", () => <K id="k-loss" t={145.6} words={{ say: "For the match", sub: "Marlowe’s last stone", tone: "red" }} />),
  "k-16": D("The rival goes quiet", () => <K t={53.6} h={{ away: 5 }} noGhost words={{ say: "Marlowe’s gone quiet", sub: "Their shot clock keeps running", tone: "plain" }} />),
  "k-17": D("The rival is back", () => <K t={54.4} words={{ say: "Marlowe’s back", sub: "Still their stone", tone: "red" }} />),
  "k-18": D("Your line drops", () => <K t={42}><Drop n={6} /></K>),
  "k-19": D("Extra stones: nearest wins", () => <K id="k-extra" t={159.8} words={{ say: "Level. One stone each", sub: "Nearest the middle wins", tone: "gold" }} />),
  "k-20": D("Result: won", () => <Result id="k-win" won why="Your last stone counted two." full={160} story="Every stone" keyed="Dots are stones, numbers the points so far" note="40 for each point" />),
  "k-21": D("Result: lost", () => <Result id="k-loss" won={false} why="Marlowe’s last stone counted two." full={160} story="Every stone" keyed="Dots are stones, numbers the points so far" note="40 for each point" />),
  "k-22": D("Result: a draw", () => <Result id="k-draw" won={null} why="Two extra stones each, and still level." full={160} story="Every stone" keyed="Dots are stones, numbers the points so far" note="40 for each point" />),
  "k-23": D("The replay", () => <Replay id="k-win" name="Curl Champ" sub="You 2–1 Marlowe" now={152} full={160} moment="Your last stone" last="From above"><K t={152} words={{ say: "", sub: "" }} /></Replay>),
  "k-24": D("They never came", () => <Never />),
};
void Button; void curlThrowOutlook;

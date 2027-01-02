/** Round 2's fields: each is its Practice screen's own picture at its Practice size, fed from the live match. */
import { useEffect, useRef, type ReactNode } from "react";
import { BF_HIDDEN, BF_W } from "@/lib/arcade/blockfall";
import { blockzoneLayout, drawBlockzoneNeon } from "@/lib/arcade/blockzoneNeon.renderer";
import { CU, CURL_AIM, curlHeldAt, CURLING_H_V5, CURLING_W, type CurlingState } from "@/lib/arcade/curling";
import { CURL_PRESENT, curlProject, type CurlAim } from "@/lib/arcade/curling.renderer";
import { drawCurlScreen } from "@/lib/arcade/curlingHall.renderer";
import { PR_LIVE, PR_SERVE, PR_U, prInit, PUCKRUSH_REV_STICK } from "@/lib/arcade/puckrush";
import { prAt, prCamera } from "@/lib/arcade/puckrushView";
import { drawPoolMap } from "@/lib/arcade/poolV9.renderer";
import { loadLook } from "@/lib/three/games/lookKit3d";
import { PUCKHALL_3D } from "@/lib/three/games/puckhall3d.data";
import { createHost } from "@/lib/three/host";
import { CurlAids, curlChampSheet, curlOpenerSheet, curlCounting } from "@/lib/live/games/curlchamp/view";
import { curlCount } from "@/lib/live/games/curlchamp/sheet";
import { createCurlArena } from "./gen/curl3d";
import { puckHallOn } from "./gen/puck3d";
import { Canvas, shotAim, poolAt } from "./fields";
import { blockAt, curlAt, nextShot, puckAt, run } from "./play";

/** A 3D game drawn once, kept as a plain picture. `frames` draws it, as often as its own pictures need to settle. */
function Shot({ w, h, box, make }: { w: number; h: number; box?: boolean; make: (c: HTMLCanvasElement) => Promise<{ draw: (n: number) => void; dispose: () => void } | null> }) {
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
  return <div style={{ position: "relative", width: w, height: h, overflow: "hidden" }}><canvas ref={ref} {...(box ? { "data-box": "0,0", "data-three-fill": "" } : {})} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "block" }} /></div>;
}

/* ------------------------------------------------------------------ Blockzone: Practice's screen, whole */
export const BZ_H = 792;
export const bzBox = () => { const L = blockzoneLayout(390, BZ_H); return { x: L.x, y: 52 + L.y, s: L.s, w: L.s * 10, h: L.s * 20 }; };
export function Bz({ id, t, dead, empty }: { id: string; t: number; dead?: boolean; empty?: boolean }) {
  const s = blockAt(id, t), me = s.seats[0].well, L = blockzoneLayout(390, BZ_H);
  return <div className="f"><Canvas w={390} h={BZ_H} k={`${id}${t}`} draw={(c) => {
    c.fillStyle = "#05060F"; c.fillRect(0, 0, 390, BZ_H); drawBlockzoneNeon(c, { ...me, ended: 0 }, { width: 390, height: BZ_H });
    if (empty) { c.fillStyle = "rgba(4,6,18,.72)"; c.fillRect(0, 0, 390, BZ_H); }
    if (dead) { c.fillStyle = "rgba(4,6,18,0.62)"; c.fillRect(L.x, L.y, L.s * 10, L.s * 20); }
  }} /></div>;
}
/** The top row a stack reaches, 0 to 20. */
export const stackOf = (id: string, t: number, seat: 0 | 1): number => { const b = blockAt(id, t).seats[seat].well.board; for (let r = 0; r < 20; r++) for (let x = 0; x < BF_W; x++) if (b[(r + BF_HIDDEN) * BF_W + x]) return 20 - r; return 0; };
export const coming = (id: string, t: number, seat: 0 | 1): { rows: number; left: number } => { const s = blockAt(id, t), q = s.seats[seat].waiting; return { rows: q.reduce((n, w) => n + w.rows, 0), left: q[0] ? Math.max(0, (q[0].at - s.tick) / 60) : 0 }; };
/** Rows on their way to you: the well's own walls turn from the floor up, as many squares as there are rows, and drain as the three seconds go. */
export const Walls = ({ rows, left, ink = "#FF8657", hit }: { rows: number; left: number; ink?: string; hit?: boolean }) => { const b = bzBox(), h = rows * b.s, on = h * Math.min(1, left / 3), foot = b.y + b.h;
  return <svg style={{ position: "absolute", inset: 0, zIndex: 6, pointerEvents: "none" }} width="390" height="844"><defs><filter id="wg" x="-300%" width="700%" y="-20%" height="140%"><feGaussianBlur stdDeviation="6" /></filter></defs>
    {[b.x - 2, b.x + b.w + 2].map((x) => <g key={x}><line x1={x} x2={x} y1={foot - h} y2={foot} stroke="#8A3A1C" strokeWidth="7" /><line x1={x} x2={x} y1={foot - on} y2={foot} stroke={ink} strokeWidth="16" filter="url(#wg)" opacity=".9" /><line x1={x} x2={x} y1={foot - on} y2={foot} stroke={ink} strokeWidth="7" />{Array.from({ length: rows + 1 }, (_, i) => <line key={i} x1={x - 4} x2={x + 4} y1={foot - i * b.s} y2={foot - i * b.s} stroke={i === rows ? "#FFE3D6" : "#1A0B14"} strokeWidth={i === rows ? 2.5 : 2} />)}</g>)}
    {hit ? <rect x={b.x} y={foot - h} width={b.w} height={h} fill={ink} opacity=".22" /> : null}</svg>; };

/* ------------------------------------------------------------------ Cue Ball: the map Practice keeps in the corner */
export const PoolMap = ({ id, t, aim, hold }: { id: string; t: number; aim?: boolean; hold?: { x: number; y: number } }) => <Canvas w={90} h={160} k={`${id}${t}`} style={{ position: "absolute", left: 10, top: 604, zIndex: 5 }} draw={(c) => { const { s: s0 } = poolAt(id, t), shot = nextShot(id, t), s = hold ? { ...s0, balls: s0.balls.map((b, i) => (i === 0 ? { ...b, x: hold.x * 256, y: hold.y * 256 } : b)) } : s0; drawPoolMap(c, 90, 160, s, aim && shot && !hold ? shotAim(shot, s.level as never, 0.6) : null); }} />;

/* ------------------------------------------------------------------ Puck Rush: Practice's hall, the keeper's place taken by the rival's stick */
export const PUCK_H = 740;
const puckSolo = (id: string, t: number, o: PuckOpts) => { const s = puckAt(id, t), me = run(id).me, turn = me ? -1 : 1, a = s.sticks[me]!, b = s.sticks[1 - me]!, serve = s.phase === 2;
  return { ...prInit(1, "normal", PUCKRUSH_REV_STICK), tick: s.tick + 1000, phase: serve ? PR_SERVE : PR_LIVE, phaseTick: serve ? s.tick + 1000 - 18 : 900, x: s.x * turn, y: s.y * turn, vx: s.vx * turn, vy: s.vy * turn, mx: a.x, my: a.y, kx: 0, hits: 1, goals: 0,
    live: { x: -b.x / PR_U, y: -b.y / PR_U, away: o.away, lit: o.lit, goals: [s.goals[me], s.goals[1 - me]], fresh: o.lit ? s.goals[o.lit === "you" ? me : 1 - me]! - 1 : -1, glow: o.lit ? [{ x: 0, y: o.lit === "you" ? 1.55 : -1.55, r: 1.15, rgb: o.lit === "you" ? [255, 190, 60] : [255, 84, 40], a: 0.85 }] : [] } }; };
export interface PuckOpts { away?: boolean; lit?: "you" | "them" }
export const Puck = ({ id, t, ...o }: { id: string; t: number } & PuckOpts) => <div className="f" style={{ height: 792, background: "#04050F" }}><Shot w={390} h={PUCK_H} make={async (c) => { const parts = await loadLook(PUCKHALL_3D), host = createHost(c, () => {}); if (!host) return null; const s = puckSolo(id, t, o), v = puckHallOn(host, parts, s as never), size = { width: 390, height: PUCK_H };
  return { draw: (n) => { if (n === 5) for (let i = 16; i > 0; i--) v.draw(puckSolo(id, t - i / 60, o) as never, size, 2, 0); v.draw(s as never, size, 2, 0); }, dispose: () => v.dispose() }; }} /></div>;
/** Where a point of the table is on the phone. */
export const puckXY = (x: number, y: number, h = 0) => { const p = prAt(prCamera(390, PUCK_H, "stick"), x, y, h); return { x: p.x, y: p.y + 52 }; };
export const puckOf = (id: string, t: number) => { const s = puckAt(id, t); return { x: s.x / PR_U, y: s.y / PR_U, side: s.side, held: (s.tick - s.since) / 60 }; };

/* ------------------------------------------------------------------ Curl Champ: Practice's rink */
/** What the player at t is lining up: the delivery their log makes next. */
export function curlAimAt(id: string, t: number): CurlAim & { seat: number; at: number } | null {
  const was = curlAt(id, t); for (let i = 1; i < 14 * 60; i++) { const s = curlAt(id, t + i / 60), sh = s.openedAt ? s.play.table.sheet : s.opener.sheets[run(id).me]!; if (sh.held) { const [bx, by, c, sx] = sh.held; return { broomX: bx!, broomY: by!, turn: c! & 1, startX: sx!, swipe: null, seat: was.play.turn, at: t + i / 60 }; } } return null;
}
export function curlSheetAt(id: string, t: number): CurlingState & { rivalTurn?: boolean } {
  const s = curlAt(id, t), me = run(id).me; if (!s.openedAt) return curlOpenerSheet(s.opener, me);
  const sh = curlChampSheet(s.play.table, me, s.play.turn, 3); return { ...sh, rivalTurn: s.play.turn !== me, ...(curlCounting(s.play.table) ? { redPlan: [[0, sh.thrown]] as never, redNext: 1, restTick: sh.tick } : { redPlan: [], redNext: 0 }) };
}
export const Curl = ({ id, t, count, screen = true, hold }: { id: string; t: number; /** Ring the stones that count. */ count?: boolean; screen?: boolean; hold?: boolean }) => {
  const s = curlSheetAt(id, t), aim = s.phase === CURL_AIM && !s.over ? curlAimAt(id, t) : null; if (aim) new CurlAids().update(aim, s, "normal", `${id}${t}`); if (aim && s.rivalTurn) aim.path = null; if (aim) aim.keyWeight = null;
  const table = curlAt(id, t).play.table;
  return <div className="f"><Shot w={390} h={792} box make={async (c) => { const v = await createCurlArena(c, () => {}); if (!v) return null; c.dataset["box"] = "0,0"; return { draw: (n) => { CURL_PRESENT.aim = hold ? null : aim && s.rivalTurn ? { ...aim, broomX: 9000 } : aim; v.draw(s, { width: CURLING_W, height: CURLING_H_V5 }, 2, 5000 + n * 1000); }, dispose: () => { CURL_PRESENT.aim = null; v.dispose(); } }; }} />
    {screen ? <Canvas w={120} h={106} k={`${id}${t}`} style={{ position: "absolute", left: 0, top: 0 }} draw={(g) => { drawCurlScreen(g, s, s.rivalTurn ? null : aim, null, 0); if (count) { const n = curlCount(table.sheet, table.owner).counting; g.strokeStyle = "#fff"; g.lineWidth = 2; for (const i of n) { g.beginPath(); g.arc(17 + 41 + (s.x[i]! / CU) * 0.2, 19 + 41 + (s.y[i]! / CU) * 0.2, 6.2, 0, 7); g.stroke(); } } }} /> : null}</div>;
};
export { curlProject, curlHeldAt };
export type { ReactNode };

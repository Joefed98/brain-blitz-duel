/** The three fields, drawn by the games' own renderers from the replayed matches. What a live match adds is drawn here. */
import { useEffect, useRef, type CSSProperties } from "react";
import { BF_H, BF_HIDDEN, BF_W, bfCells, type BfState } from "@/lib/arcade/blockfall";
import { drawBfMini, drawBfSquare } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout, drawBlockzoneNeon } from "@/lib/arcade/blockzoneNeon.renderer";
import { POOL_CUE, POOL_H, POOL_W, poolPreviewFor, type PoolState } from "@/lib/arcade/pool";
import { drawPoolBallAt, drawPoolCueStick, type PoolAim } from "@/lib/arcade/pool.renderer";
import { POOL_PRESENT, drawPoolV6, poolV6Reset } from "@/lib/arcade/poolV6.renderer";
import { drawPoolGauge } from "@/lib/arcade/poolV9.renderer";
import { courtAt } from "@/lib/arcade/rallyCourt";
import { fillShape, halo, inkAt, pixelStage } from "@/lib/arcade/pixelStage.renderer";
import { NO_LOOK } from "@/lib/arcade/skins/look";
import { type BlockzoneSeat, type WaitingRows } from "@/lib/live/games/blockzone/game";
import { cueBallPoolState } from "@/lib/live/games/cueball/view";
import { RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W } from "@/lib/live/games/rally/game";
import { threeView } from "@/lib/three/games/pool3d";
import { ball, burst, paddle, rallyTableCam, table, trail, type Paint, type View } from "./gen/rallyTable";
import { cueAt, nextShot, rallyAt, run } from "./play";

export const YOU = "#22E4FF", THEM = "#FF8657", GREY = "#66708C";
const INK = { you: { hue: "#2CECF4", low: "#0E6A66", mark: "#1CD0E0" }, them: { hue: "#FF8657", low: "#7A3518", mark: "#E05C24" }, grey: { hue: "#7C86A4", low: "#2A3148", mark: "#55607E" } };
type Ctx = CanvasRenderingContext2D;
/** A canvas drawn once, sharp at the page's own ratio. */
export function Canvas({ w, h, draw, style, className, k = "" }: { w: number; h: number; draw: (c: Ctx) => void; style?: CSSProperties; className?: string; k?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, r = devicePixelRatio || 1; c.width = Math.round(w * r); c.height = Math.round(h * r);
    const g = c.getContext("2d")!; g.setTransform(r, 0, 0, r, 0, 0); draw(g);
  }, [w, h, k]);
  return <canvas ref={ref} className={className} style={{ width: w, height: h, display: "block", ...style }} />;
}
const font = (c: Ctx, size: number, wide = "expanded", weight = 900) => { c.font = `${weight} ${size}px Archivo`; (c as never as { fontStretch: string }).fontStretch = wide; };

/* ------------------------------------------------------------------ Rally */
export interface RallyOpts {
  /** Whose half is lit: both in play, one while waiting. */
  mine?: "lit" | "dark"; theirs?: "lit" | "dark" | "away";
  /** The score painted on the floor, and which side it just changed for. */
  floor?: boolean; hit?: "me" | "them"; words?: { me?: string; them?: string };
  /** Draw the ball. */ noBall?: boolean; still?: boolean; big?: string; bigInk?: string;
}
const BALL: Record<string, Paint> = { you: { core: "#FFFFFF", light: "#B8F8FF", ink: "#30D8FF", deep: "#0F5C98" }, them: { core: "#FFFFFF", light: "#FFDCCB", ink: "#FF8657", deep: "#983A14" } };
export function drawRally(ctx: Ctx, id: string, t: number, w: number, h0: number, o: RallyOpts = {}): void {
  const W = 390, k = w / W, h = h0 / k, cam = rallyTableCam(RALLY_LIVE_W, RALLY_LIVE_H, h), at = (x: number, y: number) => courtAt(cam, x, y), v: View = { cam, h, foot: at(0, cam.yF).y, at };
  const s = rallyAt(id, t), tick = Math.round(t * 60);
  ctx.save(); ctx.scale(k, k);
  pixelStage(ctx, `rally-live-${w}x${h0}`, W, h, 0.3, (pass) => {
    const { c } = pass; table(pass, v);
    const mid = at(0, RALLY_LIVE_H / 2).y, L = (y: number) => at(8, y).x, R = (y: number) => at(RALLY_LIVE_W - 8, y).x;
    const half = (y0: number, y1: number, ink: string) => fillShape(c, [[L(y0), at(0, y0).y], [R(y0), at(0, y0).y], [R(y1), at(0, y1).y], [L(y1), at(0, y1).y]], ink);
    // The line between the two halves, where a serve starts.
    c.fillStyle = "rgba(230,236,255,0.9)"; c.fillRect(L(RALLY_LIVE_H / 2), mid - 1, R(RALLY_LIVE_H / 2) - L(RALLY_LIVE_H / 2), 2); c.fillStyle = "rgba(200,210,255,0.16)"; c.fillRect(L(RALLY_LIVE_H / 2), mid - 5, R(RALLY_LIVE_H / 2) - L(RALLY_LIVE_H / 2), 10);
    const theirInk = o.theirs === "away" ? GREY : THEM;
    // Each end's own line, behind its paddle: what a ball must cross to be a point.
    const glow = (y0: number, y1: number, ink: string, a: number) => { const g = c.createLinearGradient(0, at(0, y0).y, 0, at(0, y1).y); g.addColorStop(0, inkAt(ink, a)); g.addColorStop(1, inkAt(ink, 0)); c.fillStyle = g; const a0 = at(0, y0).y, a1 = at(0, y1).y; c.save(); c.beginPath(); for (const p of [at(8, 52), at(412, 52), at(412, 798), at(8, 798)]) c.lineTo(p.x, p.y); c.closePath(); c.clip(); c.fillRect(0, Math.min(a0, a1), W, Math.abs(a1 - a0)); c.restore(); };
    if (o.theirs !== "dark") glow(52, o.hit === "me" ? 380 : 190, o.hit === "me" ? YOU : theirInk, o.hit === "me" ? 0.62 : 0.3);
    if (o.mine !== "dark") glow(798, o.hit === "them" ? 420 : 640, o.hit === "them" ? THEM : YOU, o.hit === "them" ? 0.58 : 0.26);
    // The rival's end in their colour, over the far plates.
    c.fillStyle = inkAt(theirInk, o.theirs === "dark" ? 0 : 0.34); c.fillRect(at(0, cam.yF).x + 4, 10, at(RALLY_LIVE_W, cam.yF).x - at(0, cam.yF).x - 8, v.foot - 18);
    if (o.floor !== false) {
      const put = (n: string, y: number, size: number, ink: string, a: number) => { c.save(); c.translate(W / 2, at(0, y).y); c.scale(1, 0.62); font(c, size); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = inkAt(ink, a); c.fillText(n, 0, 0); c.restore(); };
      const [a, b] = s.points;
      put(o.words?.them ?? String(b), 228, o.hit === "them" ? 230 : 160, theirInk, o.hit === "them" ? 0.98 : o.theirs === "dark" ? 0 : o.theirs === "away" ? 0.85 : 0.3);
      put(o.words?.me ?? String(a), 575, o.hit === "me" ? 250 : 180, YOU, o.hit === "me" ? 0.98 : o.mine === "dark" ? 0 : 0.28);
    }
    const [y0, y1] = RALLY_LIVE_FACES;
    const path: { x: number; y: number }[] = [];
    for (let i = 26; i >= 0; i--) { const q = rallyAt(id, (tick - i) / 60); if (q.rally !== s.rally || q.serveAt) { path.length = 0; continue; } path.push({ x: q.x / 256, y: q.y / 256 }); }
    const from = s.vy < 0 ? "you" : "them", paint = BALL[from]!;
    if (!o.noBall && path.length > 2) trail(c, v, path, paint);
    if (o.theirs !== "dark") { const i = o.theirs === "away" ? INK.grey : INK.them; c.save(); if (o.theirs === "away") c.globalAlpha = 0.75; paddle(c, v, s.paddle[1], 84, y1 - 11, 0, 0, i.hue, i.low, i.mark, 14); c.restore(); }
    if (o.mine !== "dark") paddle(c, v, s.paddle[0], 84, y0, 0, 0);
    if (!o.noBall) {
      ball(c, v, s.x / 256, s.y / 256, paint, 0, 0, false);
      if (s.serveAt) { const p = at(s.x / 256, s.y / 256), left = Math.max(0, (s.serveAt - s.tick) / 75); c.strokeStyle = "#E8F0FF"; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 14 + 26 * left, 0, Math.PI * 2); c.stroke(); }
    }
    if (o.hit) { const crossed = rallyAt(id, t - 0.08), x = crossed.x / 256; void x; }
    if (o.theirs === "dark") { half(52, RALLY_LIVE_H / 2, "rgba(3,4,16,0.80)"); c.fillStyle = "rgba(3,4,16,0.74)"; c.fillRect(0, 0, W, v.foot); }
    if (o.mine === "dark") half(RALLY_LIVE_H / 2, 800, "rgba(3,4,16,0.80)");
  });
  if (o.hit) {
    // Where the ball went out: a burst on the line it crossed.
    const x = lastCross(id, t), y = o.hit === "me" ? 60 : 770, p = at(x, y); halo(ctx, p.x, p.y, 150, o.hit === "me" ? YOU : THEM, 0.95);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#FFFFFF"; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r0 = 22 + (i % 3) * 7, r1 = 62 + ((i * 37) % 5) * 13; ctx.globalAlpha = 0.85; ctx.lineWidth = i % 2 ? 2 : 4; ctx.strokeStyle = i % 2 ? "#FFFFFF" : o.hit === "me" ? YOU : THEM; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0 * 0.8); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1 * 0.8); ctx.stroke(); } ctx.restore();
  }
  ctx.restore();
}
/** The x the ball last left the court at before t. */
function lastCross(id: string, t: number): number { for (let i = Math.round(t * 60); i > 0; i--) { const a = rallyAt(id, i / 60), b = rallyAt(id, (i - 1) / 60); if (a.rally !== b.rally || a.points[0] + a.points[1] !== b.points[0] + b.points[1]) return Math.max(30, Math.min(390, b.x / 256)); } return 210; }
export const Rally = ({ id, t, w = 390, h = 792, ...o }: { id: string; t: number; w?: number; h?: number } & RallyOpts) => <Canvas w={w} h={h} k={JSON.stringify([id, t, o])} draw={(c) => drawRally(c, id, t, w, h, o)} />;

/** Rally on its side, for the TV and the replay: the same court from straight above, both ends equal. `a` and `b` are the ends' colours. */
export function drawRallyFlat(c: Ctx, id: string, t: number, w: number, h: number, a: string, b: string, o: { away?: boolean; hit?: 0 | 1; score?: boolean } = {}): void {
  const s = rallyAt(id, t), k = w / 804, X = (y: number) => (y + 10) * k, Y = (x: number) => (x / 420) * h, tick = Math.round(t * 60);
  // The bottom player of the phone sits on the left here, so the court is turned: y grows to the left.
  const px = (y: number) => X(784 - y);
  let g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#15164E"); g.addColorStop(0.5, "#1D1660"); g.addColorStop(1, "#15164E"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) { const n = (i * 73 + j * 151 + i * j * 31) % 17; if (n < 5) { c.fillStyle = `rgba(4,4,28,${0.08 + n * 0.035})`; c.fillRect((i * w) / 26, (j * h) / 14, w / 26, h / 14); } }
  c.strokeStyle = "rgba(120,110,240,0.30)"; c.lineWidth = Math.max(1, k * 1.5); c.beginPath(); for (let i = 1; i < 26; i++) { c.moveTo((i * w) / 26, 0); c.lineTo((i * w) / 26, h); } for (let j = 1; j < 14; j++) { c.moveTo(0, (j * h) / 14); c.lineTo(w, (j * h) / 14); } c.stroke();
  const end = (left: boolean, ink: string, al: number, reach: number) => { const q = c.createLinearGradient(left ? 0 : w, 0, left ? w * reach : w * (1 - reach), 0); q.addColorStop(0, inkAt(ink, al)); q.addColorStop(1, inkAt(ink, 0)); c.fillStyle = q; c.fillRect(0, 0, w, h); };
  end(true, a, o.hit === 1 ? 0 : 0.42, 0.28); end(false, o.away ? GREY : b, o.hit === 0 ? 0 : 0.42, 0.28);
  if (o.hit === 0) end(false, a, 0.85, 0.7); if (o.hit === 1) end(true, b, 0.85, 0.7);
  c.fillStyle = "rgba(255,255,255,0.75)"; c.fillRect(w / 2 - 1.5 * k, 0, 3 * k, h); c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 3 * k; c.beginPath(); c.arc(w / 2, h / 2, 54 * k, 0, 7); c.stroke();
  if (o.score !== false) { font(c, 250 * k); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = inkAt(a, o.hit === 0 ? 1 : 0.42); c.fillText(String(s.points[0]), w * 0.29, h * 0.53); c.fillStyle = inkAt(o.away ? GREY : b, o.hit === 1 ? 1 : 0.42); c.fillText(String(s.points[1]), w * 0.71, h * 0.53); }
  for (const y of [0, h]) { c.fillStyle = y ? "#FF3CC8" : "#2CFAFF"; c.fillRect(0, y ? h - 8 * k : 0, w, 8 * k); }
  const pad = (left: boolean, x: number, ink: string) => { const cx = left ? px(RALLY_LIVE_FACES[0]) - 16 * k : px(RALLY_LIVE_FACES[1]); c.save(); c.shadowColor = ink; c.shadowBlur = 34 * k; c.fillStyle = ink; c.beginPath(); c.roundRect(cx, Y(x - 42), 16 * k, Y(84), 8 * k); c.fill(); c.fill(); c.restore(); c.fillStyle = "rgba(255,255,255,0.75)"; c.beginPath(); c.roundRect(cx + 3 * k, Y(x - 38), 5 * k, Y(76), 3 * k); c.fill(); };
  pad(true, s.paddle[0], a); pad(false, s.paddle[1], o.away ? "#7C86A4" : b);
  const path: { x: number; y: number }[] = []; for (let i = 26; i >= 0; i--) { const q = rallyAt(id, (tick - i) / 60); if (q.rally !== s.rally || q.serveAt) { path.length = 0; continue; } path.push({ x: px(q.y / 256), y: Y(q.x / 256) }); }
  const ink = s.vy < 0 ? a : b;
  for (let i = 1; i < path.length; i++) { c.strokeStyle = inkAt(ink, (i / path.length) * 0.75); c.lineWidth = 20 * k * (i / path.length); c.lineCap = "round"; c.beginPath(); c.moveTo(path[i - 1]!.x, path[i - 1]!.y); c.lineTo(path[i]!.x, path[i]!.y); c.stroke(); }
  const bx = px(s.y / 256), by = Y(s.x / 256); if (o.hit === undefined) { c.save(); c.shadowColor = ink; c.shadowBlur = 40 * k; c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(bx, by, 11 * k, 0, 7); c.fill(); c.fill(); c.restore(); }
  c.restore();
}
export const RallyFlat = ({ id, t, w, h, a, b, ...o }: { id: string; t: number; w: number; h: number; a: string; b: string; away?: boolean; hit?: 0 | 1; score?: boolean }) => <Canvas w={w} h={h} k={JSON.stringify([id, t, a, b, o])} draw={(c) => drawRallyFlat(c, id, t, w, h, a, b, o)} />;

/* ------------------------------------------------------------------ Blockzone */
/** The player's own well by Blockzone's own drawing, its strip of pieces cut off: `cell` px a square. */
export const Well = ({ well, cell, dead, k = "" }: { well: BfState; cell: number; dead?: boolean; k?: string }) => {
  const W = cell * BF_W + 40, H = cell * BF_H + 90, L = blockzoneLayout(W, H), w = L.s * BF_W, h = L.s * BF_H;
  return <Canvas w={w + 12} h={h + 10} k={`${k}${well.tick}`} draw={(c) => { c.translate(6 - L.x, 4 - L.y); drawBlockzoneNeon(c, { ...well, ended: 0 }, { width: W, height: H }); if (dead) { c.fillStyle = "rgba(4,6,18,0.62)"; c.fillRect(L.x, L.y, w, h); } }} style={{ margin: "-4px -6px -6px" }} />;
};
export const wellSize = (cell: number) => { const L = blockzoneLayout(cell * BF_W + 40, cell * BF_H + 90); return { w: L.s * BF_W, h: L.s * BF_H, s: L.s }; };
/** A well in small: settled squares and the falling piece, no effects. */
export const Mini = ({ well, cell, ink = THEM, dead }: { well: BfState; cell: number; ink?: string; dead?: boolean }) => (
  <Canvas w={BF_W * cell + 4} h={BF_H * cell + 4} k={`${well.tick}${ink}${dead}`} draw={(c) => {
    c.translate(2, 2); const g = c.createLinearGradient(0, 0, 0, BF_H * cell); g.addColorStop(0, "#050B1E"); g.addColorStop(1, "#160A3C"); c.fillStyle = g; c.fillRect(0, 0, BF_W * cell, BF_H * cell);
    for (let r = 0; r < BF_H; r++) for (let x = 0; x < BF_W; x++) { const v = well.board[(r + BF_HIDDEN) * BF_W + x]!; if (v) drawBfSquare(c, v - 1, x * cell, r * cell, cell, 1); }
    if (!well.chain) for (const [cx, cy] of bfCells(well.piece.shape, well.piece.turn)) { const r = well.piece.y + cy - BF_HIDDEN; if (r >= 0) drawBfSquare(c, well.piece.shape, (well.piece.x + cx) * cell, r * cell, cell); }
    if (dead) { c.globalCompositeOperation = "saturation"; c.fillStyle = "#000"; c.fillRect(0, 0, BF_W * cell, BF_H * cell); c.globalCompositeOperation = "source-over"; c.fillStyle = "rgba(6,8,24,0.45)"; c.fillRect(0, 0, BF_W * cell, BF_H * cell); }
    c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(-1, -1, BF_W * cell + 2, BF_H * cell + 2);
  }} />
);
/** Only the shape of a stack: ten columns, as high as they stand. */
export const Skyline = ({ well, w, h, ink = THEM }: { well: BfState; w: number; h: number; ink?: string }) => (
  <Canvas w={w} h={h} k={`${well.tick}`} draw={(c) => { const cw = w / BF_W, ch = h / BF_H; c.fillStyle = "#0A0F2A"; c.fillRect(0, 0, w, h); for (let r = 0; r < BF_H; r++) for (let x = 0; x < BF_W; x++) if (well.board[(r + BF_HIDDEN) * BF_W + x]) { c.fillStyle = inkAt(ink, 0.85); c.fillRect(x * cw + 0.5, r * ch, cw - 1, ch - 0.4); } }} />
);
export const Piece = ({ shape, size, w, h, dim }: { shape: number; size: number; w: number; h: number; dim?: boolean }) => <Canvas w={w} h={h} k={`${shape}`} draw={(c) => { if (shape >= 0) drawBfMini(c, shape, w / 2, h / 2, size, dim ? 0.45 : 1); }} />;
/** Rows on their way, a square a row, the next to land at the foot and filling as its three seconds run out. */
export const Rail = ({ waiting, tick, cell, w, warn = 180, ink = THEM }: { waiting: readonly WaitingRows[]; tick: number; cell: number; w: number; warn?: number; ink?: string }) => (
  <Canvas w={w} h={cell * BF_H} k={`${tick}${waiting.length}`} draw={(c) => {
    c.fillStyle = "#0A0F2A"; c.beginPath(); c.roundRect(0, 0, w, cell * BF_H, 4); c.fill(); let y = cell * BF_H;
    for (const q of waiting) { const left = Math.max(0, q.at - tick), share = 1 - Math.min(1, left / warn); for (let i = 0; i < q.rows; i++) { y -= cell; c.fillStyle = "#3B3550"; c.fillRect(1.5, y + 1.5, w - 3, cell - 3); } const h = q.rows * cell; c.save(); c.beginPath(); for (let i = 0; i < q.rows; i++) c.rect(1.5, y + i * cell + 1.5, w - 3, cell - 3); c.clip(); c.fillStyle = ink; c.fillRect(0, y + h * (1 - share), w, h * share); if (left < 60) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(0, y, w, h); } c.restore(); }
  }} />
);
export type { BlockzoneSeat };

/* ------------------------------------------------------------------ Cue Ball */
export const shotAim = (s: { a: number; b: number; c: number }, level: never, pull = 1): PoolAim => { const l = Math.hypot(s.a, s.b) || 1; return { dx: s.a / l, dy: s.b / l, preview: poolPreviewFor(9, level), power: (s.c / 1000) * pull, back: 0, spinX: 0, spinY: 0 } as PoolAim; };
export function poolAt(id: string, t: number, view = run(id).me): { s: PoolState; turn: number; table: ReturnType<typeof cueAt>["play"]["table"]; play: ReturnType<typeof cueAt>["play"] } {
  const q = cueAt(id, t); return { s: cueBallPoolState(q.play.table, view, q.play.turns), turn: q.play.turn, table: q.play.table, play: q.play };
}
/** The signed 3D table: behind the white (`above` false) or from above. */
export function Pool3D({ id, t, w = 390, h = 728, above, aiming = true, pull = 0.55, dim, hold }: { id: string; t: number; w?: number; h?: number; above?: boolean; aiming?: boolean; pull?: number; dim?: boolean; /** The white carried in hand: where, world px. */ hold?: { x: number; y: number } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let off = false, view: Awaited<ReturnType<typeof threeView.create>> = null; const c = ref.current!, { s: s0 } = poolAt(id, t), shot = nextShot(id, t), wh = (w / POOL_W) * POOL_H;
    const s = hold ? { ...s0, balls: s0.balls.map((b) => (b.id === POOL_CUE ? { ...b, x: hold.x * 256, y: hold.y * 256 } : b)) } : s0;
    c.setAttribute("data-wait", "1");
    void (async () => {
      view = await threeView.create(c, s, () => {}); if (!view || off) { c.removeAttribute("data-wait"); return; }
      poolV6Reset(); const aim = aiming && shot && s.phase === 0 + s.phase && !hold ? { ...shotAim(shot, s.level as never, pull), back: 16 + 90 * pull * (shot.c / 1000) } : null;
      POOL_PRESENT.aim = aim; POOL_PRESENT.aimFor = () => aim; POOL_PRESENT.facing = () => (shot ? Math.atan2(shot.b, shot.a) : -Math.PI / 2);
      const cam = POOL_PRESENT.cam; let n = 0; view.draw(s, { width: w, height: wh }, devicePixelRatio, 5000); cam.behindOk = true; if (above && !cam.above()) cam.toggle(-1e8);
      await new Promise((r) => setTimeout(r, 900));
      const go = () => { if (off) return; for (let i = 0; i < 3; i++) view!.draw(s, { width: w, height: wh }, devicePixelRatio, 5000 + n * 700); if (n++ < 4) setTimeout(go, 60); else { const keep = document.createElement("canvas"); keep.width = c.width; keep.height = c.height; view!.draw(s, { width: w, height: wh }, devicePixelRatio, 9000); keep.getContext("2d")!.drawImage(c, 0, 0); keep.style.cssText = c.style.cssText; keep.className = "p3-keep"; c.after(keep); c.removeAttribute("data-wait"); } }; go();
    })();
    return () => { off = true; try { view?.dispose(); } catch { /* gone */ } };
  }, []);
  return <div className="p3" data-arena-slot="" style={{ width: w, height: h, position: "relative", overflow: "hidden", filter: dim ? "brightness(.35)" : undefined }}><div style={{ position: "absolute", left: 0, top: (h - (w / POOL_W) * POOL_H) / 2, width: w, height: (w / POOL_W) * POOL_H }}><canvas ref={ref} style={{ position: "absolute", display: "block" }} /></div></div>;
}
/** The plan of the table on its side, for the TV. */
export const PoolFlat = ({ id, t, w, h, aim = true, pull = 0.5 }: { id: string; t: number; w: number; h: number; aim?: boolean; pull?: number }) => (
  <Canvas w={w} h={h} k={`${id}${t}${aim}`} draw={(c) => { const { s } = poolAt(id, t, 0), shot = nextShot(id, t), a = aim && shot ? { ...shotAim(shot, s.level as never, pull), back: 40 * pull } : null, k = Math.min(w / 700, h / 390); c.translate(w / 2, h / 2); c.rotate(Math.PI / 2); c.scale(k, k); c.translate(-195, -378); drawPoolV6(c, s, a, 5000, NO_LOOK, true); }} />
);
export const Gauge = ({ w, h, power }: { w: number; h: number; power: number }) => <Canvas w={w} h={h} k={`${power}`} draw={(c) => drawPoolGauge(c, w, h, power)} />;
export const Ball = ({ id, s, down }: { id: number; s: number; down?: boolean }) => <Canvas w={s} h={s} k={`${id}${down}`} draw={(c) => { if (down) { c.strokeStyle = "rgba(226,170,100,.5)"; c.fillStyle = "#1D1310"; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 1.5, 0, 7); c.fill(); c.stroke(); } else drawPoolBallAt(c, id, s / 2, s / 2, s / 2 - 1); }} />;
export { drawPoolCueStick };
void burst;

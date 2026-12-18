/**
 * Wavefront, signature: FORMATION LEADERS (mockups only). Every frame starts from a real wavRev 18 state drawn by the
 * live renderer (drawFleet). The new pieces are drawn over it in the game's own pixel style: the command ship is the
 * game's own fighter sprite (cut out of a real render), larger and lit magenta with a crown antenna; link beams to its
 * escorts; on its fall the beams snap, the escorts flash pale with a stun ring, then a red chevron and a dive.
 */
import { phone, pill, ease, clone, rr, say, JZ, type FrameId, type Phone } from "../kit";
import { wavefrontArtGameFor } from "@/lib/arcade/wavefront.renderer";
import { fleetCamera } from "@/lib/arcade/wavefrontRetro.renderer";
import { wavefrontGameFor, wavShapeBox, wavShipY, WAV_ARMOUR_CODE, type WavState, type WavDiver } from "@/lib/arcade/wavefront";
import { setArcadeFxClock } from "@/lib/arcade/arcadeFx.renderer";
import { label, sparks, glow, noGlow } from "@/lib/arcade/retroOrbit.renderer";

type Run = { rev: number; puzzle: any; states: Record<string, WavState>; lastTick: number; score: number; runTicks: number };
type Data = { near: Run; weak: Run; easy: Run; hard: Run; expert: Run };

const MAG = "#FF4FD8"; // the command ships' neon (Wavefront's own wave-2 neon)
const MAG_SOFT = "rgba(255,79,216,0.85)";
const RED = "#FF4F6E"; // the enemy bolts' red: danger
const PALE = "#DDF6FF";
const FP = 256;

/* ------------------------------------------------------------------ geometry */

function state(run: Run, tick: number): WavState {
  const t = Math.max(0, Math.min(run.lastTick, tick));
  let k = t;
  while (k >= 0 && !run.states[k]) k--;
  return clone(run.states[k]!);
}

/** A cell's centre in world px (before the camera), as drawFleet places it. */
function centre(s: WavState, i: number): { x: number; y: number } {
  const b = wavShapeBox(s, i);
  return { x: b.x + 14, y: b.y + 14 };
}

interface Squad {
  leader: number;
  escorts: number[];
}

/** The two squadrons of a formation: each half's command ship (its back-row ship nearest the half's middle) and the six
 *  ships nearest it in its half. */
function squads(s: WavState, ref?: WavState): Squad[] {
  const r = ref ?? s;
  const out: Squad[] = [];
  for (const half of [0, 1]) {
    const ships = r.shapes
      .map((c, i) => ({ c, i, ...centre(r, i) }))
      .filter((o) => o.c && o.c !== WAV_ARMOUR_CODE && (half === 0 ? o.x - r.fx < 186 : o.x - r.fx >= 186));
    if (!ships.length) continue;
    const midX = r.fx + (half === 0 ? 76 : 248);
    ships.sort((a, b) => a.y - b.y || Math.abs(a.x - midX) - Math.abs(b.x - midX));
    const lead = ships[0]!;
    const escorts = ships
      .slice(1)
      .sort((a, b) => Math.hypot(a.x - lead.x, a.y - lead.y) - Math.hypot(b.x - lead.x, b.y - lead.y))
      .slice(0, 6)
      .map((o) => o.i);
    out.push({ leader: lead.i, escorts });
  }
  return out;
}

/* ------------------------------------------------------------------ drawing */

let rev = 18;

/** Draws the real state; the cells in `hide` (the command ships, drawn by the overlay) are left out of the render. */
function drawWorld(p: Phone, s0: WavState, finishAgeMs = 0, hide: number[] = []): (y: number) => number {
  const draw = wavefrontArtGameFor(rev).draw;
  const s = hide.length ? clone(s0) : s0;
  for (const i of hide) s.shapes[i] = 0;
  if (s.ended && finishAgeMs) {
    setArcadeFxClock(() => 0);
    draw(p.ctx, s, p.size);
    setArcadeFxClock(() => finishAgeMs);
    p.ctx.clearRect(0, 0, p.size.width, p.size.height);
  }
  draw(p.ctx, s, p.size);
  setArcadeFxClock(() => performance.now());
  return fleetCamera(s, p.size.height) as (y: number) => number;
}

/** The game's own ship sprite for a cell code, cut out of a real render (a render with it minus one without it). */
const spriteCache = new Map<string, { c: HTMLCanvasElement; w: number; h: number }>();
function shipSprite(code: number, ref: WavState) {
  const key = String(code);
  const hit = spriteCache.get(key);
  if (hit) return hit;
  // The sprite is cut at the phone's own world size, so it matches the ships the renderer draws on this phone.
  const q = new URLSearchParams(location.search);
  const W = Number(q.get("w")) || 390,
    H = (Number(q.get("h")) || 844) - 52,
    D = 2;
  const base = clone(ref);
  base.shapes = base.shapes.map(() => 0);
  base.shapes[14] = code;
  Object.assign(base, { bolts: [], reds: [], divers: [], bursts: [], pickups: [], saucerDir: 0, saucerX: 0, boss: null, ended: 0, oc: undefined, carry: undefined, chargeAt: 0 });
  const render = (st: WavState) => {
    const c = document.createElement("canvas");
    c.width = W * D;
    c.height = H * D;
    const x = c.getContext("2d")!;
    x.scale(D, D);
    wavefrontArtGameFor(rev).draw(x, st, { width: W, height: H });
    return c;
  };
  const a = render(base);
  const empty = clone(base);
  empty.shapes[14] = 0;
  const b = render(empty);
  const cam = fleetCamera(base, H);
  const at = centre(base, 14);
  const cx = at.x,
    cy = cam(at.y);
  const R = 34;
  const out = document.createElement("canvas");
  out.width = R * 2 * D;
  out.height = R * 2 * D;
  const ia = a.getContext("2d")!.getImageData((cx - R) * D, (cy - R) * D, R * 2 * D, R * 2 * D);
  const ib = b.getContext("2d")!.getImageData((cx - R) * D, (cy - R) * D, R * 2 * D, R * 2 * D);
  for (let i = 0; i < ia.data.length; i += 4) {
    const d = Math.abs(ia.data[i]! - ib.data[i]!) + Math.abs(ia.data[i + 1]! - ib.data[i + 1]!) + Math.abs(ia.data[i + 2]! - ib.data[i + 2]!);
    ia.data[i + 3] = d < 24 ? 0 : Math.min(255, d * 2);
  }
  out.getContext("2d")!.putImageData(ia, 0, 0);
  const res = { c: out, w: R * 2, h: R * 2 };
  spriteCache.set(key, res);
  return res;
}

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) => {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** The command ship: the fighter sprite 1.3×, lit magenta, with a crown antenna (pixel spikes). */
function drawLeader(ctx: CanvasRenderingContext2D, s: WavState, x: number, y: number, t: number, charge = 0) {
  const spr = shipSprite(1, s);
  const f = 1.32;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.filter = "hue-rotate(290deg) saturate(1.5) brightness(1.08)";
  ctx.shadowColor = MAG;
  ctx.shadowBlur = 14;
  ctx.drawImage(spr.c, x - (spr.w * f) / 2, y - (spr.h * f) / 2, spr.w * f, spr.h * f);
  ctx.restore();
  // the crown antenna: three spikes, the middle one tallest, a white tip that blinks
  const blink = Math.sin(t * 6) > -0.3;
  ctx.save();
  glow(ctx, MAG, 8);
  for (const [dx, h] of [[-9, 7], [-2, 11], [5, 7]] as const) px(ctx, x + dx, y - 33 - h + 7, 4, h, MAG);
  px(ctx, x - 12, y - 27, 24, 3, MAG);
  noGlow(ctx);
  if (blink) px(ctx, x - 1, y - 38, 2, 2, "#FFFFFF");
  ctx.restore();
  if (charge > 0) {
    // Expert: the promotion charge, a ring filling clockwise
    ctx.save();
    ctx.strokeStyle = "rgba(255,79,216,0.25)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = charge > 0.75 ? RED : MAG;
    glow(ctx, ctx.strokeStyle as string, 10);
    ctx.beginPath();
    ctx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
    ctx.stroke();
    ctx.restore();
  }
}

/** A link beam: magenta pixel dashes from the command ship's edge to the escort's, pulsing outwards. */
function beam(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, t: number, alpha = 1) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    L = Math.hypot(dx, dy);
  if (L < 46) return;
  const ux = dx / L,
    uy = dy / L;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let d = 26; d < L - 20; d += 7) {
    const pulse = ((d - t * 60) % 42 + 42) % 42 < 7;
    px(ctx, a.x + ux * d - 1, a.y + uy * d - 1, 3, 3, pulse ? "#FFC6F3" : MAG_SOFT);
  }
  ctx.restore();
}

/** A snapped beam: the pieces fly apart and fade (k 0 → 1). */
function snapped(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, k: number) {
  if (k >= 1) return;
  const dx = b.x - a.x,
    dy = b.y - a.y,
    L = Math.hypot(dx, dy);
  const ux = dx / L,
    uy = dy / L;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  for (let d = 26; d < L - 20; d += 7) {
    const side = ((d * 37) % 11) - 5;
    const drift = k * (8 + (d % 13));
    px(ctx, a.x + ux * (d + drift) - uy * side * k * 2 - 1, a.y + uy * (d + drift) + ux * side * k * 2 - 1, 3, 3, d % 14 < 7 ? "#FFC6F3" : MAG);
  }
  ctx.restore();
}

/** An escort's shield while its command ship lives: a magenta hex ring round the hull (2 hits; `crack` after the first). */
function escortShield(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, crack = false) {
  ctx.save();
  glow(ctx, MAG, 6);
  const n = 12;
  for (let i = 0; i < n; i++) {
    if (crack && (i === 2 || i === 3 || i === 7)) continue;
    const a = (i / n) * Math.PI * 2 + t * 0.6;
    const on = (i + Math.floor(t * 8)) % 4 !== 0;
    px(ctx, x + Math.cos(a) * 25 - 2, y + Math.sin(a) * 23 - 2, 4, 4, on ? MAG_SOFT : "#FFC6F3");
  }
  ctx.restore();
}

/** A shield shattering when its command ship falls (k 0 → 1): the ring's pixels fly out and fade. */
function shatter(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  if (k < 0 || k >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  glow(ctx, MAG, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 25 + k * (18 + (i % 4) * 6);
    px(ctx, x + Math.cos(a) * r - 2, y + Math.sin(a) * r * 0.92 + k * k * 18 - 2, 4, 4, i % 2 ? MAG : "#FFC6F3");
  }
  ctx.restore();
}

/** The trimmed set: no spread, shield or pierce pick-ups (nothing carried, nothing falling), no saucers. The heavy shot stays. */
function trim(s: WavState): WavState {
  s.carry = undefined;
  s.pickups = [];
  s.drop = null;
  s.saucerDir = 0;
  s.saucerX = 0;
  s.shield = 0;
  s.pierce = 0;
  s.spread = 0;
  s.bolts = s.bolts.filter((b) => !b.sd);
  return s;
}

/** The heavy shot charging (the live charge bar under the ship, gold when full). */
function charging(s: WavState, ticks: number): void {
  s.chargeAt = Math.max(1, s.tick - ticks);
}

/** The dive warning: a red pixel chevron over the escort, blinking. */
function chevron(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  if (Math.sin(t * 14) < -0.2) return;
  ctx.save();
  glow(ctx, RED, 8);
  for (let i = 0; i < 4; i++) {
    px(ctx, x - 9 + i * 2, y - 36 + i * 2, 3, 3, RED);
    px(ctx, x + 6 - i * 2, y - 36 + i * 2, 3, 3, RED);
  }
  ctx.restore();
}

/** Hard: the guard's shield, a magenta pixel bar under the command ship, and a shield badge on the guard. */
function guardShield(ctx: CanvasRenderingContext2D, lead: { x: number; y: number }, guard: { x: number; y: number }, t: number) {
  ctx.save();
  glow(ctx, MAG, 10);
  const y = lead.y + 27;
  for (let i = -4; i <= 4; i++) {
    const on = (Math.floor(t * 10) + i) % 3 !== 0;
    px(ctx, lead.x + i * 6 - 2, y + Math.abs(i) * 0.8, 5, 4, on ? "#FFC6F3" : MAG);
  }
  noGlow(ctx);
  // the projector link, guard → shield
  for (let d = 0; d < guard.y - y - 26; d += 6) px(ctx, guard.x - 1, guard.y - 24 - d, 2, 3, MAG_SOFT);
  // badge on the guard: a small shield
  px(ctx, guard.x + 12, guard.y - 22, 9, 7, MAG);
  px(ctx, guard.x + 13, guard.y - 15, 7, 3, MAG);
  px(ctx, guard.x + 15, guard.y - 12, 3, 2, MAG);
  ctx.restore();
}

function levelPill(p: Phone, text: string) {
  pill(p.ctx, 10, 42, text, { align: "left", size: 12, bg: "rgba(8,12,32,0.92)", border: "#6674a5", fg: "#F4F1EA" });
}

function scoreOf(run: Run, s: WavState): number {
  try {
    return wavefrontGameFor(run.rev, run.puzzle.level ?? null).score(s);
  } catch {
    return 0;
  }
}

/** The squadron overlay for a state: leaders, beams (live), with per-cell overrides. */
function drawSquads(
  ctx: CanvasRenderingContext2D,
  s: WavState,
  cam: (y: number) => number,
  t: number,
  o: { skip?: Set<number>; charge?: Map<number, number>; beams?: boolean; sq?: Squad[]; shields?: boolean; cracked?: Set<number> } = {},
) {
  const sq = o.sq ?? squads(s);
  const at = (i: number) => {
    const c = centre(s, i);
    return { x: c.x, y: cam(c.y) };
  };
  for (const q of sq) {
    if (o.skip?.has(q.leader)) continue;
    if (o.beams !== false) for (const e of q.escorts) beam(ctx, at(q.leader), at(e), t);
  }
  if (o.shields !== false)
    for (const q of sq) if (!o.skip?.has(q.leader)) for (const e of q.escorts) if (s.shapes[e]) escortShield(ctx, at(e).x, at(e).y, t, o.cracked?.has(e));
  for (const q of sq) if (!o.skip?.has(q.leader)) drawLeader(ctx, s, at(q.leader).x, at(q.leader).y, t, o.charge?.get(q.leader) ?? 0);
  return sq;
}

/* ------------------------------------------------------------------ frames */

/**
 * The NEW split (wavRev 19), from the counts each frame shows: hulls 85 (ships destroyed of the deal's hulls),
 * leaders before escorts 45 (of 10), boss parts 40 (gunship and mothership destroyed, cannons up to 4, open cores up
 * to 2: of 8), lives 30 (lives kept of the level's lives). Each part on the standard's straight line (floor).
 */
type Counts = { hulls: number; of: number; leaders: number; parts: number; lives: number; livesMax: number };
const line = (max: number, got: number, of: number) => Math.floor((max * Math.max(0, Math.min(of, got))) / of);
function newScore(c: Counts): number {
  return line(85, c.hulls, c.of) + line(45, c.leaders, 10) + line(40, c.parts, 8) + line(30, c.lives, c.livesMax);
}
/** Boss parts the sim has counted so far. */
function partsOf(s: WavState): number {
  const x = s as any;
  return (x.midKilled ? 1 : 0) + (x.bossKilled ? 1 : 0) + Math.min(4, x.cannonsDown ?? 0) + Math.min(2, x.coresHit ?? 0);
}
/** Normal's deal (seed 7) flies 152 hulls over its five waves (36 + 32 + 30 + 28 + 26); Easy's flies 147. */
const HULLS = { normal: 152, easy: 147 };
function counts(s: WavState, leaders: number, livesMax: number, of = HULLS.normal, extraHulls = 0): Counts {
  return { hulls: (s as any).shapesDown + extraHulls, of, leaders, parts: partsOf(s), lives: Math.max(0, s.lives), livesMax };
}
function nhud(run: Run, s: WavState, c: Counts) {
  return { game: "wavefront" as const, score: newScore(c), time: 1 - s.tick / run.runTicks };
}
function hud(run: Run, s: WavState, extra = 0) {
  return { game: "wavefront" as const, score: Math.min(200, Math.max(0, scoreOf(run, s) + extra)), time: 1 - s.tick / run.runTicks };
}

const PIX = '"Press Start 2P"';
/** The trimmed HUD: the shield pick-up is gone, so its chip shows the wave's command ships down in its place. */
function leadersChip(p: Phone, down: number) {
  // chip()'s own look (retroOrbit.renderer), 150 px wide like its GUNSHIP chip, over the old SHIELD chip
  const c = p.ctx;
  c.save();
  c.fillStyle = "#070516";
  c.fillRect(193, 8, 120, 28);
  c.beginPath();
  c.roundRect(185, 10, 150, 24, 6);
  c.fillStyle = "#080c20ed";
  c.fill();
  c.strokeStyle = "#6674a5";
  c.lineWidth = 1;
  c.stroke();
  c.restore();
  label(c, "LEADERS", 191, 23, "#d9dff2", "left", 11);
  label(c, `${down}/2`, 329, 23, "#FFC6F3", "right", 11);
}
function callout(p: Phone, y: number, text: string, o: { border?: string; fg?: string; size?: number; bg?: string } = {}) {
  pill(p.ctx, (p.size?.width ?? p.ctx.canvas.clientWidth) / 2, y, text, { size: o.size ?? 12, bg: o.bg ?? "rgba(8,12,32,0.92)", border: o.border ?? MAG, fg: o.fg ?? "#FFE3F8", font: PIX, weight: 400 });
}

export async function draw(frame: FrameId, k: { t: number; data: Data }) {
  const d = k.data;
  rev = d.near.rev;
  const T = (s: WavState) => s.tick / 60;

  if (frame === "today-play") {
    const s = state(d.near, 1620);
    const p = phone(hud(d.near, s));
    drawWorld(p, s);
    return { tick: s.tick };
  }
  if (frame === "new-play") {
    const s = trim(state(d.near, 1620));
    charging(s, 38);
    const sq = squads(s);
    const p = phone(nhud(d.near, s, counts(s, 4, 3)));
    const cam = drawWorld(p, s, 0, sq.map((q) => q.leader));
    drawSquads(p.ctx, s, cam, T(s), { sq });
    leadersChip(p, 0);
    return { tick: s.tick };
  }
  if (frame === "today-moment") {
    const s = state(d.near, 136);
    const p = phone(hud(d.near, s));
    drawWorld(p, s);
    return { tick: s.tick };
  }
  if (frame === "today-win" || frame === "new-win") {
    const s = state(d.near, d.near.lastTick);
    if (frame === "new-win") trim(s);
    // new-win is the perfect run the callouts state: every hull, 10 of 10 leaders first, 8 of 8 boss parts, 3 of 3 lives
    const p = phone(frame === "new-win" ? nhud(d.near, s, { hulls: HULLS.normal, of: HULLS.normal, leaders: 10, parts: 8, lives: 3, livesMax: 3 }) : hud(d.near, s));
    drawWorld(p, s, 650);
    if (frame === "new-win") {
      leadersChip(p, 2);
      callout(p, 46, "LEADERS FIRST 10 / 10", { size: 13 });
      callout(p, 78, "LIVES KEPT 3 / 3", { border: "#6674a5", fg: "#D9DFF2" });
    }
    return { tick: s.tick, score: d.near.score };
  }
  if (frame === "today-loss" || frame === "new-loss") {
    const s = state(d.weak, d.weak.lastTick);
    if (frame === "today-loss") {
      const p = phone(hud(d.weak, s));
      drawWorld(p, s, 650);
      return { tick: s.tick };
    }
    trim(s);
    const sq = squads(s);
    const p = phone(nhud(d.weak, s, counts(s, 2, 3)));
    const cam = drawWorld(p, s, 650, sq.map((q) => q.leader));
    const cracked = new Set(sq.flatMap((q) => q.escorts.slice(0, 2)));
    drawSquads(p.ctx, s, cam, T(s), { sq, cracked });
    leadersChip(p, 0);
    callout(p, p.size.height - 232, "LAST LIFE LOST", { border: RED, bg: "rgba(60,6,20,0.94)", fg: "#FFE3E8" });
    callout(p, p.size.height - 200, "BOTH LEADERS LEFT ALIVE", { size: 11, border: "#6674a5", fg: "#D9DFF2" });
    callout(p, p.size.height - 170, "THEIR ESCORTS KEPT SHIELDS", { size: 11, border: "#6674a5", fg: "#D9DFF2" });
    return { tick: s.tick, score: d.weak.score };
  }
  if (frame === "new-signature") return signature(d, 2.75, "frame");
  if (frame === "clip") return signature(d, k.t, "clip");

  if (frame === "lv-easy") {
    // Easy: no shields at all; a command ship sends its escorts diving, and they stop once it falls.
    const s = trim(state(d.easy, 2700));
    const sq = squads(s);
    const t = T(s);
    const L = sq[0]!;
    const Rq = sq[1];
    const lc = centre(s, L.leader);
    s.shapes[L.leader] = 0;
    // one of the right squadron's escorts diving under its leader's command
    let dive: { x: number; y: number } | null = null;
    if (Rq) {
      const e = Rq.escorts[Rq.escorts.length - 1]!;
      const c = centre(s, e);
      dive = { x: c.x - 70, y: c.y + 230 };
      s.divers = [{ cell: e, t: 40, x: dive.x * FP, y: dive.y * FP, x0: c.x * FP, y0: c.y * FP, tx: dive.x * FP, sway: 0 }];
    }
    const p = phone(nhud(d.easy, s, counts(s, 7, 4, HULLS.easy)));
    const cam = drawWorld(p, s, 0, Rq ? [Rq.leader] : []);
    drawSquads(p.ctx, s, cam, t, { skip: new Set([L.leader]), sq, shields: false });
    sparks(p.ctx, lc.x, cam(lc.y), 0.35, "#ffd45a", 30);
    label(p.ctx, "NO DIVES", Math.max(60, lc.x + 30), Math.max(70, cam(lc.y) - 40), PALE, "center", 12); // kept under the level pill
    if (dive) chevron(p.ctx, dive.x, cam(dive.y) + 8, 0.05);
    leadersChip(p, 1);
    levelPill(p, "EASY · LEADER DOWN: ITS ESCORTS STOP DIVING");
    return { tick: s.tick };
  }
  if (frame === "lv-normal") {
    const s = trim(state(d.near, 3450));
    const sq = squads(s);
    const t = T(s);
    const L = sq[0]!;
    const lc = centre(s, L.leader);
    s.shapes[L.leader] = 0;
    const p = phone(nhud(d.near, s, counts(s, 9, 3)));
    const cam = drawWorld(p, s, 0, sq.slice(1).map((q) => q.leader));
    drawSquads(p.ctx, s, cam, t, { skip: new Set([L.leader]), sq });
    for (const e of L.escorts) if (s.shapes[e]) shatter(p.ctx, centre(s, e).x, cam(centre(s, e).y), 0.35);
    sparks(p.ctx, lc.x, cam(lc.y), 0.3, "#ffd45a", 34);
    label(p.ctx, "SHIELDS DOWN", Math.max(84, lc.x + 40), cam(lc.y) - 44, PALE, "center", 12);
    leadersChip(p, 1);
    levelPill(p, "NORMAL · ESCORTS SHIELDED TILL THEIR LEADER FALLS");
    return { tick: s.tick };
  }
  if (frame === "lv-hard") {
    // Hard: shields, and a live leader sends its shielded escorts diving.
    const s = trim(state(d.hard, 1650));
    const sq = squads(s);
    const t = T(s);
    const Rq = sq[1];
    let dive: { x: number; y: number; e: number } | null = null;
    if (Rq) {
      const e = Rq.escorts[Rq.escorts.length - 1]!;
      const c = centre(s, e);
      dive = { x: c.x - 90, y: c.y + 250, e };
      s.divers = [{ cell: e, t: 40, x: dive.x * FP, y: dive.y * FP, x0: c.x * FP, y0: c.y * FP, tx: dive.x * FP, sway: 0 }];
    }
    const p = phone(nhud(d.hard, s, counts(s, 2, 3)));
    const cam = drawWorld(p, s, 0, sq.map((q) => q.leader));
    drawSquads(p.ctx, s, cam, t, { sq });
    if (dive) {
      escortShield(p.ctx, dive.x, cam(dive.y), t);
      chevron(p.ctx, dive.x, cam(dive.y) + 8, 0.05);
    }
    leadersChip(p, 0);
    levelPill(p, "HARD · + SHIELDED ESCORTS DIVE ON COMMAND");
    return { tick: s.tick };
  }
  if (frame === "lv-expert") {
    const s = trim(state(d.expert, 990));
    const sq = squads(s);
    const t = T(s);
    const p = phone(nhud(d.expert, s, counts(s, 2, 2)));
    const cam = drawWorld(p, s, 0, sq.map((q) => q.leader));
    drawSquads(p.ctx, s, cam, t, { sq });
    for (const q of sq) {
      const lc = centre(s, q.leader);
      const below = q.escorts.filter((e) => centre(s, e).y > lc.y).sort((a, b) => Math.abs(centre(s, a).x - lc.x) - Math.abs(centre(s, b).x - lc.x))[0];
      if (below === undefined) continue;
      const gc = centre(s, below);
      guardShield(p.ctx, { x: lc.x, y: cam(lc.y) }, { x: gc.x, y: cam(gc.y) }, t);
    }
    leadersChip(p, 0);
    levelPill(p, "EXPERT · + A GUARD SHIELDS EACH LEADER");
    return { tick: s.tick };
  }
  if (frame === "new-rival") {
    // Race / ghost / live: your run (near, wave 4) with the rival's ghost ship and their mini-view (weak, same tick, wave 4).
    const s = trim(state(d.near, 2910));
    const r = trim(state(d.weak, 2910));
    const sq = squads(s);
    const p = phone(nhud(d.near, s, counts(s, 6, 3)));
    const cam = drawWorld(p, s, 0, sq.map((q) => q.leader));
    drawSquads(p.ctx, s, cam, T(s), { sq });
    leadersChip(p, 0);
    rivalGhost(p, r);
    rivalCard(p, r, 2, newScore(counts(r, 2, 3)));
    return { tick: s.tick };
  }
  throw new Error(`unknown frame ${frame}`);
}

/** The rival's ghost ship: their own replayed ship, a pale outline at their x on your lane. */
function rivalGhost(p: Phone, r: WavState) {
  const c = p.ctx;
  const x = r.shipX;
  const y = 740;
  c.save();
  c.globalAlpha = 0.45;
  c.fillStyle = "#C9B8FF";
  px(c, x - 3, y - 18, 6, 8, "#C9B8FF");
  px(c, x - 9, y - 10, 18, 10, "#C9B8FF");
  px(c, x - 16, y - 2, 32, 6, "#C9B8FF");
  c.restore();
  say(c, x, y + 20, "SAM", { size: 11, color: "#C9B8FF" });
}

/** The rival mini-view: name and score, their wave, their leaders-first count as crowns, and their formation in
 *  miniature with each command ship lit (alive) or crossed (down). */
function rivalCard(p: Phone, r: WavState, leadersFirst: number, score: number) {
  const c = p.ctx;
  const X = 200, Y = 524, W = 180, H = 186;
  c.save();
  rr(c, X, Y, W, H, 12);
  c.fillStyle = "rgba(10,10,16,0.9)";
  c.fill();
  c.strokeStyle = "#C9B8FF";
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
  say(c, X + 12, Y + 16, "RIVAL · SAM", { size: 12, align: "left", color: "#C9B8FF" });
  say(c, X + W - 12, Y + 16, String(score), { size: 16, align: "right", color: JZ.cream });
  say(c, X + 12, Y + 36, `WAVE ${r.wave}/5`, { size: 11, align: "left", color: JZ.muted, weight: 700 });
  say(c, X + W - 12, Y + 36, `LEADERS ${leadersFirst}/10`, { size: 11, align: "right", color: "#FFC6F3", weight: 700 });
  // ten crowns: the run's command ships, lit when downed before their escorts
  for (let i = 0; i < 10; i++) {
    const cx = X + 16 + i * 16, cy = Y + 52;
    const on = i < leadersFirst;
    const col = on ? MAG : "rgba(201,184,255,0.28)";
    px(c, cx, cy + 4, 10, 4, col);
    px(c, cx, cy, 2, 4, col);
    px(c, cx + 4, cy - 1, 2, 5, col);
    px(c, cx + 8, cy, 2, 4, col);
  }
  // their formation, a third of its size
  const sq = squads(r);
  const lead = new Set(sq.map((q) => q.leader));
  const cells = r.shapes.map((code, i) => ({ code, i, ...centre(r, i) })).filter((o) => o.code);
  if (!cells.length) return;
  const minX = Math.min(...cells.map((o) => o.x)), minY = Math.min(...cells.map((o) => o.y));
  const k = 0.27;
  const ox = X + 18 + (W - 36 - (Math.max(...cells.map((o) => o.x)) - minX) * k) / 2;
  const oy = Y + 80;
  const at = (o: { x: number; y: number }) => ({ x: ox + (o.x - minX) * k, y: oy + (o.y - minY) * k });
  for (const q of sq) for (const e of q.escorts) if (r.shapes[e]) {
    const a = at(centre(r, q.leader)), b = at(centre(r, e));
    c.save(); c.strokeStyle = "rgba(255,79,216,0.5)"; c.lineWidth = 1; c.setLineDash([2, 2]);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.restore();
  }
  for (const o of cells) {
    const m = at(o);
    if (lead.has(o.i)) continue;
    const kind = o.code === WAV_ARMOUR_CODE ? 3 : Math.floor((o.code - 1) / 3);
    const col = ["#7CF4FF", "#5CF08A", "#E08A3A", "#8A8FA8"][kind] ?? "#8A8FA8";
    px(c, m.x - 3, m.y - 3, 6, 6, col);
  }
  for (const q of sq) {
    const m = at(centre(r, q.leader));
    px(c, m.x - 5, m.y - 4, 10, 8, MAG);
    px(c, m.x - 5, m.y - 8, 2, 4, MAG);
    px(c, m.x - 1, m.y - 9, 2, 5, MAG);
    px(c, m.x + 3, m.y - 8, 2, 4, MAG);
  }
  say(c, X + W / 2, Y + H - 12, "BOTH LEADERS STILL UP", { size: 10, color: "#FFC6F3", weight: 700 });
}

/* ------------------------------------------------------------------ the signature, scripted from t (seconds) */

/**
 * Wave 4 of the real near-perfect run (its formation and drift from tick 2790, every 2 ticks), trimmed, with the player's
 * shots scripted: a single shot only cracks a shielded escort; the heavy shot is charged under the left command ship
 * and fired; the ship falls, its beams snap and its escorts' shields shatter; the escorts then go down to single shots.
 * The right squadron stays linked and shielded throughout.
 */
function signature(d: Data, t: number, mode: "frame" | "clip") {
  const T0 = 2790;
  const ref = trim(state(d.near, T0));
  let live = state(d.near, T0 + Math.round(t * 30) * 2);
  if (live.wave !== ref.wave) live = ref;
  const s = clone(ref);
  Object.assign(s, { tick: live.tick, fx: live.fx, fy: live.fy, dir: live.dir, reds: live.reds, bursts: [], bolts: [], divers: [] });
  const sq = squads(ref);
  const L = sq[0]!;
  const Rq = sq[1];
  const lc0 = centre(ref, L.leader);
  // a lane already cut to the command ship (the cells straight under it, not its escorts, were shot before)
  for (let i = 0; i < s.shapes.length; i++) {
    const c = centre(ref, i);
    if (i !== L.leader && Math.abs(c.x - lc0.x) < 20 && c.y > lc0.y && !L.escorts.includes(i)) s.shapes[i] = 0;
  }
  const esc = L.escorts.filter((e) => s.shapes[e]);
  const at = (i: number) => centre(s, i);
  const shipY = wavShipY(s);
  const testE = esc[esc.length - 1]!; // the escort the single shot only cracks
  const crackAt = 0.9;
  const chargeFrom = 1.25;
  const fireAt = 2.3; // the heavy shot leaves (charge full at 2.25)
  const hitLeader = 2.62;
  const kills = esc.map((e, i) => [e, 3.35 + i * 0.5] as const);
  const killAt = new Map<number, number>(kills);

  if (t >= hitLeader) s.shapes[L.leader] = 0;
  for (const [e, ts] of killAt) if (t >= ts) s.shapes[e] = 0;

  // the ship: under the test escort, then the leader's column, then along the escorts
  const targets: [number, number][] = [
    [0, 300],
    [0.45, at(testE).x],
    [1.15, at(L.leader).x],
    [hitLeader + 0.3, at(L.leader).x],
  ];
  for (const [e, ts] of killAt) targets.push([ts - 0.3, at(e).x]);
  targets.push([8, targets[targets.length - 1]![1]]);
  targets.sort((a, b) => a[0] - b[0]);
  let shipX = targets[0]![1];
  for (let i = 1; i < targets.length; i++) {
    const [ta, xa] = targets[i - 1]!;
    const [tb, xb] = targets[i]!;
    if (t >= ta && t <= tb) shipX = xa + (xb - xa) * ease.inOut((t - ta) / Math.max(0.01, tb - ta));
    if (t > tb) shipX = xb;
  }
  s.shipX = Math.round(shipX);
  s.aimX = s.shipX;
  if (t >= chargeFrom && t < fireAt) s.chargeAt = Math.max(1, s.tick - Math.round((t - chargeFrom) * 60));
  else s.chargeAt = 0;

  const flight = 0.32;
  const shots: [number, number, number, number][] = [[crackAt, at(testE).x, at(testE).y, 0], [hitLeader, at(L.leader).x, at(L.leader).y, 1]];
  for (const [e, ts] of killAt) shots.push([ts, at(e).x, at(e).y, 0]);
  for (const [ts, x, y, heavy] of shots) {
    if (t >= ts - flight && t < ts) {
      const k2 = (t - (ts - flight)) / flight;
      const by = shipY - 30 + (y - (shipY - 30)) * k2;
      s.bolts.push(heavy ? { x: x * FP, y: by * FP, hv: 3, p: 3 } : { x: x * FP, y: by * FP });
      if (heavy) s.bolts.push({ x: (x - 4) * FP, y: (by + 10) * FP }, { x: (x + 4) * FP, y: (by + 10) * FP });
    }
  }

  // the score, on the new split: the clip start's counts (6 leaders first in waves 1 to 3), + each hull downed and the leader
  let downed = 0;
  if (t >= hitLeader) downed += 1;
  for (const [, ts] of killAt) if (t >= ts) downed += 1;
  const p = phone(nhud(d.near, s, counts(ref, t >= hitLeader ? 7 : 6, 3, HULLS.normal, downed)));
  const hide = [Rq?.leader ?? -1, t < hitLeader ? L.leader : -1].filter((i) => i >= 0);
  const cam = drawWorld(p, s, 0, hide);
  const ctx = p.ctx;
  const P = (c: { x: number; y: number }) => ({ x: c.x, y: cam(c.y) });
  const tt = s.tick / 60;
  leadersChip(p, t >= hitLeader ? 1 : 0);

  if (Rq) drawSquads(ctx, s, cam, tt, { sq: [Rq] });
  if (t < hitLeader) {
    const cracked = new Set(t >= crackAt ? [testE] : []);
    drawSquads(ctx, s, cam, tt, { sq: [{ leader: L.leader, escorts: esc }], cracked });
    if (t > 0.2 && t < 2.0) label(ctx, "COMMAND SHIP", Math.max(84, at(L.leader).x + 6), cam(at(L.leader).y) - 50, "#FFC6F3", "center", 12);
    if (t >= crackAt && t < crackAt + 0.7) {
      const c = P(at(testE));
      sparks(ctx, c.x, c.y, (t - crackAt) / 0.5, MAG, 20);
      label(ctx, "SHIELD", c.x, c.y - 40, "#FFC6F3", "center", 12);
    }
    if (t >= chargeFrom) label(ctx, t >= 2.25 ? "HEAVY SHOT" : "CHARGE", s.shipX, cam(shipY) + 58 > 780 ? cam(shipY) - 52 : cam(shipY) + 58, t >= 2.25 ? "#ffd45a" : "#7cf4ff", "center", 12);
  } else {
    const k2 = (t - hitLeader) / 0.9;
    for (const e of esc) snapped(ctx, P(at(L.leader)), P(at(e)), k2);
    for (const e of esc) if (s.shapes[e]) shatter(ctx, P(at(e)).x, P(at(e)).y, (t - hitLeader) / 0.7);
    sparks(ctx, at(L.leader).x, cam(at(L.leader).y), (t - hitLeader) / 0.55, "#ffd45a", 40);
    sparks(ctx, at(L.leader).x, cam(at(L.leader).y), (t - hitLeader - 0.08) / 0.5, MAG, 30);
    if (t < hitLeader + 1.6) label(ctx, "SHIELDS DOWN", Math.max(84, at(L.leader).x + 20), cam(at(L.leader).y) - 44, PALE, "center", 12);
    if (mode === "frame" || t < hitLeader + 1.4) callout({ ctx } as Phone, ctx.canvas.clientHeight - 232, "LEADER BEFORE ESCORTS +1");
  }
  for (const [e, ts] of killAt) {
    if (t >= ts && t < ts + 0.6) {
      const c = P(at(e));
      sparks(ctx, c.x, c.y, (t - ts) / 0.45, "#ffd45a", 23);
    }
  }
  if (mode === "clip" && t >= (kills[kills.length - 1]?.[1] ?? 6) + 0.4) callout({ ctx } as Phone, ctx.canvas.clientHeight - 232, "SQUADRON CLEARED");
  return { tick: s.tick };
}

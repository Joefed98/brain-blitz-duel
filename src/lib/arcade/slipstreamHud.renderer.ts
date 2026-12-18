/**
 * Slipstream's HUD over the world (display only): Joe's signed-off gallery (#725, round 3), drawn the same over the 3D
 * view and the 2D renderer. In world units (the sim's 390 × 720 box; the caller scales to the screen):
 *  - the slim strip at the top: your place (4TH /6) and LAP n/3 at the left, the speed in KM/H at the right, and the
 *    slim energy bar under it (cyan, red when low); the score is the app's frame's;
 *  - one hint chip under the strip the first time each gesture is needed in the round (ride in a wheel; swipe up in a
 *    bend; swipe down leaving it; swipe to his side before the ring closes; and on the bell lap's first 40 m, hold
 *    below to sprint), with the finger drawn doing it, and the lower half outlined for the sprint;
 *  - the cover window: a gold arc closing round the ring behind the attacker's wheel, SWING OUT or TUCK IN under it;
 *  - juice words where they happen (IN #3'S SLIPSTREAM, PERFECT SWOOP, + SLINGSHOT, #4 KICKS, ON HIS WHEEL, SPRINT,
 *    BELL LAP, DING), and the finishes' words (FIRST OVER THE LINE; your place, dimmed; TIME in red).
 * Every word comes from the sim's state and its moments (pops), so a replay shows the same HUD.
 */
import {
  rivalAt, slipstreamExitGap, slipstreamInBend, slipstreamPlace, SS_DIST, SS_E_MAX, SS_LAP, SS_LAPS, SS_M, SS_RIVALS,
  type SlipstreamState,
} from "./slipstream";
import { slipstreamRideE } from "./slipstreamView";

export const SS_HUD_W = 390;
export const SS_HUD_H = 720;
/** The hint chip's middle (the gallery's 62 px under the frame's top band: 70 px into the world). */
export const SS_HUD_HINT_Y = 70;
/** Where the lower half (the sprint's press) starts. */
export const SS_HUD_HOLD_TOP = SS_HUD_H / 2;
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT = "#F5F5F7";
const DIM = "#B5C6DD";
const GOLD = "#F2C75C";
const JUICE_GOLD = "#FFE08A";
const JUICE_DIM = "#C9D3EA";
const JUICE_CYAN = "#9FF0FF";
const BAD = "#FF5C74";
const RING = "#FFD36A";

/** Where a point on the track (m round, m up the banking, m above it) lands on the HUD (world units), or null. */
export type SlipstreamHudProject = (s: number, e: number, up: number) => { x: number; y: number } | null;

export interface SlipstreamHudPlaces {
  project: SlipstreamHudProject;
  /** Seconds since the race ended (display time; 0 while racing). */
  finishT: number;
  /** Where the bell hangs on the screen (the 3D view's gantry), for DING; null in 2D. */
  bell?: { x: number; y: number } | null;
}

export const ordinal = (n: number): string => `${n}${n === 1 ? "ST" : n === 2 ? "ND" : n === 3 ? "RD" : "TH"}`;

/** The speed shown (km/h): 60 a tick is 14 m/s. */
export const slipstreamKmh = (v: number): number => Math.round((v * 216) / 256);

/** The leader among the rivals at a tick (their furthest distance). */
export function slipstreamLeaderAt(s: Readonly<SlipstreamState>, tick: number): number {
  let best = 0;
  for (let i = 0; i < SS_RIVALS; i++) best = Math.max(best, rivalAt(s.rivals, i, tick).pos);
  return best;
}

/** The tick the leader started the bell lap (crossed two laps), or −1 not yet. */
export function slipstreamBellTick(s: Readonly<SlipstreamState>): number {
  if (slipstreamLeaderAt(s, s.tick) < 2 * SS_LAP) return -1;
  let lo = 0;
  let hi = s.tick;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (slipstreamLeaderAt(s, mid) >= 2 * SS_LAP) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** The open cover window there is now (the first attack whose window runs and whose rival is close ahead), or null. */
export function slipstreamOpenAttack(s: Readonly<SlipstreamState>): { k: number; r: number; lane: number; left: number } | null {
  if (s.ended) return null;
  const list = s.rivals.attacks ?? [];
  for (let k = s.coverK + 1; k < list.length; k++) {
    const a = list[k]!;
    if (a.t > s.tick) break;
    const age = s.tick - a.t;
    if (age >= s.lv.coverTicks || (s.cover === a.r && s.coverK === k)) continue;
    const o = rivalAt(s.rivals, a.r, s.tick);
    const gap = o.pos - s.pos;
    if (o.pos >= SS_DIST || gap <= 0 || gap > s.lv.coverReach) continue;
    return { k, r: a.r, lane: a.lane, left: 1 - age / s.lv.coverTicks };
  }
  return null;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke: string | null): void {
  const r = h / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function spaced(ctx: CanvasRenderingContext2D, s: string, size: number, weight: number, spacing: number, italic = false): number {
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${FONT}`;
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  return ctx.measureText(s).width;
}

function unspace(ctx: CanvasRenderingContext2D): void {
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = "0px";
}

/** One strip pill: its parts in order (text, size, weight, colour, letter spacing). Returns its width. */
function stripPill(ctx: CanvasRenderingContext2D, x: number, y: number, parts: readonly [string, number, number, string, number][], right = false): number {
  let w = 20;
  for (const [s, size, weight, , sp] of parts) w += spaced(ctx, s, size, weight, sp);
  w += 5 * (parts.length - 1);
  const x0 = right ? x - w : x;
  pill(ctx, x0, y, w, 30, "rgba(4,6,12,0.62)", "rgba(255,255,255,0.12)");
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  let cx = x0 + 10;
  for (const [s, size, weight, colour, sp] of parts) {
    const w2 = spaced(ctx, s, size, weight, sp);
    ctx.fillStyle = colour;
    ctx.fillText(s, cx, y + 20);
    cx += w2 + 5;
  }
  unspace(ctx);
  return w;
}

type JuiceKind = "" | "au" | "dim" | "bad" | "cy" | "small";

/** A juice word: italic, heavy, with a drop shadow, kept inside the screen. */
function juice(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, alpha: number, kind: JuiceKind = ""): void {
  if (alpha <= 0.01) return;
  const size = kind === "dim" ? 16 : kind === "bad" ? 26 : kind === "small" ? 14 : 20;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  const w = spaced(ctx, s, size, 900, size * 0.04, true);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Never past the screen's edge (the gallery keeps words between a third and two thirds across).
  const cx = Math.max(Math.max(w / 2 + 8, SS_HUD_W * 0.34), Math.min(Math.min(SS_HUD_W - w / 2 - 8, SS_HUD_W * 0.66), x));
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(s, cx, y + 2);
  ctx.shadowColor = kind === "cy" ? "rgba(63,215,242,0.6)" : kind === "bad" ? "rgba(255,59,92,0.5)" : "rgba(255,200,90,0.55)";
  ctx.shadowBlur = kind === "dim" ? 0 : 14;
  ctx.fillStyle = kind === "au" || kind === "small" ? JUICE_GOLD : kind === "dim" ? JUICE_DIM : kind === "bad" ? BAD : kind === "cy" ? JUICE_CYAN : TEXT;
  ctx.fillText(s, cx, y);
  unspace(ctx);
  ctx.restore();
}

function hintChip(ctx: CanvasRenderingContext2D, s: string, alpha = 1): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  // 12 px, shrunk to fit the world's width if need be (never cut).
  let size = 12;
  let w = spaced(ctx, s, size, 800, size * 0.06) + 22;
  while (w > SS_HUD_W - 16 && size > 10) {
    size -= 0.5;
    w = spaced(ctx, s, size, 800, size * 0.06) + 22;
  }
  pill(ctx, SS_HUD_W / 2 - w / 2, SS_HUD_HINT_Y - 14, w, 28, "rgba(4,6,12,0.55)", "rgba(255,255,255,0.14)");
  ctx.fillStyle = TEXT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, SS_HUD_W / 2 + size * 0.03, SS_HUD_HINT_Y + 0.5);
  unspace(ctx);
  ctx.restore();
}

/** The gallery's finger: a pad, a press ring and the swipe's trail with its arrow head, and a label under it. */
function finger(ctx: CanvasRenderingContext2D, x: number, y: number, o: { press: number; ring?: number; trail?: readonly [number, number] | null; label?: string }): void {
  ctx.save();
  if (o.trail) {
    const [dx, dy] = o.trail;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x, y);
    ctx.stroke();
    const a = Math.atan2(dy, dx);
    const ax = Math.cos(a), ay = Math.sin(a), px = -ay, py = ax;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(x + ax * 34, y + ay * 34);
    ctx.lineTo(x + ax * 20 + px * 9, y + ay * 20 + py * 9);
    ctx.lineTo(x + ax * 20 - px * 9, y + ay * 20 - py * 9);
    ctx.closePath();
    ctx.fill();
  }
  if (o.ring && o.ring > 0) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.ring));
    ctx.stroke();
  }
  ctx.globalAlpha = 0.4 + 0.6 * o.press;
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 16 + 6 * o.press, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (o.label) {
    spaced(ctx, o.label, 12, 800, 0.96);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 3;
    ctx.fillStyle = TEXT;
    ctx.fillText(o.label, x, y + 44);
    unspace(ctx);
  }
  ctx.restore();
}

/** A swipe drawn on a loop of `period` ticks (the finger's demonstration), `dx`, `dy` its travel. */
function swipeDemo(ctx: CanvasRenderingContext2D, tick: number, x: number, y: number, dx: number, dy: number, label: string): void {
  const ph = (tick % 72) / 72;
  const k = Math.min(1, Math.max(0, (ph - 0.2) / 0.25));
  finger(ctx, x + dx * k, y + dy * k, { press: ph > 0.12 && ph < 0.7 ? 1 : 0.3, trail: k > 0 && ph < 0.75 ? [dx * k + 0.1, dy * k + 0.1] : null, label });
}

/** The sprint's lower half, outlined the first time (HOLD ANYWHERE HERE). */
function holdZone(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(10, SS_HUD_HOLD_TOP, SS_HUD_W - 20, SS_HUD_H - 14 - SS_HUD_HOLD_TOP, 18);
  ctx.fillStyle = "rgba(242,199,92,0.07)";
  ctx.fill();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = "rgba(255,224,138,0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  spaced(ctx, "HOLD ANYWHERE HERE", 12, 900, 0.96);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 3;
  ctx.fillStyle = JUICE_GOLD;
  ctx.fillText("HOLD ANYWHERE HERE", SS_HUD_W / 2, SS_HUD_H - 14 - 14);
  unspace(ctx);
  ctx.restore();
}

/** The cover window over the ring behind the attacker's wheel: the gold arc runs out as the window does. */
function coverArc(ctx: CanvasRenderingContext2D, x: number, y: number, left: number, label: string): void {
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(255,214,110,0.25)";
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = RING;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, left));
  ctx.stroke();
  spaced(ctx, label, 12, 900, 0.96);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 3;
  ctx.fillStyle = JUICE_GOLD;
  ctx.fillText(label, x, y + 40);
  unspace(ctx);
  ctx.restore();
}

/** Ticks since the latest pop of a kind (Infinity none in the last eight). */
function popAge(s: Readonly<SlipstreamState>, k: number): number {
  for (let i = s.pops.length - 1; i >= 0; i--) if (s.pops[i]!.k === k) return s.tick - s.pops[i]!.t;
  return Infinity;
}

export type SlipstreamHint = { text: string; gesture: "wheel" | "climb" | "dive" | "cover" | "sprint" } | null;

/** The first-time hint for this moment (each gesture's until it is first used in the round), or null. */
export function slipstreamHint(s: Readonly<SlipstreamState>): SlipstreamHint {
  if (s.ended) return null;
  const open = slipstreamOpenAttack(s);
  if (open && s.covers === 0) return { text: "SWIPE TO HIS SIDE BEFORE THE RING CLOSES", gesture: "cover" };
  if (s.draftTicks === 0 && s.tick < 600) return { text: "RIDE IN A WHEEL TO SAVE ENERGY", gesture: "wheel" };
  if (s.swoops === 0 && s.up === 1) return { text: "LEAVING THE BEND: SWIPE DOWN", gesture: "dive" };
  if (s.swoops === 0 && s.up === 0 && s.height === 0 && popAge(s, 10) > 120 && slipstreamInBend(s.pos) && s.pos > SS_LAP / 2) return { text: "IN THE BEND: SWIPE UP TO CLIMB", gesture: "climb" };
  // The bell lap's first 40 m (the gallery's: the zone stays while the first press drains the bar).
  const into = s.pos - 2 * SS_LAP;
  if (into >= 0 && into < 40 * SS_M) return { text: "HOLD BELOW TO SPRINT · ENERGY DRAINS", gesture: "sprint" };
  return null;
}

/** Where your head is drawn (the words over you): metres round, up the banking, above it. */
export function slipstreamHeadAt(s: Readonly<SlipstreamState>): [number, number, number] {
  return [s.pos / SS_M, slipstreamRideE(s.lat, s.height), 1.9];
}

/** The juice words for the moments of the last second and a half, placed through `project`. */
function moments(ctx: CanvasRenderingContext2D, s: Readonly<SlipstreamState>, project: SlipstreamHudProject, head: { x: number; y: number } | null, bell: { x: number; y: number } | null): void {
  if (s.ended) return;
  let mine: { text: string; kind: JuiceKind; alpha: number; high?: boolean } | null = null;
  const fadeOf = (age: number, life = 1.5) => (age < 0 || age > life ? 0 : Math.min(1, age / 0.12) * (1 - Math.max(0, (age - (life - 0.4)) / 0.4)));
  for (const p of s.pops) {
    const age = (s.tick - p.t) / 60;
    const fade = fadeOf(age);
    if (fade <= 0) continue;
    switch (p.k) {
      case 3:
        if (s.draft === p.r) mine = { text: `IN #${p.r + 1}'S SLIPSTREAM`, kind: "cy", alpha: fadeOf(age, 2), high: true };
        break;
      case 1:
        mine = { text: `PAST #${p.r + 1}`, kind: "", alpha: fade };
        break;
      case 2:
        mine = { text: "+ SLINGSHOT", kind: "au", alpha: fade };
        break;
      case 4: {
        const o = rivalAt(s.rivals, p.r, s.tick);
        const q = project(o.pos / SS_M, slipstreamRideE(o.lat, 0), 2.2);
        if (q) juice(ctx, `#${p.r + 1} GOES PAST`, q.x, q.y - 30, fade, "dim");
        break;
      }
      case 6:
        mine = { text: "OUT OF ENERGY", kind: "bad", alpha: fade };
        break;
      case 7:
        mine = { text: "PERFECT SWOOP", kind: "au", alpha: fade };
        break;
      case 8:
        mine = { text: "SWOOP", kind: "au", alpha: fade };
        break;
      case 9:
        mine = { text: "ON HIS WHEEL", kind: "cy", alpha: fadeOf(age, 2) };
        break;
      case 10:
        mine = { text: slipstreamInBend(s.pos - (s.tick - p.t) * s.v) ? "TOO EARLY" : "TOO LATE", kind: "dim", alpha: fade };
        break;
      case 11:
        if (s.up === 1) mine = { text: "HIGH ON THE BANKING", kind: "dim", alpha: fadeOf(age, 2) };
        break;
    }
  }
  // The attacks: #4 KICKS over the rival as his attack starts.
  for (const a of s.rivals.attacks ?? []) {
    const age = (s.tick - a.t) / 60;
    if (age < 0) break;
    if (age > 1) continue;
    const o = rivalAt(s.rivals, a.r, s.tick);
    if (o.pos - s.pos > 40 * SS_M || o.pos < s.pos - 4 * SS_M) continue;
    const q = project(o.pos / SS_M, slipstreamRideE(o.lat, 0), 2);
    if (q) juice(ctx, `#${a.r + 1} KICKS`, q.x, q.y - 50, Math.min(1, age / 0.12) * (1 - Math.max(0, (age - 0.75) / 0.25)), "au");
  }
  // The bell: as the leader starts the last lap.
  const bt = slipstreamBellTick(s);
  if (bt >= 0) {
    const age = (s.tick - bt) / 60;
    if (bell && age < 1.4) juice(ctx, "DING", bell.x, bell.y - 26, Math.min(1, age / 0.1) * (1 - Math.max(0, (age - 0.7) / 0.4)), "small");
    if (age > 0.25 && age < 2.2 && head) juice(ctx, "BELL LAP", SS_HUD_W / 2, head.y - 96, Math.min(1, (age - 0.25) / 0.2) * (1 - Math.max(0, (age - 1.8) / 0.4)), "au");
  }
  if (!mine && s.sprint === 1 && s.energy > 0 && s.draft < 0) mine = { text: "SPRINT", kind: "au", alpha: 1 };
  if (mine && head) juice(ctx, mine.text, mine.high ? SS_HUD_W / 2 : head.x, head.y - (mine.high ? 96 : 58), mine.alpha, mine.kind);
}

/** The whole HUD, in world units. */
export function drawSlipstreamHud(ctx: CanvasRenderingContext2D, s: Readonly<SlipstreamState>, places: SlipstreamHudPlaces): void {
  const { project } = places;
  const [hs, he, hu] = slipstreamHeadAt(s);
  const head = project(hs, he, hu);
  // The strip: place, lap, speed.
  const place = slipstreamPlace(s);
  const w0 = stripPill(ctx, 10, 8, [
    [ordinal(place), 14, 800, place === 1 ? GOLD : TEXT, 0],
    [`/${SS_RIVALS + 1}`, 11, 700, DIM, 0.66],
  ]);
  const lap = Math.min(SS_LAPS, Math.floor(s.pos / SS_LAP) + 1);
  stripPill(ctx, 10 + w0 + 8, 8, [
    ["LAP", 11, 700, DIM, 0.66],
    [`${lap}/${SS_LAPS}`, 14, 800, TEXT, 0],
  ]);
  stripPill(ctx, SS_HUD_W - 10, 8, [
    [String(slipstreamKmh(s.v)), 14, 800, TEXT, 0],
    ["KM/H", 11, 700, DIM, 0.66],
  ], true);
  // The energy bar.
  const share = Math.max(0, Math.min(1, s.energy / SS_E_MAX));
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(14, 44, SS_HUD_W - 28, 6, 3);
  ctx.fill();
  if (share > 0) {
    const low = share < 0.2;
    const g = ctx.createLinearGradient(14, 0, SS_HUD_W - 14, 0);
    g.addColorStop(0, low ? "#FF3B5C" : "#3FD7F2");
    g.addColorStop(1, low ? "#FF8A5C" : "#8FF0FF");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(14, 44, Math.max(6, (SS_HUD_W - 28) * share), 6, 3);
    ctx.fill();
  }

  // The cover window, for every attack you could cover now.
  const open = slipstreamOpenAttack(s);
  if (open) {
    const o = rivalAt(s.rivals, open.r, s.tick);
    const q = project(o.pos / SS_M - 1.3, slipstreamRideE(o.lat, 0), 0.2);
    if (q) coverArc(ctx, q.x, q.y, open.left, open.lane === 1 ? "SWING OUT" : "TUCK IN");
  }

  // The first-time hint and its finger.
  const hint = slipstreamHint(s);
  if (hint) {
    hintChip(ctx, hint.text);
    const W = SS_HUD_W;
    const H = SS_HUD_H;
    if (hint.gesture === "climb") swipeDemo(ctx, s.tick, W * 0.72, H * 0.5, 0, -80, "SWIPE UP · CLIMB");
    else if (hint.gesture === "dive") {
      // Brightest as the exit comes: the finger dives once the perfect window opens.
      const near = slipstreamExitGap(s.pos) <= s.lv.swoopGood;
      if (near) swipeDemo(ctx, s.tick, W * 0.72, H * 0.42, 0, 120, "SWIPE DOWN · DIVE");
      else finger(ctx, W * 0.72, H * 0.42, { press: 0.3 });
    } else if (hint.gesture === "cover" && open) swipeDemo(ctx, s.tick, W * (open.lane === 1 ? 0.38 : 0.62), H * 0.72, open.lane === 1 ? 110 : -110, 0, open.lane === 1 ? "SWIPE → SWING OUT" : "SWIPE ← TUCK IN");
    else if (hint.gesture === "sprint") {
      const into = (s.pos - 2 * SS_LAP) / (40 * SS_M);
      holdZone(ctx, 1 - Math.max(0, (into - 0.7) / 0.3));
      const ph = (s.tick % 90) / 90;
      // Pressed while you sprint (the finger is yours); otherwise it shows the press on a loop.
      if (s.sprint === 1) finger(ctx, W * 0.36, H * 0.8, { press: 1, ring: 1, label: "HOLD" });
      else finger(ctx, W * 0.36, H * 0.8, { press: ph > 0.15 && ph < 0.85 ? 1 : 0.3, ring: ph > 0.15 ? Math.min(1, (ph - 0.15) / 0.35) : 0, label: "HOLD" });
    }
  }

  moments(ctx, s, project, head, places.bell ?? null);

  // The finishes.
  if (s.ended) {
    const t = places.finishT;
    if (s.ended === 1 && slipstreamPlace(s) === 1) {
      juice(ctx, "FIRST OVER THE LINE", SS_HUD_W / 2, SS_HUD_H * 0.2, Math.min(1, Math.max(0, (t - 1.2) / 0.2)) * (1 - Math.min(1, Math.max(0, (t - 3.0) / 0.4))), "au");
    } else if (s.ended === 1) {
      juice(ctx, ordinal(slipstreamPlace(s)), SS_HUD_W / 2, SS_HUD_H * 0.22, Math.min(1, Math.max(0, (t - 0.9) / 0.2)) * (1 - Math.min(1, Math.max(0, (t - 2.6) / 0.4))), "dim");
    } else {
      juice(ctx, "TIME", SS_HUD_W / 2, SS_HUD_H * 0.22, Math.min(1, Math.max(0, t / 0.15)) * (1 - Math.min(1, Math.max(0, (t - 2.0) / 0.4))), "bad");
    }
  }
}

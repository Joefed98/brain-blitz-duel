/**
 * Slipstream's HUD over the world (display only): Joe's signed-off gallery (#725, round 3), drawn the same over the 3D
 * view and the 2D renderer. In world units (the sim's 390 × 720 box; the caller scales to the screen):
 *  - the slim strip at the top: your place (4TH /6) and LAP n/3 at the left, the speed in KM/H at the right, and the
 *    slim energy bar under it (cyan, red when low); the score is the app's frame's;
 *  - one hint chip under the strip the first time each gesture is needed in the round (ride in a wheel; swipe up in a
 *    bend; swipe down leaving it; swipe to his side before the ring closes; and on the bell lap's first 40 m, hold
 *    below to sprint), with the finger drawn doing it (the sprint's a small HOLD ring that fades after your first hold);
 *  - the cover window: a gold arc closing round the ring behind the attacker's wheel, SWING OUT or TUCK IN under it;
 *  - juice words where they happen (IN #3'S SLIPSTREAM, PERFECT SWOOP, + SLINGSHOT, #4 KICKS, ON HIS WHEEL, SPRINT,
 *    BELL LAP, DING), one at a time as in the gallery: queued in the order they happen, each starting once the last has
 *    faded, never two at once; and the finishes' words (FIRST OVER THE LINE; your place, dimmed; TIME in red).
 *  - slipstreamRev 2 (22 Dec 2026): the final sprint's estimate: a mark on the energy bar where a sprint held from here to
 *    the line would need it, and how far your energy would carry you ("SPRINT 60 M", "SPRINT TO THE LINE" in gold).
 * Every word comes from the sim's state and its moments (pops), so a replay shows the same HUD.
 */
import {
  rivalAt, slipstreamDiveReach, SLIPSTREAM_REV_2, slipstreamExitGap, slipstreamInBend, slipstreamLaps, slipstreamPlace, slipstreamSprintNeed, SS_E_MAX, SS_LAP, SS_M, SS_RIVALS,
  type SlipstreamState,
} from "./slipstream";
import { slipstreamRideE } from "./slipstreamView";

export const SS_HUD_W = 390;
export const SS_HUD_H = 720;
/** The hint chip's middle (the gallery's 62 px under the frame's top band: 70 px into the world). */
export const SS_HUD_HINT_Y = 70;
/** slipstreamRev 2's sprint estimate, under the hint chip's row at the right. */
export const SS_HUD_SPRINT_Y = 92;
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

/** The tick the leader started the bell lap (all but one ridden), or −1 not yet. */
export function slipstreamBellTick(s: Readonly<SlipstreamState>): number {
  if (slipstreamLeaderAt(s, s.tick) < (slipstreamLaps(s.lv) - 1) * SS_LAP) return -1;
  let lo = 0;
  let hi = s.tick;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (slipstreamLeaderAt(s, mid) >= (slipstreamLaps(s.lv) - 1) * SS_LAP) hi = mid;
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
    if (o.pos >= s.rivals.dist || gap <= 0 || gap > s.lv.coverReach) continue;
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

/** The strip's small words, world px: 10 px on a 375 x 667 phone, where the HUD is drawn at 0.83. */
const SMALL = 12.2;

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

/** The tick of your first sprint press in the bell lap's hint window (−1 none yet): display memory, reset when a run
 * starts again (another seed or level, or the clock going back), so a replay shown from the start matches. */
const firstHold = { key: "", at: -1, last: -1 };
function firstHoldTick(s: Readonly<SlipstreamState>, inWindow: boolean): number {
  const key = `${s.seed}:${s.level ?? ""}`;
  if (key !== firstHold.key || s.tick < firstHold.last) {
    firstHold.key = key;
    firstHold.at = -1;
  }
  firstHold.last = s.tick;
  if (firstHold.at < 0 && inWindow && s.sprint === 1) firstHold.at = s.tick;
  return firstHold.at;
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
  const into = s.pos - (slipstreamLaps(s.lv) - 1) * SS_LAP;
  if (into >= 0 && into < 40 * SS_M) return { text: "HOLD BELOW TO SPRINT · ENERGY DRAINS", gesture: "sprint" };
  return null;
}

/** Where your head is drawn (the words over you): metres round, up the banking, above it. */
export function slipstreamHeadAt(s: Readonly<SlipstreamState>): [number, number, number] {
  return [s.pos / SS_M, slipstreamRideE(s.lat, s.height), 1.9];
}

/** One juice word in the queue: its moment's tick, how long it shows, and where it goes. */
interface QueuedWord {
  t: number;
  life: number;
  text: string;
  kind: JuiceKind;
  /** Over you, high over you (centred), on the bell, or over a rival (index). */
  at: "head" | "high" | "bell" | number;
  /** Shown only while this holds (the slipstream still yours, still high on the banking). */
  show?: () => boolean;
}

/** A word never starts more than this after its moment (a later one is dropped), and shows at least this long. */
const QUEUE_LATE = 72;
const QUEUE_MIN = 48;
const QUEUE_FADE = 12;

/** The juice words of the last few seconds, in the order they happened. */
function queuedWords(s: Readonly<SlipstreamState>): QueuedWord[] {
  const out: QueuedWord[] = [];
  for (const p of s.pops) {
    if (s.tick - p.t > 240) continue;
    switch (p.k) {
      case 3:
        out.push({ t: p.t, life: 120, text: `IN #${p.r + 1}'S SLIPSTREAM`, kind: "cy", at: "high", show: () => s.draft === p.r });
        break;
      case 1:
        out.push({ t: p.t, life: 90, text: `PAST #${p.r + 1}`, kind: "", at: "head" });
        break;
      case 2:
        out.push({ t: p.t, life: 90, text: "+ SLINGSHOT", kind: "au", at: "head" });
        break;
      case 4:
        out.push({ t: p.t, life: 90, text: `#${p.r + 1} GOES PAST`, kind: "dim", at: p.r });
        break;
      case 6:
        out.push({ t: p.t, life: 90, text: "OUT OF ENERGY", kind: "bad", at: "head" });
        break;
      case 7:
        out.push({ t: p.t, life: 90, text: "PERFECT SWOOP", kind: "au", at: "head" });
        break;
      case 8:
        out.push({ t: p.t, life: 90, text: "SWOOP", kind: "au", at: "head" });
        break;
      case 9:
        out.push({ t: p.t, life: 120, text: "ON HIS WHEEL", kind: "cy", at: "head" });
        break;
      case 10:
        out.push({ t: p.t, life: 90, text: slipstreamInBend(s.pos - (s.tick - p.t) * s.v) ? "TOO EARLY" : "TOO LATE", kind: "dim", at: "head" });
        break;
      case 11:
        out.push({ t: p.t, life: 120, text: "HIGH ON THE BANKING", kind: "dim", at: "head", show: () => s.up === 1 });
        break;
    }
  }
  // The attacks: #4 KICKS over the rival as his attack starts (when he is near ahead of you).
  for (const a of s.rivals.attacks ?? []) {
    if (a.t > s.tick) break;
    if (s.tick - a.t > 240) continue;
    const o = rivalAt(s.rivals, a.r, s.tick);
    if (o.pos - s.pos > 40 * SS_M || o.pos < s.pos - 4 * SS_M) continue;
    out.push({ t: a.t, life: 60, text: `#${a.r + 1} KICKS`, kind: "au", at: a.r });
  }
  // The bell lap, as the leader starts the last lap.
  const bt = slipstreamBellTick(s);
  if (bt >= 0 && bt <= s.tick && s.tick - bt < 240) {
    out.push({ t: bt, life: 48, text: "DING", kind: "small", at: "bell" });
    out.push({ t: bt + 15, life: 110, text: "BELL LAP", kind: "au", at: "high" });
  }
  return out.sort((x, y) => x.t - y.t);
}

/**
 * The juice word showing now, and its alpha: the queue plays the words one after another (the gallery's: never two at
 * once). Each starts at its moment or once the one before has gone; a word with another waiting is cut to at least
 * QUEUE_MIN ticks and fades out over QUEUE_FADE; one that would start over QUEUE_LATE ticks late is dropped.
 */
export function slipstreamJuiceNow(s: Readonly<SlipstreamState>): { word: QueuedWord; alpha: number } | null {
  if (s.ended) return null;
  const words = queuedWords(s);
  const slots: { word: QueuedWord; start: number; end: number }[] = [];
  for (const w of words) {
    if (w.t > s.tick) break;
    const prev = slots[slots.length - 1];
    // A word waiting cuts the one showing short (never under QUEUE_MIN, and it still fades out).
    if (prev && prev.end > w.t) prev.end = Math.max(prev.start + QUEUE_MIN, Math.min(prev.end, w.t + QUEUE_FADE));
    const start = Math.max(w.t, prev ? prev.end : -Infinity);
    if (start - w.t > QUEUE_LATE) continue;
    slots.push({ word: w, start, end: start + w.life });
  }
  for (const sl of slots) {
    if (s.tick < sl.start || s.tick >= sl.end) continue;
    if (sl.word.show && !sl.word.show()) return null;
    const alpha = Math.min(1, (s.tick - sl.start) / 7) * Math.min(1, (sl.end - s.tick) / QUEUE_FADE);
    return { word: sl.word, alpha };
  }
  return null;
}

/** The juice word showing now (one at a time, the bell's DING among them), and SPRINT while nothing else shows. */
function moments(ctx: CanvasRenderingContext2D, s: Readonly<SlipstreamState>, project: SlipstreamHudProject, head: { x: number; y: number } | null, bell: { x: number; y: number } | null): void {
  if (s.ended) return;
  const now = slipstreamJuiceNow(s);
  if (now) {
    const { word, alpha } = now;
    if (typeof word.at === "number") {
      const o = rivalAt(s.rivals, word.at, s.tick);
      const q = project(o.pos / SS_M, slipstreamRideE(o.lat, 0), 2.2);
      if (q) juice(ctx, word.text, q.x, q.y - (word.kind === "dim" ? 30 : 50), alpha, word.kind);
    } else if (word.at === "bell") {
      if (bell) juice(ctx, word.text, bell.x, bell.y - 26, alpha, word.kind);
    } else if (head) juice(ctx, word.text, word.at === "high" ? SS_HUD_W / 2 : head.x, head.y - (word.at === "high" ? 96 : 58), alpha, word.kind);
    return;
  }
  if (s.sprint === 1 && s.energy > 0 && s.draft < 0 && head) juice(ctx, "SPRINT", head.x, head.y - 58, 1, "au");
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
    [`/${SS_RIVALS + 1}`, SMALL, 700, DIM, 0.66],
  ]);
  const laps = slipstreamLaps(s.lv);
  const lap = Math.min(laps, Math.floor(s.pos / SS_LAP) + 1);
  stripPill(ctx, 10 + w0 + 8, 8, [
    ["LAP", SMALL, 700, DIM, 0.66],
    [`${lap}/${laps}`, 14, 800, TEXT, 0],
  ]);
  stripPill(ctx, SS_HUD_W - 10, 8, [
    [String(slipstreamKmh(s.v)), 14, 800, TEXT, 0],
    ["KM/H", SMALL, 700, DIM, 0.66],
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

  // slipstreamRev 2: how far your energy would carry a sprint held from here, and the mark it must reach to last to the line.
  if (s.rev >= SLIPSTREAM_REV_2 && !s.ended) {
    const need = slipstreamSprintNeed(s);
    const toLine = need <= s.energy;
    if (need <= SS_E_MAX) {
      ctx.fillStyle = toLine ? GOLD : TEXT;
      ctx.fillRect(14 + ((SS_HUD_W - 28) * need) / SS_E_MAX - 1, 41, 2, 12);
    }
    // In steps of 5 m, so it reads steadily.
    const metres = Math.floor((Math.floor(s.energy / s.lv.sprintCost) * s.lv.sprint) / (5 * SS_M)) * 5;
    stripPill(ctx, SS_HUD_W - 10, SS_HUD_SPRINT_Y, [[toLine ? "SPRINT TO THE LINE" : `SPRINT ${metres} M`, SMALL, 700, toLine ? GOLD : DIM, 0.4]], true);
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
  // The sprint's hint goes after your first hold in its window (a small HOLD ring low down, the gallery's).
  const held = firstHoldTick(s, hint?.gesture === "sprint");
  if (hint) {
    const W = SS_HUD_W;
    const H = SS_HUD_H;
    if (hint.gesture === "sprint") {
      const a = held < 0 ? 1 : Math.max(0, 1 - (s.tick - held) / 18);
      if (a > 0.01) {
        hintChip(ctx, hint.text, a);
        ctx.save();
        ctx.globalAlpha = a;
        const ph = (s.tick % 90) / 90;
        // Pressed while you sprint (the finger is yours); otherwise it shows the press on a loop.
        if (s.sprint === 1) finger(ctx, W * 0.36, H * 0.86, { press: 1, ring: 1, label: "HOLD" });
        else finger(ctx, W * 0.36, H * 0.86, { press: ph > 0.15 && ph < 0.85 ? 1 : 0.3, ring: ph > 0.15 ? Math.min(1, (ph - 0.15) / 0.35) : 0, label: "HOLD" });
        ctx.restore();
      }
    } else {
      hintChip(ctx, hint.text);
      if (hint.gesture === "climb") swipeDemo(ctx, s.tick, W * 0.72, H * 0.5, 0, -80, "SWIPE UP · CLIMB");
      else if (hint.gesture === "dive") {
        // Brightest as the exit comes: the finger dives once the perfect window opens.
        const near = slipstreamExitGap(s.pos) <= slipstreamDiveReach(s);
        if (near) swipeDemo(ctx, s.tick, W * 0.72, H * 0.42, 0, 120, "SWIPE DOWN · DIVE");
        else finger(ctx, W * 0.72, H * 0.42, { press: 0.3 });
      } else if (hint.gesture === "cover" && open) swipeDemo(ctx, s.tick, W * (open.lane === 1 ? 0.38 : 0.62), H * 0.72, open.lane === 1 ? 110 : -110, 0, open.lane === 1 ? "SWIPE → SWING OUT" : "SWIPE ← TUCK IN");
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

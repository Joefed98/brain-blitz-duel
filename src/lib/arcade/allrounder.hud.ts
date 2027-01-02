/**
 * All-Rounder's words and thumb (docs/arcade-standard/allrounder.md "The picture"): the five chips, the figure, the verb, the thumb's own
 * control and each event's result, over the 3D meeting and the flat one alike. Only reads the sim.
 */
import { actionEdges } from "./actionFoot.renderer";
import type { CanvasSize } from "./engine";
import {
  AR_DO, AR_EV, AR_H, AR_HAMMER, AR_HAND, AR_HIGH, AR_HJ_FLY, AR_HJ_RUN, AR_HM_X, AR_HM_Y, AR_LJ_HIGH, AR_LONG, AR_OPEN, AR_PH, AR_PV_BEND, AR_PV_LOCK, AR_PV_PLANT, AR_SPRINT, AR_VAULT, AR_W,
  arEvent, arEventPoints, arGoldHalf, arLight, arMark, arOnGold, arToLine, arTries, rounderScore, type ArState,
} from "./allrounder";
import { arFit, type ArPicture, clamp, smooth } from "./allrounder.picture";

const TXT = "#EEF2FF"; // design-lint-ignore: arcade HUD art
const SOFT = "#d5e0f7"; // design-lint-ignore: arcade HUD art
const DIM = "#93a4cf"; // design-lint-ignore: arcade HUD art
const GOLD = "#E2C07A"; // design-lint-ignore: arcade HUD art
const BRIGHT = "#F3CF86"; // design-lint-ignore: arcade HUD art
const CYAN = "#22E4FF"; // design-lint-ignore: arcade HUD art
const FONT = "Archivo, system-ui, sans-serif";

/** A meeting won: 120 points and up. */
export const ROUNDER_WIN = 120;
type Ctx = CanvasRenderingContext2D;

/* -------------------------------- The finish's own clock -------------------------------- */
let seen: { key: string; at: number } | null = null;
/** Seconds since the meeting ended (0 while it runs), and whether it was won. A still is drawn with its end already played. */
export function rounderEnd(s: ArState): { t: number; won: boolean } {
  const won = rounderScore(s) >= ROUNDER_WIN;
  if (!s.ended) return { t: 0, won };
  if (still) return { t: 2.4, won };
  const key = `${s.seed}:${s.endTick}:${s.hash}`;
  const now = performance.now();
  if (seen?.key !== key) seen = { key, at: now };
  return { t: (now - seen.at) / 1000, won };
}
let still = false;
/** Draws with the finish held at its last picture. */
export function asStill(draw: () => void): void {
  still = true;
  try {
    draw();
  } finally {
    still = false;
  }
}

/* -------------------------------------- Drawing -------------------------------------- */
interface Say {
  size: number;
  colour?: string;
  weight?: number;
  wide?: boolean;
  align?: CanvasTextAlign;
  max?: number;
  shadow?: number;
}
function font(c: Ctx, size: number, weight: number, wide: boolean): void {
  c.font = `${weight} ${size}px ${FONT}`;
  if ("fontStretch" in c) (c as unknown as { fontStretch: string }).fontStretch = wide ? "expanded" : "normal";
}
/** Words, shrunk to fit `max` (10 px at least), never cut. Gives their width. */
function say(c: Ctx, text: string, x: number, y: number, o: Say): number {
  let size = o.size;
  font(c, size, o.weight ?? 700, !!o.wide);
  if (o.max) while (size > 10 && c.measureText(text).width > o.max) font(c, --size, o.weight ?? 700, !!o.wide);
  c.textAlign = o.align ?? "left";
  c.textBaseline = "alphabetic";
  if (o.shadow) {
    c.shadowColor = "rgba(2,4,14,.75)"; // design-lint-ignore: arcade HUD art
    c.shadowBlur = o.shadow;
    c.shadowOffsetY = 1;
  }
  c.fillStyle = o.colour ?? TXT;
  c.fillText(text, x, y);
  c.shadowColor = "transparent";
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  return c.measureText(text).width;
}
function pill(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, edge: string, line = 1): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = line;
  c.stroke();
}
function circle(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
}
function arc(c: Ctx, x: number, y: number, r: number, a: number, b: number, w: number, colour: string, alpha = 1): void {
  c.beginPath();
  c.arc(x, y, r, Math.min(a, b), Math.max(a, b));
  c.lineWidth = w;
  c.strokeStyle = colour;
  c.globalAlpha = alpha;
  c.stroke();
  c.globalAlpha = 1;
}

/** The signed drawings' icons on a 24 grid: lines, dashed lines, solid circles. */
type Icon = readonly { d: string; dash?: readonly number[]; fill?: boolean; a?: number }[];
const dot = (x: number, y: number, r: number): { d: string; fill: boolean } => ({ d: `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, fill: true });
/** By event id. */
export const AR_ICONS: readonly Icon[] = [
  [{ d: "M4 6l5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6" }],
  [{ d: "M2 19h6" }, { d: "M8 17C10 6 17 6 20 15", dash: [2.2, 3] }, { d: "M13 20c2-2 7-2 9 0" }],
  [{ d: "M4 21V9M20 21V9M4 12h16" }, { d: "M7 8.5C9 3 14 3 17 8" }],
  [dot(17, 17, 4.2), { d: "M14 14L7.5 7.5M4 9.5L9.5 4z" }],
  [{ d: "M5 21C9 17 9 11 6 5" }, { d: "M12 4h10M21 4v17" }, dot(8.5, 4, 1.7)],
];
const THUMBS: readonly Icon[] = [
  [dot(12, 12, 3.4), { d: "M12 4.5a7.5 7.5 0 0 1 7.5 7.5M12 19.5A7.5 7.5 0 0 1 4.5 12" }],
  [dot(12, 12, 3.4), { d: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", a: 0.35 }, { d: "M12 4a8 8 0 0 1 6.9 12" }],
  [{ d: "M19 21C19 13 15 7 6 5", a: 0.6 }, { d: "M9 2.5L5 5l3 4" }, dot(18, 14.5, 3.4)],
  [{ d: "M19.5 9A8 8 0 1 0 20 13" }, { d: "M20.5 4.5V9.5H15.5" }, dot(12, 20, 3)],
  [dot(12, 6, 3.4), { d: "M12 11v10M8 17l4 4 4-4" }],
];
const paths = new Map<string, Path2D>();
function icon(c: Ctx, list: Icon, x: number, y: number, size: number, colour: string): void {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  c.lineWidth = 2;
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = colour;
  for (const q of list) {
    let p = paths.get(q.d);
    if (!p) paths.set(q.d, (p = new Path2D(q.d)));
    c.globalAlpha = q.a ?? 1;
    c.setLineDash(q.dash ? [...q.dash] : []);
    if (q.fill) c.fill(p);
    else c.stroke(p);
  }
  c.restore();
}

/** The thumb itself. */
function thumb(c: Ctx, x: number, y: number, r = 25, alpha = 1): void {
  c.globalAlpha = alpha;
  circle(c, x, y, r);
  c.fillStyle = "rgba(255,255,255,.2)"; // design-lint-ignore: arcade HUD art
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = "#fff"; // design-lint-ignore: arcade HUD art
  c.stroke();
  circle(c, x, y, r * 0.42);
  c.fillStyle = "#fff"; // design-lint-ignore: arcade HUD art
  c.fill();
  c.globalAlpha = 1;
}

/* --------------------------------------- Words --------------------------------------- */
const NAMES = ["Sprint", "Long jump", "High jump", "Hammer", "Pole vault"] as const;
/** What to do, on the way to each event: one line for the verb, one for how. */
const HOW = [
  ["Tap", "Tap as each light meets your boot"],
  ["Hold", "Hold on the gold, then let go on the red line"],
  ["Slide", "Slide with the light, right over the bar"],
  ["Circle", "Lead the ball round, let go in the gold"],
  ["Pull", "Up sets the bar. Pull down at the box, let go as the pole springs"],
] as const;
const TRY = ["", "Jump", "Jump", "Throw", "Vault"] as const;
const cm = (v: number): string => (v >= 100 ? `${(v / 100).toFixed(2)} m` : `${v} cm`);

/** The last thing of these kinds to happen, and how long ago. */
function last(s: ArState, ...kinds: number[]): { k: number; n: number; ago: number } | null {
  for (let i = s.ev.length - 1; i >= 0; i--) if (kinds.includes(s.ev[i]!.k)) return { k: s.ev[i]!.k, n: s.ev[i]!.n, ago: s.tick - s.ev[i]!.t };
  return null;
}
/** The verb on the pill, for the moment he is in. */
function verb(s: ArState): string {
  const ev = arEvent(s);
  if (ev === AR_SPRINT) return s.act === AR_DO.set && s.k < s.deal.gun ? "Wait for the gun" : "Tap";
  if (ev === AR_LONG) {
    if (s.act !== AR_DO.run) return "";
    if (s.k <= s.deal.runs[s.no]!) return arOnGold(s.deal.golds[s.no]!, s.k) ? "Hold" : "Let go";
    return s.d && s.ang ? "Let go on the red" : "Hold, then let go";
  }
  if (ev === AR_HIGH) return s.act === AR_DO.set || s.on ? "Slide" : "Touch the light";
  if (ev === AR_HAMMER) return s.act !== AR_DO.spin ? "" : s.turned > 2.4 * 65536 ? "Let go in the gold" : "Circle";
  if (s.act === AR_DO.bend) return "Hold, then let go";
  if (s.act === AR_DO.fly) return "";
  return s.k < s.box - AR_PV_LOCK ? "Slide up to raise the bar" : "Pull down at the box";
}
/** The figure at the top left, its unit, and up to two lines under it. */
function figure(s: ArState): { n: string; unit: string; lines: string[] } {
  const ev = arEvent(s);
  const tries = `${TRY[ev]} ${s.no + 1} of ${arTries(ev)}`;
  if (ev === AR_SPRINT) {
    const t = Math.max(0, s.k - s.deal.gun);
    const hit = last(s, AR_EV.step, AR_EV.missed, AR_EV.trip);
    const word = s.act === AR_DO.set ? (s.false_ ? "Too soon. Held in the blocks" : "On your marks") : !hit ? "Away" : hit.k === AR_EV.trip ? "Tripped. One tap a stride" : hit.k === AR_EV.missed ? "Missed a stride" : hit.n >= 1400 ? `In step, ${Math.max(1, s.run)}` : hit.n & 1 ? "A little late" : "A little early";
    return { n: (s.act === AR_DO.set && !s.false_ ? 0 : t / 60).toFixed(2), unit: "s", lines: [`${Math.min(100, Math.floor(s.dist / 100_000))} m`, word] };
  }
  if (ev === AR_LONG) {
    const w = s.deal.wind;
    const wind = w > 0 ? `Tailwind ${(w / 10).toFixed(1)}` : w < 0 ? `Headwind ${(-w / 10).toFixed(1)}` : "No wind";
    if (s.act === AR_DO.run && s.k <= s.deal.runs[s.no]!) return { n: String(Math.max(0, Math.ceil(arToLine(s, s.k) / 100))), unit: "m", lines: ["to the board", tries] };
    return { n: String(Math.round(s.ang / 100)), unit: "°", lines: [tries, wind] };
  }
  if (ev === AR_HIGH) return { n: (s.bar / 100).toFixed(2), unit: "m", lines: [tries] };
  if (ev === AR_HAMMER) {
    const turns = Math.trunc(s.turned / 65536);
    const pull = !s.d ? "" : s.lead < 0 ? "Get ahead of the ball" : s.lead > 110 ? "Too far ahead" : s.lead >= 50 ? "Pulling hard" : "Further ahead";
    return { n: String(turns), unit: turns === 1 ? "turn" : "turns", lines: pull ? [tries, pull] : [tries] };
  }
  const left = (s.box - s.k) * 0.12;
  return { n: (s.bar / 100).toFixed(2), unit: "m", lines: s.act === AR_DO.run && left > 0 ? [tries, `${Math.ceil(left)} m to the box`] : [tries] };
}
/** How a try went: the big word and the line under it. */
function result(s: ArState): { big: string; line: string } {
  const ev = arEvent(s);
  const points = arEventPoints(s, ev);
  const pts = `${points} ${points === 1 ? "point" : "points"}`;
  if (s.ok) return { big: arMark(ev, s.mark), line: pts };
  const e = last(s, AR_EV.foul, AR_EV.through, AR_EV.down, AR_EV.net, AR_EV.dizzy, AR_EV.flung);
  if (!e) return { big: "No mark", line: pts };
  const jump = ev === AR_LONG;
  return e.k === AR_EV.foul ? { big: "Foul", line: `${e.n} cm over the line` }
    : e.k === AR_EV.through ? { big: jump ? "No jump" : "No plant", line: jump ? "Straight through the sand" : "He ran out of runway" }
    : e.k === AR_EV.down ? { big: "Bar down", line: `${cm(e.n)} short` }
    : e.k === AR_EV.net ? { big: "In the cage", line: e.n ? "Let go too late" : "Let go too soon" }
    : e.k === AR_EV.dizzy ? { big: "Dizzy", line: "Let go sooner" }
    : { big: "Flung back", line: "He held on too long" };
}

/* ------------------------------------- The controls ------------------------------------- */
const AT_X = 195;
const AT_Y = 503;
function control(c: Ctx, s: ArState, p: ArPicture): void {
  const ev = arEvent(s);
  if (ev === AR_SPRINT) {
    // The outer ring closes on the gold one as the boot comes down.
    const going = s.act === AR_DO.run;
    const to = going ? s.beatT - s.k : 0;
    const gap = going ? s.deal.gaps[s.beat]! : 1;
    const near = going ? clamp(to / gap) : 1;
    const hit = last(s, AR_EV.step);
    const good = hit && hit.ago < 9 ? hit.n >= 1400 : null;
    const pop = hit && hit.ago < 9 ? 1 - hit.ago / 9 : 0;
    arc(c, AT_X, AT_Y, 38, 0, Math.PI * 2, 3 + 3 * pop, good === false ? DIM : BRIGHT);
    arc(c, AT_X, AT_Y, 38 + (going ? 30 * near : 14), 0, Math.PI * 2, 3, BRIGHT, going ? 0.25 + 0.6 * (1 - near) : 0.4);
    thumb(c, AT_X, AT_Y, s.d ? 23 : 25);
  } else if (ev === AR_LONG) {
    arc(c, AT_X, AT_Y, 42, 0, Math.PI * 2, 7, "#fff", 0.22); // design-lint-ignore: arcade HUD art
    const top = -Math.PI / 2;
    c.lineCap = "round";
    if (s.act === AR_DO.run && s.k <= s.deal.runs[s.no]!) {
      const k = clamp(s.v / 1000);
      if (k > 0.01) arc(c, AT_X, AT_Y, 42, top, top + Math.PI * 2 * k, 7, BRIGHT);
    } else {
      // How high he goes, all the way round for the steepest; the notch is the best for this wind.
      const a = (v: number) => top + (Math.PI * 2 * v) / AR_LJ_HIGH;
      if (s.ang) arc(c, AT_X, AT_Y, 42, top, a(s.ang), 7, BRIGHT);
      c.lineCap = "butt";
      arc(c, AT_X, AT_Y, 42, a(s.deal.best) - 0.09, a(s.deal.best) + 0.09, 15, CYAN);
    }
    c.lineCap = "butt";
    thumb(c, AT_X, AT_Y, s.d ? 23 : 25);
  } else if (ev === AR_HIGH) {
    highControl(c, s);
  } else if (ev === AR_HAMMER) {
    if (s.act !== AR_DO.spin) return;
    const turn = (Math.PI * 2) / 65536;
    const dir = s.deal.dir;
    const th = s.th * turn;
    const r = 56;
    arc(c, AR_HM_X, AR_HM_Y, r, 0, Math.PI * 2, 8, "#fff", 0.2); // design-lint-ignore: arcade HUD art
    // Where the thumb pulls hardest: a third of the way round ahead of the ball.
    const deg = Math.PI / 180;
    arc(c, AR_HM_X, AR_HM_Y, r, th + dir * 20 * deg, th + dir * 120 * deg, 8, CYAN, 0.28);
    arc(c, AR_HM_X, AR_HM_Y, r, th + dir * 55 * deg, th + dir * 95 * deg, 8, CYAN, 0.95);
    const half = arGoldHalf(s) * turn;
    arc(c, AR_HM_X, AR_HM_Y, r + 11, s.deal.gold * turn - half, s.deal.gold * turn + half, 7, BRIGHT);
    // The ball.
    circle(c, AR_HM_X + r * Math.cos(th), AR_HM_Y + r * Math.sin(th), 9);
    c.fillStyle = "#eafcff"; // design-lint-ignore: arcade HUD art
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = CYAN;
    c.stroke();
    if (s.d) {
      const a = Math.atan2(s.y - AR_HM_Y, s.x - AR_HM_X);
      thumb(c, AR_HM_X + r * Math.cos(a), AR_HM_Y + r * Math.sin(a), 22);
    } else {
      const a = th + dir * 75 * deg;
      thumb(c, AR_HM_X + r * Math.cos(a), AR_HM_Y + r * Math.sin(a), 22, 0.45 + 0.25 * Math.sin(s.tick * 0.14));
    }
  } else vaultControl(c, s);
  void p;
}

/** The light to follow: its way still to go, where it is now, and how far off it the thumb is. */
function highControl(c: Ctx, s: ArState): void {
  if (!s.path.length) return;
  const k = s.act === AR_DO.set ? 0 : s.ak;
  const spot = (t: number) => {
    const l = arLight(s, t);
    return [l.x / 16, l.y / 16] as const;
  };
  // Over the bar there is no ground to paint the way on.
  for (let t = Math.max(k + 4, AR_HJ_RUN + 4); t < AR_HJ_RUN + AR_HJ_FLY; t += 5) {
    const [x, y] = spot(t);
    circle(c, x, y, 2.6);
    c.fillStyle = CYAN;
    c.globalAlpha = 0.85;
    c.fill();
  }
  c.globalAlpha = 1;
  const [x, y] = spot(k);
  const near = s.lv.near;
  const off = s.on && s.d ? s.err / 16 : 99;
  const good = off <= near + 4;
  const g = c.createRadialGradient(x, y, 4, x, y, 44);
  g.addColorStop(0, good ? "rgba(255,214,130,.55)" : "rgba(34,228,255,.42)"); // design-lint-ignore: arcade HUD art
  g.addColorStop(1, "rgba(34,228,255,0)"); // design-lint-ignore: arcade HUD art
  c.fillStyle = g;
  c.fillRect(x - 44, y - 44, 88, 88);
  arc(c, x, y, k > AR_HJ_RUN ? 25 : 31, 0, Math.PI * 2, 4, good ? BRIGHT : CYAN);
  if (s.on && s.d) thumb(c, s.x + s.ox / 16, s.y + s.oy / 16, k > AR_HJ_RUN ? 18 : 24, k > AR_HJ_RUN ? 0.8 : 1);
  else thumb(c, x, y, 24, 0.5 + 0.3 * Math.sin(s.tick * 0.16));
}

const PV_X = 330;
const PV_TOP = 404;
const PV_LONG = AR_PV_PLANT + AR_PV_BEND;
function vaultControl(c: Ctx, s: ArState): void {
  if (s.act === AR_DO.fly) return;
  const track = (a: number, b: number, colour: string, alpha: number) => {
    c.globalAlpha = alpha;
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(PV_X - 6, PV_TOP + a, 12, Math.max(12, b - a), 6);
    c.fill();
    c.globalAlpha = 1;
  };
  const closing = (y: number, left: number, from: number) => {
    if (left < -4 || left > from) return;
    const f = clamp(left / from);
    arc(c, PV_X, y, 30 + 28 * f, 0, Math.PI * 2, 4, left <= 2 ? BRIGHT : CYAN, 1 - 0.55 * f);
  };
  if (s.act === AR_DO.run && s.k < s.box - AR_PV_LOCK) {
    // Setting the bar: the track is its whole range, the dot where it stands.
    track(0, PV_LONG, "#fff", 0.24); // design-lint-ignore: arcade HUD art
    const f = clamp((s.bar - 400) / 220);
    const y = PV_TOP + PV_LONG * (1 - f);
    track(y - PV_TOP, PV_LONG, BRIGHT, 1);
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(PV_X - 7, y + d * 33);
      c.lineTo(PV_X, y + d * 41);
      c.lineTo(PV_X + 7, y + d * 33);
      c.lineWidth = 3;
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = "#fff"; // design-lint-ignore: arcade HUD art
      c.stroke();
    }
    thumb(c, PV_X, y, 25, s.d ? 1 : 0.55 + 0.25 * Math.sin(s.tick * 0.14));
    return;
  }
  track(0, PV_LONG, "#fff", 0.24); // design-lint-ignore: arcade HUD art
  if (s.act === AR_DO.run) {
    const down = s.d && s.yRef >= 0 ? clamp(s.y - s.yRef, 0, AR_PV_PLANT) : 0;
    track(0, down, BRIGHT, 1);
    // The plant: this far down, as the ring closes.
    c.fillStyle = CYAN;
    c.fillRect(PV_X - 15, PV_TOP + AR_PV_PLANT - 2, 30, 4);
    closing(PV_TOP + down, s.box - s.k, 40);
    thumb(c, PV_X, PV_TOP + down, 25);
    return;
  }
  const down = AR_PV_PLANT + (AR_PV_BEND * s.depth) / 1000;
  track(0, down, BRIGHT, 1);
  closing(PV_TOP + down, s.deal.stiff - s.ak, s.deal.stiff);
  thumb(c, PV_X, PV_TOP + down, 25);
}

/* -------------------------------------- The whole -------------------------------------- */
/** Everything over the picture. `p` is the picture it goes with. */
export function drawRounderHud(ctx: Ctx, s: ArState, size: CanvasSize, p: ArPicture): void {
  const { k, x } = arFit(size);
  const W = AR_W;
  const H = size.height / k;
  const ev = arEvent(s);
  const { won } = rounderEnd(s);
  ctx.save();
  // The top is hung from the top of the screen, all at the drawings' own size.
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, 240 * k);
  shade.addColorStop(0, "rgba(4,7,18,.84)"); // design-lint-ignore: arcade HUD art
  shade.addColorStop(0.42, "rgba(4,7,18,.58)"); // design-lint-ignore: arcade HUD art
  shade.addColorStop(1, "rgba(4,7,18,0)"); // design-lint-ignore: arcade HUD art
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size.width, 240 * k);
  ctx.translate(x, 0);
  ctx.scale(k, k);
  const w = (W - 24 - 24) / 5;
  for (let i = 0; i < 5; i++) {
    const id = s.deal.order[i]!;
    const now = i === s.at && !s.ended && !(s.ph === AR_PH.hand && s.k < AR_HAND - 66) && s.pts[id]! < 0;
    const done = s.pts[id]! >= 0;
    const cx = 12 + i * (w + 6);
    pill(ctx, cx, 12, w, 46, 8, now ? "rgba(20,18,12,.72)" : "rgba(6,10,26,.62)", now ? GOLD : "rgba(160,190,255,.2)", now ? 2 : 1); // design-lint-ignore: arcade HUD art
    if (p.mode === "end") {
      icon(ctx, AR_ICONS[id]!, cx + w / 2, 35, 26, s.best[id]! >= 0 ? GOLD : DIM);
    } else if (done) {
      icon(ctx, AR_ICONS[id]!, cx + w / 2, 25, 19, DIM);
      say(ctx, String(s.pts[id]), cx + w / 2, 52, { size: 15, weight: 800, wide: true, align: "center" });
    } else icon(ctx, AR_ICONS[id]!, cx + w / 2, 35, now ? 26 : 20, now ? GOLD : DIM);
  }
  if (p.mode === "play") {
    const f = figure(s);
    const wide = say(ctx, f.n, 14, 106, { size: 40, weight: 900, wide: true, shadow: 10 });
    say(ctx, f.unit, 14 + wide + (f.unit === "°" ? 0 : 3), 106, { size: f.unit === "°" ? 40 : 20, weight: 800, wide: true, shadow: 10 });
    f.lines.forEach((l, i) => say(ctx, l, 14, 129 + i * 18, { size: 14, weight: 700, colour: SOFT, shadow: 8, max: 230 }));
  }
  ctx.restore();

  // The foot is the thumb's own world.
  ctx.translate(x, (H - AR_H) * k);
  ctx.scale(k, k);
  if (p.mode === "play") {
    control(ctx, s, p);
    hint(ctx, ev, verb(s));
    moment(ctx, s);
  } else if (p.mode === "lead") {
    const a = footDark(s, p);
    foot(ctx, 220, a);
    ctx.globalAlpha = a;
    say(ctx, NAMES[ev]!, W / 2, 522, { size: 46, weight: 900, wide: true, align: "center", shadow: 14, max: 360 });
    const how = HOW[ev]!;
    two(ctx, how[1], W / 2, 549);
    ctx.globalAlpha = 1;
    hint(ctx, ev, how[0], a);
  } else if (p.mode === "payoff") {
    const r = result(s);
    const k0 = s.ph === AR_PH.show ? s.k : 99;
    const a = footDark(s, p);
    foot(ctx, 200, a);
    ctx.globalAlpha = a;
    const grow = 1 + 0.16 * (1 - smooth(2, 14, k0));
    ctx.translate(W / 2, 570);
    ctx.scale(grow, grow);
    say(ctx, r.big, 0, 0, { size: 52, weight: 900, wide: true, align: "center", shadow: 16, max: 350, colour: s.ok ? TXT : "#ffd0d6" }); // design-lint-ignore: arcade HUD art
    say(ctx, r.line, 0, 32, { size: 18, weight: 700, align: "center", shadow: 10, max: 340, wide: true });
    ctx.globalAlpha = 1;
  } else {
    const a = footDark(s, p);
    foot(ctx, 240, a);
    ctx.globalAlpha = a;
    let marks = 0;
    for (const best of s.best) if (best >= 0) marks++;
    say(ctx, `${marks} of 5 marked`, W / 2, 568, { size: 38, weight: 900, wide: true, align: "center", shadow: 20, colour: won ? BRIGHT : TXT });
    const v = s.best[AR_VAULT]!;
    say(ctx, s.ended === 2 ? "Time is up" : v >= 0 ? `${arMark(AR_VAULT, v)} in the pole vault` : "No height in the pole vault", W / 2, 606, { size: 18, weight: 700, align: "center", shadow: 10, max: 350 });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/** How far in the big words at the foot are, and the dark under them (0 to 1). */
function footDark(s: ArState, p: ArPicture): number {
  if (p.mode === "play") return 0;
  if (p.mode === "lead") {
    const first = s.ph === AR_PH.open;
    return smooth(0, 9, first ? s.k : s.k - (AR_HAND - 66)) * smooth(0, 9, (first ? AR_OPEN : AR_HAND) - s.k);
  }
  if (p.mode === "payoff") return smooth(2, 10, s.ph === AR_PH.show ? s.k : 99) * (s.ph === AR_PH.hand ? smooth(0, 8, AR_HAND - 66 - s.k) : 1);
  return smooth(0.15, 0.6, rounderEnd(s).t);
}
/**
 * The strip between the play canvas and the screen's end (ActionEdge), when there is one: `scene` lays the ground that runs on into
 * it, `gap` being its height in the stage's own px; the dark under the big words, or the thumb's own marks, go on over that.
 */
export function rounderStrip(ctx: Ctx, s: ArState, size: CanvasSize, p: ArPicture, scene: (strip: Ctx, gap: number) => void): void {
  const strip = ctx.canvas ? actionEdges.get(ctx.canvas) : undefined;
  if (!strip?.canvas.width) return;
  const { width, height } = strip.canvas;
  strip.save();
  strip.setTransform(1, 0, 0, 1, 0, 0);
  scene(strip, (height * size.width) / width);
  strip.setTransform(1, 0, 0, 1, 0, 0);
  const a = footDark(s, p);
  if (a > 0) {
    strip.fillStyle = `rgba(4,7,18,${(FOOT_DARK * a).toFixed(3)})`; // design-lint-ignore: arcade HUD art
    strip.fillRect(0, 0, width, height);
  } else {
    // A thumb mark low on the stage isn't cut at its edge.
    const k = width / size.width;
    strip.setTransform(k, 0, 0, k, 0, -size.height * k);
    drawRounderHud(strip, s, size, p);
  }
  strip.restore();
}
const FOOT_DARK = 0.78;
/** A dark foot under big words. */
function foot(c: Ctx, h: number, a: number): void {
  const g = c.createLinearGradient(0, AR_H - h, 0, AR_H);
  g.addColorStop(0, "rgba(4,7,18,0)"); // design-lint-ignore: arcade HUD art
  g.addColorStop(1, `rgba(4,7,18,${(FOOT_DARK * a).toFixed(3)})`); // design-lint-ignore: arcade HUD art
  c.fillStyle = g;
  c.fillRect(-400, AR_H - h, AR_W + 800, h + 2);
}
/** A line that takes two rows when one is too long. */
function two(c: Ctx, text: string, x: number, y: number): void {
  font(c, 15, 700, false);
  if (c.measureText(text).width <= 360) {
    say(c, text, x, y, { size: 15, align: "center", shadow: 8, colour: SOFT });
    return;
  }
  const words = text.split(" ");
  let cut = 1;
  let best = 1e9;
  for (let i = 1; i < words.length; i++) {
    const wide = Math.max(c.measureText(words.slice(0, i).join(" ")).width, c.measureText(words.slice(i).join(" ")).width);
    if (wide < best) [best, cut] = [wide, i];
  }
  say(c, words.slice(0, cut).join(" "), x, y - 9 + 3, { size: 15, align: "center", shadow: 8, colour: SOFT, max: 366 });
  say(c, words.slice(cut).join(" "), x, y + 9 + 3, { size: 15, align: "center", shadow: 8, colour: SOFT, max: 366 });
}
function hint(c: Ctx, ev: number, text: string, a = 1): void {
  if (!text) return;
  c.globalAlpha = a;
  font(c, 17, 800, false);
  const w = c.measureText(text).width + 28 + 10 + 34;
  const x = AT_X - w / 2;
  pill(c, x, 574, w, 44, 22, "rgba(6,10,26,.7)", "rgba(160,190,255,.24)"); // design-lint-ignore: arcade HUD art
  icon(c, THUMBS[ev]!, x + 17 + 11, 596, 25, TXT);
  say(c, text, x + 17 + 28 + 7, 602, { size: 17, weight: 800 });
  c.globalAlpha = 1;
}
/** One word as something is done well or badly, over the thumb. */
function moment(c: Ctx, s: ArState): void {
  const ev = arEvent(s);
  const e = ev === AR_SPRINT ? last(s, AR_EV.gun, AR_EV.falseStart) : last(s, AR_EV.leap, AR_EV.plant, AR_EV.spring);
  if (!e || e.ago > 34) return;
  const word = e.k === AR_EV.gun ? "Go" : e.k === AR_EV.falseStart ? "Too soon" : ev === AR_HIGH ? "" : e.n >= 990 ? "Perfect" : e.n >= 800 ? "Good" : e.n >= 400 ? "A little off" : "Scrappy";
  if (!word) return;
  const y = ev === AR_VAULT ? 372 : 424;
  c.globalAlpha = 1 - smooth(20, 34, e.ago);
  say(c, word, ev === AR_VAULT ? PV_X - 12 : AT_X, y - 14 * smooth(0, 30, e.ago), { size: 26, weight: 900, wide: true, align: "center", shadow: 12, colour: e.n >= 990 || e.k === AR_EV.gun ? BRIGHT : TXT, max: 130 });
  c.globalAlpha = 1;
}

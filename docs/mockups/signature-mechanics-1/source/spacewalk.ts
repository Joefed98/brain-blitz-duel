/**
 * Spacewalk: moving convoy routes. Today's frames are the live renderer (cross.renderer, crossRev 17: rideable
 * freighters, docking bays) on bot runs. The new frames draw the same run and add, from the sim's own lane maths
 * (crossBlocked's block positions):
 *   - every cargo convoy's route lit ahead of its nose (chevrons) and its boarding rail (rideable = flat deck + rail)
 *   - route switches: a lit lane-change path ahead of a convoy, and the convoy taking it
 *   - transfer windows: where two convoys overlap in neighbouring lanes, a bridge shows the hop is safe
 * Hostile ships keep today's capsule silhouette, so cargo and danger never share a shape.
 *
 * Sizes: drawDock fits the world to the stage's width (scale = w / 390, world height h / scale), so every overlay is
 * written in design coordinates (390 wide, DH tall) inside kit's design(); the rows come from drawDock's own rowY.
 * Text is never under 11 design px (10.6 px on a 375-wide phone).
 */
import { artFor, botRun, type Run } from "./today";
import { type Canvas, type Ctx, design, finishArena, phone, W, glow, noGlow, lerp, clamp, ease } from "./kit";

const NAME = "Spacewalk";
/** The design height of the frame being drawn (792 on a 390 × 844 phone, 640 on 375 × 667). */
let DH = 792;
/** drawDock's row pitch and row centres (row 1 = the first ship lane above the start deck). */
const pitch = () => (DH - 164) / 12;
const laneY = (lane: number) => DH - 60 - (lane - 0.5) * pitch();
/** The bottom of the design frame, for the copies taken off the canvas (canvas px per design px). */
const pxPer = (ctx: Ctx) => ctx.getTransform().a;
const CYAN = "#3DFFE0";

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((3600 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};
const mod = (v: number, m: number) => ((v % m) + m) % m;

interface Block {
  lane: number;
  x: number;
  w: number;
  dir: number;
  /** The bay this ship delivers to (0…4): drawn on its cab and on the bay. */
  bay: number;
}
/** The convoys (platform lanes, kind 4) on screen for a state: x and width in px. */
function convoys(s: any): Block[] {
  const course = s.courses[Math.min(s.crossings, s.courses.length - 1)];
  if (!course) return [];
  const rel = s.tick - s.crossStart;
  const out: Block[] = [];
  course.lanes.forEach((l: any, i: number) => {
    if (l.kind !== 4) return;
    const period = l.period / 256;
    (l.offsets ?? [0]).forEach((off: number, j: number) => {
      const raw = (l.phase + off + l.dir * l.speed * rel) / 256;
      for (let k = Math.ceil((-10 - l.blockW / 256 - raw) / period); raw + k * period <= W + 10; k++)
        out.push({ lane: i + 1, x: raw + k * period, w: l.blockW / 256, dir: l.dir, bay: mod(i * 3 + j * 2 + k, 5) });
    });
  });
  return out;
}

function pixText(ctx: Ctx, text: string, x: number, y: number, col: string, size = 11, align: CanvasTextAlign = "center", alpha = 1) {
  size = Math.max(11, size);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px 'Press Start 2P'`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#06080F";
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = col;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function chevrons(ctx: Ctx, x: number, y: number, dir: number, n: number, t: number) {
  for (let i = 0; i < n; i++) {
    const cx = x + dir * (10 + i * 13);
    const a = (0.95 - i * 0.25) * (0.75 + 0.25 * Math.sin(t * 6 - i));
    ctx.globalAlpha = Math.max(0.1, a);
    ctx.fillStyle = CYAN;
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(cx - dir * k * 2, y - 8 + k * 2, 3, 3);
      ctx.fillRect(cx - dir * k * 2, y + 6 - k * 2, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
}

/** Rideable cargo: the boarding rail along the deck and the lit route ahead of the nose. */
function cargoMarks(ctx: Ctx, b: Block, t: number) {
  const y = laneY(b.lane);
  ctx.save();
  ctx.fillStyle = CYAN;
  glow(ctx, CYAN, 6);
  ctx.fillRect(b.x + 3, y - 23, b.w - 6, 2);
  for (let x = b.x + 6; x < b.x + b.w - 4; x += 18) ctx.fillRect(x, y - 23, 2, 5);
  noGlow(ctx);
  ctx.restore();
  chevrons(ctx, b.dir > 0 ? b.x + b.w : b.x, y, b.dir, 3, t);
  const cab = b.dir > 0 ? b.x + b.w - 12 : b.x + 12;
  if (cab > 8 && cab < W - 8) plate(ctx, cab, y - 31, b.bay);
}

export const BAY_X = [48, 121.5, 195, 268.5, 342];
export const BAY_TINT = ["#3DFFE0", "#FF4FD8", "#FF9A3D", "#B98CFF", "#EEF2FF"];
/** The delivery plate: the bay's number in its tint, on a ship's cab or over a bay. */
function plate(ctx: Ctx, x: number, y: number, bay: number, big = false) {
  const s = big ? 22 : 18;
  ctx.save();
  ctx.fillStyle = "#06080F";
  ctx.fillRect(x - s / 2 - 2, y - s / 2 - 2, s + 4, s + 4);
  ctx.fillStyle = BAY_TINT[bay]!;
  ctx.fillRect(x - s / 2, y - s / 2, s, s);
  ctx.fillStyle = "#06080F";
  ctx.font = `${big ? 13 : 11}px 'Press Start 2P'`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(bay + 1), x + 0.5, y + 1);
  ctx.restore();
}
function bayPlates(ctx: Ctx) {
  BAY_X.forEach((x, i) => plate(ctx, x, 106, i, true));
}
/** Today's bottom bar keeps FAST AT and PAR; the no-stop streak is cut, its place taken by deliveries and transfers. */
function bottomBar(ctx: Ctx, delivered: number, transfers: number) {
  const src = (ctx as any).canvas;
  const m = pxPer(ctx);
  const b = DH - 792;
  for (const [y, h] of [[740 + b, 21], [767 + b, 23]] as const) for (let x = 200; x < 390; x += 40) ctx.drawImage(src, 150 * m, y * m, 40 * m, h * m, x, y, 40, h);
  pixText(ctx, `DELIVERED ${delivered}`, 380, 751 + b, "#FFFFFF", 11, "right");
  pixText(ctx, `TRANSFERS ${transfers}`, 380, 779 + b, CYAN, 11, "right");
}

/** A route switch ahead of a convoy: a dashed lane-change path to the lane above and a beacon where it turns. */
function switchPath(ctx: Ctx, b: Block, at: number, up: number, t: number) {
  const y0 = laneY(b.lane), y1 = laneY(b.lane + up);
  const len = 90;
  ctx.save();
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -t * 30 * b.dir;
  glow(ctx, CYAN, 8);
  ctx.beginPath();
  ctx.moveTo(at - b.dir * 40, y0);
  ctx.lineTo(at, y0);
  ctx.bezierCurveTo(at + b.dir * len * 0.5, y0, at + b.dir * len * 0.5, y1, at + b.dir * len, y1);
  ctx.lineTo(at + b.dir * (len + 40), y1);
  ctx.stroke();
  ctx.setLineDash([]);
  // the beacon
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(at, y0 - 26, 4 + Math.sin(t * 8), 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
  pixText(ctx, up > 0 ? "ROUTE UP" : "ROUTE DOWN", clamp(at, 60, 330), y0 - 40, CYAN, 11);
}

/** A transfer window: two convoys overlapping in neighbouring lanes, bridged. */
function transfers(ctx: Ctx, bs: Block[]) {
  for (const a of bs)
    for (const b of bs) {
      if (b.lane !== a.lane + 1) continue;
      const l = Math.max(a.x, b.x), r = Math.min(a.x + a.w, b.x + b.w);
      if (r - l < 34 || l < 6 || r > W - 6) continue;
      const x = (l + r) / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(61,255,224,.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, laneY(a.lane) - 22);
      ctx.lineTo(x, laneY(b.lane) + 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = CYAN;
      ctx.fillRect(x - 5, laneY(a.lane) - pitch() / 2 - 2, 10, 4);
      ctx.restore();
    }
}

/** Copies a convoy's sprite off the frame and draws it along its switch path (k = 0…1), the lane behind it painted over. */
function convoyOnSwitch(ctx: Ctx, b: Block, up: number, k: number) {
  const src = (ctx as any).canvas;
  const m = pxPer(ctx);
  const y0 = laneY(b.lane);
  const sx = Math.max(0, b.x), sw = Math.min(W, b.x + b.w) - sx;
  // paint the lane over where it was: tile an empty stretch of the same lane (between convoys)
  const gapX = b.dir > 0 ? b.x - 60 : b.x + b.w + 10;
  ctx.save();
  for (let x = sx; x < sx + sw; x += 40) ctx.drawImage(src, gapX * m, (y0 - 24) * m, 40 * m, 48 * m, x, y0 - 24, Math.min(40, sx + sw - x), 48);
  const dy = lerp(0, -up * pitch(), ease(k));
  ctx.translate(b.dir * 60 * k, dy);
  ctx.translate(sx + sw / 2, y0);
  ctx.rotate(-up * b.dir * Math.sin(Math.PI * k) * 0.12);
  ctx.drawImage(src, sx * m, (y0 - 24) * m, sw * m, 48 * m, -sw / 2, -24, sw, 48);
  ctx.restore();
}

function hudChip(ctx: Ctx, name: string, value: string) {
  ctx.save();
  ctx.fillStyle = "rgba(5,6,12,.92)";
  ctx.beginPath();
  ctx.roundRect(W - 132, 42, 124, 24, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.3)";
  ctx.stroke();
  ctx.restore();
  pixText(ctx, name, W - 124, 54.5, "#FFFFFF", 8, "left");
  pixText(ctx, value, W - 16, 54.5, CYAN, 10, "right");
}

/** Multiplayer: the rival as a ghost astronaut on the convoy they ride (outline, no collision) with their bay plate over
 * them, and a card: crossing, the bay they are carrying to, deliveries and transfers. */
function rivalMini(ctx: Ctx) {
  const gx = 250, gy = laneY(7);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = "rgba(185,194,218,.35)";
  ctx.fillRect(gx - 12, gy - 18, 24, 34);
  ctx.strokeStyle = "#E6EBF7";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(gx, gy - 8, 7, 0, Math.PI * 2);
  ctx.moveTo(gx - 7, gy + 12);
  ctx.lineTo(gx - 7, gy);
  ctx.lineTo(gx + 7, gy);
  ctx.lineTo(gx + 7, gy + 12);
  ctx.stroke();
  ctx.restore();
  plate(ctx, gx, gy - 30, 3);
  pixText(ctx, "RIVAL", gx + 18, gy - 30, "#E6EBF7", 11, "left");
  const y = DH - 168;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(8, y, 196, 104, 9);
  ctx.fillStyle = "rgba(6,8,18,.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(185,194,218,.55)";
  ctx.stroke();
  ctx.restore();
  pixText(ctx, "RIVAL GHOST", 18, y + 16, "#B9C2DA", 11, "left");
  pixText(ctx, "CROSSING 4", 18, y + 39, "#FFFFFF", 11, "left");
  pixText(ctx, "TO BAY", 18, y + 62, "#D4D6DF", 11, "left");
  plate(ctx, 108, y + 61, 3);
  pixText(ctx, "DEL 3  HOP 2", 18, y + 86, CYAN, 11, "left");
}

/* ------------------------------------------------------------------ frames */

let cache: { run: Run; weak: Run; draw: any } | null = null;
async function runs() {
  if (cache) return cache;
  const run = await botRun("cross", { level: "elite" });
  const weak = await botRun("cross", { level: "weak", seedIndex: 4 });
  cache = { run, weak, draw: (await artFor("cross", run.rev)).draw };
  return cache;
}

const ridingAt = (run: Run, from: number) => {
  const i = run.states.findIndex((s: any, k: number) => k > from && s.riding && s.lane >= 6 && s.lane <= 7);
  return i < 0 ? from : i;
};

export async function today(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const paint = (s: any) => (ctx: Ctx, w: number, h: number) => draw(ctx, s, { width: w, height: h });
  const mid = run.states[700];
  const sig = run.states[ridingAt(run, 300)];
  const win = run.states.at(-1);
  const loss = weak.states.at(-1);
  void sig;
  return [
    phone(NAME, clock(mid.tick), mid.tick / 3600, paint(mid)),
    phone(NAME, clock(sig.tick), sig.tick / 3600, paint(sig)),
    phone(NAME, clock(win.tick), win.tick / 3600, finishArena(paint(win), 1200)),
    phone(NAME, clock(loss.tick), loss.tick / 3600, finishArena(paint(loss), 600)),
  ];
}

function overlay(ctx: Ctx, s: any, t: number, o: { switchOf?: number; switchK?: number; transfers?: number; delivered?: number } = {}) {
  bayPlates(ctx);
  const bs = convoys(s);
  transfers(ctx, bs);
  bs.forEach((b, i) => {
    if (i === o.switchOf && (o.switchK ?? 0) > 0) return;
    cargoMarks(ctx, b, t);
  });
  if (o.switchOf !== undefined) {
    const b = bs[o.switchOf]!;
    if (b) {
      const at = b.dir > 0 ? b.x + b.w + 30 : b.x - 30;
      if ((o.switchK ?? 0) <= 0) switchPath(ctx, b, at, 1, t);
      else convoyOnSwitch(ctx, b, 1, o.switchK!);
    }
  }
  bottomBar(ctx, o.delivered ?? s.crossings, o.transfers ?? 0);
}

/** The convoy (index in convoys()) best placed to show a switch: in lane 6, its nose on screen with room ahead. */
function switchCandidate(s: any): number | undefined {
  const bs = convoys(s);
  const i = bs.findIndex((b) => b.lane === 6 && (b.dir > 0 ? b.x + b.w > 60 && b.x + b.w < 230 : b.x > 160 && b.x < 330));
  return i < 0 ? undefined : i;
}

export async function newFrames(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const mid = run.states[700];
  const sigI = ridingAt(run, 300);
  const sig = run.states[sigI];
  const f = (s: any, o: Parameters<typeof overlay>[3], extra?: (ctx: Ctx) => void, finish?: number) =>
    phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      (finish === undefined ? (c: Ctx) => draw(c, s, { width: w, height: h }) : finishArena((c, ww, hh) => draw(c, s, { width: ww, height: hh }), finish))(ctx, w, h);
      design(ctx, w, h, (c, dh) => {
        DH = dh;
        if (finish === undefined) overlay(c, s, s.tick / 60, o);
        else {
          if (finish < 900) bayPlates(c);
          bottomBar(c, o.delivered ?? 0, o.transfers ?? 0);
        }
        extra?.(c);
      });
    });
  const win = run.states.at(-1);
  const loss = weak.states.at(-1);
  return [
    f(mid, { switchOf: switchCandidate(mid), transfers: 2, delivered: 3 }, (ctx) => rivalMini(ctx)),
    f(sig, { transfers: 1, delivered: 0 }, (ctx) => {
      // the astronaut's hop from his convoy to the one above, through a transfer window
      const x = 39 + sig.col * 26 + (sig.drift ?? 0) / 256;
      const y = laneY(sig.lane);
      ctx.save();
      ctx.strokeStyle = "rgba(226,192,122,.95)";
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.quadraticCurveTo(x + 4, y - pitch() * 0.9, x + 8, y - pitch() + 6);
      ctx.stroke();
      ctx.restore();
      pixText(ctx, "TRANSFER +1", clamp(x + (x < 200 ? 90 : -90), 80, 310), y - pitch() - 30, "#E2C07A", 12);
    }),
    f(win, { delivered: 4, transfers: 6 }, (ctx) => {
      pixText(ctx, "4 OF 5 DELIVERED", W / 2, DH * 0.66 + 16, CYAN, 13);
      pixText(ctx, "6 TRANSFERS", W / 2, DH * 0.66 + 44, "#D4D6DF", 11);
      pixText(ctx, "3 UNDER PAR", W / 2, DH * 0.66 + 66, "#D4D6DF", 11);
    }, 1200),
    f(loss, { delivered: 2, transfers: 1 }, (ctx) => {
      const lane = loss.courses[Math.min(loss.crossings, loss.courses.length - 1)].lanes[loss.lane - 1];
      pixText(ctx, lane?.kind === 4 ? "STEPPED OFF THE CONVOY" : "HIT BY A PATROL SHIP", W / 2, DH * 0.38, "#FFFFFF", 12);
    }, 600),
  ];
}

export async function clip(fps = 15): Promise<Canvas[]> {
  const { run, draw } = await runs();
  const start = 640;
  const frames: Canvas[] = [];
  // the switch: the convoy chosen at the start turns up a lane between 2.5 s and 4.5 s
  const s0 = run.states[start + Math.round(2.5 * 60)];
  const pick = switchCandidate(s0);
  for (let f = 0; f < 8 * fps; f++) {
    const t = f / fps;
    const s = run.states[Math.min(run.states.length - 1, start + Math.round(t * 60))];
    const k = clamp((t - 2.5) / 2, 0, 1);
    frames.push(phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      draw(ctx, s, { width: w, height: h });
      design(ctx, w, h, (ctx, dh) => (DH = dh));
      overlay(ctx, s, t, { switchOf: t < 4.5 ? (t < 2.5 ? switchCandidate(s) : pick) : undefined, switchK: t < 2.5 ? 0 : k, transfers: 2 + Math.floor(t / 3), delivered: 3 });
    }, 1));
  }
  return frames;
}

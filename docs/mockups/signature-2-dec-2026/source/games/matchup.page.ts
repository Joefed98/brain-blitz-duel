/**
 * Gemstone (`matchup`) in the signature-mechanics gallery 2: today (main's renderer, untouched) beside the visible refill
 * queue. Every board here is a real state of a real deal played by a skill-band bot at the live stamp (matchupRev 15);
 * the "new" frames draw that same state through main's renderer, then add the chute above the board: each column's next
 * gems straight from the state's own refill queues (`queues[col][heads[col] + k]`), so what the chute shows is exactly
 * what will fall. The level frames' stones are drawn in (no sim has them yet).
 *
 * Mockups only: nothing here is app code.
 */
import { arrow, ease, glow, JZ, phone, pill, rr, say, type FrameId, type Phone } from "../kit";
import { drawMatchupArt, drawMatchupArtAnimated, drawMatchupGem, gemLayout, matchupStepOffsets } from "@/lib/arcade/matchup.renderer";
import { matchupGoalsMet, matchupKindOfColour, MATCHUP_QUEUE_LEN, type MatchupState } from "@/lib/arcade/matchup";
import { strategyStats } from "@/lib/arcade/strategyFrame.renderer";
import { withHudInWorld } from "@/lib/arcade/hudPlacement";
import { setStrategyImageForShots } from "@/lib/arcade/strategyArt";

type St = MatchupState & { __chute?: number };
type Data = {
  rev: number;
  runTicks: number;
  mid: St;
  rival: St;
  sig: { pre: St; swap: St; fed: number };
  luck: { pre: St; swap: St; fed: number };
  win: St;
  loss: St;
  lv: Record<"easy" | "normal" | "hard" | "expert", St>;
};

/** The phone: 390 × 844 unless the sheet asks for another size (?w=&h=). */
const Q = new URLSearchParams(location.search);
const W = Number(Q.get("w")) || 390;
const H = Number(Q.get("h")) || 844;
/** The world canvas as main's stage sizes it (an 8 px gap under the header and above the screen's foot: 60–836 at 390 × 844). */
const TOP = 60;
const BOTTOM = H - 8;
/** The chute's height: taken from the board's cells (61 → 53 px tall at 390 × 844; their width, and so the gems, unchanged). */
const CHUTE = 78;
const RUN_MS = 90_000;

/** The chest art lives under public/ (the app serves it at /strategy/; this server at /public/strategy/). */
export async function preload(): Promise<void> {
  const img = new Image();
  img.src = "/public/strategy/matchup-chest.webp";
  await img.decode();
  setStrategyImageForShots("matchup-chest", img);
}

/* ------------------------------------------------------------------ header (main's score bug and timer colours) */

const TIMER = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
/** Gemstone's header today: no score bug (the score is the canvas's own pill), the bar in the timer's five steps. */
function header(p: Phone, tick: number): void {
  const remaining = Math.max(0, RUN_MS - (tick / 60) * 1000);
  const span = RUN_MS - 10_000;
  const step = remaining <= 10_000 ? 5 : Math.min(3, Math.floor(((RUN_MS - remaining) * 4) / span)) + 1;
  const bar = p.root.querySelector<HTMLElement>(".hdr .bar i")!;
  bar.style.background = TIMER[step - 1]!;
  p.root.querySelector<HTMLElement>(".hdr .score")!.style.display = "none";
  p.root.querySelector<HTMLElement>(".hdr .track")!.style.display = "none";
  p.setTime(remaining / RUN_MS);
  // The 6 px under the header's art is the arena's backdrop in the app (the canvas runs under the header).
  const strip = document.createElement("div");
  strip.style.cssText = `position:absolute;left:0;top:46px;width:${W}px;height:6px;background:linear-gradient(90deg,#1b1131,#241740 50%,#1b1131)`;
  p.root.querySelector(".hdr")!.prepend(strip);
  // The app's stage keeps an 8 px gap above and below the world (its canvas 60–836); the arena's backdrop shows there.
  p.root.style.background = `linear-gradient(180deg,#1b1131 0,#1d1336 60px,#140f24 ${H - 64}px,#17102a ${H}px)`;
}

/* ------------------------------------------------------------------ scoring (today's and the proposed split) */

const lineOf = (max: number, n: number, full: number) => Math.min(max, Math.floor((max * n) / full));
/**
 * The proposed matchupRev 16 split on Normal (Joe's add-on, 18 Dec 2026): colour goals 65 (full at 5 of 6), chests home
 * 65 (full at 2 of 6, live Normal's own), gems cleared 40 (full at 320), chute gems 30 (full at 60). Overcharge as today (its window's gems count
 * twice towards Gems cleared). The bots behind these states play today's rules, so the figures are illustrations.
 */
function newScore(s: St): number {
  const gems = (s.gemsCleared ?? 0) + (s.ocExtra ?? 0);
  const total = lineOf(65, matchupGoalsMet(s), 5) + lineOf(65, s.treasures ?? 0, 2) + lineOf(40, gems, 320) + lineOf(30, s.__chute ?? 0, 60);
  return Math.max(s.swaps ? 1 : 0, Math.min(200, total));
}

/**
 * The new stamp has no specials (bombs, crosses, stars, jackpot gems): the bots behind these boards played today's
 * rules, so each special on a shown board is drawn as a plain gem: a jackpot as its own colour, the rest as the first
 * colour that makes no line of three where it sits. Display only (the trimmed set, as the new stamp deals it).
 */
// Kinds 6–8 are the bomb, cross and star, 10–16 the jackpots (colour + 10); 9 and 18 are the seventh and eighth colours.
const isSpecialKind = (k: number) => (k >= 6 && k <= 8) || (k >= 10 && k <= 16);
function plainCells(cells: readonly number[], colours: number): number[] {
  const out = [...cells];
  const rows = Math.floor(out.length / 7);
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= 7 ? -1 : out[r * 7 + c]!);
  for (let i = 0; i < out.length; i++) {
    const k = out[i]!;
    if (!isSpecialKind(k)) continue;
    if (k >= 10) {
      out[i] = matchupKindOfColour(k - 10);
      continue;
    }
    const r = Math.floor(i / 7);
    const c = i % 7;
    for (let col = 0; col < colours; col++) {
      const kind = matchupKindOfColour(col);
      const line = (at(r, c - 1) === kind && at(r, c - 2) === kind) || (at(r, c + 1) === kind && at(r, c + 2) === kind) || (at(r, c - 1) === kind && at(r, c + 1) === kind) ||
        (at(r - 1, c) === kind && at(r - 2, c) === kind) || (at(r + 1, c) === kind && at(r + 2, c) === kind) || (at(r - 1, c) === kind && at(r + 1, c) === kind);
      if (!line) {
        out[i] = kind;
        break;
      }
    }
  }
  return out;
}
function trimmed(s: St): St {
  const colours = s.colours ?? 6;
  return {
    ...s,
    cells: plainCells(s.cells, colours),
    lastAnimation: s.lastAnimation.map((st) => ({ ...st, before: plainCells(st.before, colours), after: plainCells(st.after, colours), created: [], moves: st.moves.map((m) => ({ ...m, kind: isSpecialKind(m.kind) && m.kind >= 10 ? matchupKindOfColour(m.kind - 10) : m.kind })) })),
  };
}
const iceLeft = (s: St) => (s.ice ?? []).filter(Boolean).length;

/* ------------------------------------------------------------------ drawing */

type Opts = {
  /** Draw the swap's cascade at this many ms into its animation. */
  animMs?: number;
  /** The chute's depth (0 = today: no chute). */
  depth?: 0 | 2 | 3;
  /** Queue heads to show (default: the state's). */
  heads?: number[];
  /** Slide the chute down by this share of a slot (a column refilling). */
  slide?: number[];
  /** Queue slots that are stones: `${col}:${k}`, and board cells that are stones. */
  stones?: { queue: string[]; cells: number[] };
  /** Gold rings on these chute slots (`${col}:${k}`). */
  marks?: string[];
  /** The pills' chute-gem count (default the state's). */
  chute?: number;
};

/**
 * Main's whole world into an offscreen canvas (2×), with or without its HUD pills. A finished run's finish (the board's
 * gold sweep or dimming, and the plaque) is timed from the first frame that sees the end, so a finished state is drawn
 * once, then again on the same canvas after the plaque's time (main's own animation, at its end).
 */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function world(s: St, size: { width: number; height: number }, hud: boolean, animMs?: number): Promise<HTMLCanvasElement> {
  const c = document.createElement("canvas");
  c.width = size.width * 2;
  c.height = size.height * 2;
  const ctx = c.getContext("2d")!;
  const paint = () => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);
    withHudInWorld(hud, () => {
      if (animMs != null) drawMatchupArtAnimated(ctx, s, size, animMs);
      else drawMatchupArt(ctx, s, size);
    });
  };
  paint();
  if (s.tick >= RUN_TICKS && animMs == null) {
    await sleep(3200);
    paint();
  }
  return c;
}
const RUN_TICKS = 5400;

async function todayFrame(s: St, animMs?: number): Promise<Phone> {
  const p = phone({ game: "matchup", time: 1, top: TOP, bottom: BOTTOM });
  header(p, s.tick);
  const size = p.size;
  const img = await world(s, size, true, animMs);
  p.ctx.drawImage(img, 0, 0, size.width * 2, size.height * 2, 0, 0, size.width, size.height);
  return p;
}

/** The new layout: main's world drawn 62 px shorter, its pill band on top, the chute, then the board and goals. */
async function newFrame(s: St, o: Opts = {}): Promise<{ p: Phone; g: ReturnType<typeof gemLayout>; chuteY: number }> {
  const p = phone({ game: "matchup", time: 1, top: TOP, bottom: BOTTOM });
  header(p, s.tick);
  const ctx = p.ctx;
  const size = { width: W, height: p.size.height - CHUTE };
  s = trimmed(s);
  const [full, bare] = await Promise.all([world(s, size, true, o.animMs), world(s, size, false, o.animMs)]);
  const g = gemLayout(size);
  const band = 48; // the pill band (pills at 7–41)
  // Backdrop for the whole canvas from the bare world's top rows, stretched under the chute.
  ctx.drawImage(bare, 0, 0, W * 2, band * 2, 0, 0, W, band);
  ctx.drawImage(bare, 0, band * 2, W * 2, 4, 0, band, W, CHUTE + 2);
  // The board, goals and everything below, moved down by the chute.
  ctx.drawImage(full, 0, band * 2, W * 2, (size.height - band) * 2, 0, band + CHUTE, W, size.height - band);
  // The pills: today's, with Big lines (cut) giving its place to Chute: gems the queue dropped into a line.
  strategyStats(ctx, W, [
    ["Score", String(newScore({ ...s, __chute: o.chute ?? s.__chute }))],
    ["Ice", String(iceLeft(s))],
    ["Treasure", `${s.treasures ?? 0} / 6`],
    ["Chute", String(o.chute ?? s.__chute ?? 0)],
  ]);
  const chuteY = band + 4;
  if (o.depth) drawChute(ctx, s, g, chuteY, o);
  // Stones on the board (the levels that have them): drawn over the gem in their cell, shifted with the board.
  for (const cell of o.stones?.cells ?? []) {
    const row = Math.floor(cell / 7);
    const col = cell % 7;
    stone(ctx, g.x + col * g.w + g.w / 2, g.y + CHUTE + row * g.h + g.h / 2, g.w * 0.36, 1);
  }
  return { p, g, chuteY };
}

/** The chute: a velvet tray in the board's own colours, one channel per column, the next gems nearest the board. */
function drawChute(ctx: CanvasRenderingContext2D, s: St, g: ReturnType<typeof gemLayout>, y: number, o: Opts): void {
  const depth = o.depth ?? 3;
  const x0 = g.x - 3;
  const w = g.w * 7 + 6;
  const h = CHUTE - 6;
  ctx.save();
  rr(ctx, x0, y, w, h, 12);
  const tray = ctx.createLinearGradient(0, y, 0, y + h);
  tray.addColorStop(0, "#1E1438");
  tray.addColorStop(1, "#2D2150");
  ctx.fillStyle = tray;
  ctx.fill();
  ctx.strokeStyle = "rgba(226,192,122,0.32)";
  ctx.lineWidth = 1.25;
  ctx.stroke();
  // Channels: a hairline between columns, and a small chevron at each mouth, pointing into the board.
  for (let col = 1; col < 7; col++) {
    ctx.fillStyle = "rgba(10,6,20,0.45)";
    ctx.fillRect(g.x + col * g.w - 0.5, y + 6, 1, h - 12);
  }
  const heads = o.heads ?? s.heads;
  // Nearest first, from the board up: size and strength step down so the third reads as "later".
  const slots = SLOTS(y, h).slice(0, depth).map((sl, i) => (i === 1 && depth === 2 ? { ...sl, a: 0.62 } : sl));
  for (let col = 0; col < 7; col++) {
    const cx = g.x + col * g.w + g.w / 2;
    const head = heads[col] ?? 0;
    const slide = o.slide?.[col] ?? 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x + col * g.w, y + 2, g.w, h - 4);
    ctx.clip();
    for (let k = slots.length - 1; k >= 0; k--) {
      const sl = slots[k]!;
      const kind = s.queues[col]![(head + k) % MATCHUP_QUEUE_LEN] ?? 0;
      // While sliding, each gem moves towards the next slot down (the nearest one drops out into the board).
      const next = k > 0 ? slots[k - 1]! : { cy: y + h + 18, r: 14, a: 1 };
      const cy = sl.cy + (next.cy - sl.cy) * slide;
      const r = sl.r + (next.r - sl.r) * slide;
      ctx.globalAlpha = sl.a + (next.a - sl.a) * slide;
      if (o.stones?.queue.includes(`${col}:${k}`)) stone(ctx, cx, cy, r, ctx.globalAlpha);
      else drawMatchupGem(ctx, kind, cx, cy, r, s.tick / 60);
      if (o.marks?.includes(`${col}:${k}`)) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = JZ.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    // The mouth chevron.
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#E2C07A";
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + h - 2.5);
    ctx.lineTo(cx + 5, y + h - 2.5);
    ctx.lineTo(cx, y + h + 2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The chute's three slots, nearest the board first: size and strength step down so the third reads as "later". */
const SLOTS = (y: number, h: number) => [
  { cy: y + h - 18, r: 15, a: 1 },
  { cy: y + h - 44, r: 11, a: 0.74 },
  { cy: y + 13, r: 8, a: 0.42 },
];

/** A stone (Hard and Expert): a rough grey boulder with a crack, no colour, so it never reads as a gem. */
function stone(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const pts = [0, 0.9, 1.7, 2.5, 3.3, 4.1, 4.9, 5.6].map((a, i) => {
    const k = [1, 0.86, 0.97, 0.82, 0.95, 0.88, 1, 0.84][i]!;
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.92] as const;
  });
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  const fill = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.1);
  fill.addColorStop(0, "#A9A6B4");
  fill.addColorStop(0.6, "#6E6A7C");
  fill.addColorStop(1, "#45414F");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.strokeStyle = "#2A2733";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.3, cy - r * 0.55);
  ctx.lineTo(cx - r * 0.05, cy - r * 0.1);
  ctx.lineTo(cx - r * 0.25, cy + r * 0.2);
  ctx.lineTo(cx + r * 0.1, cy + r * 0.55);
  ctx.strokeStyle = "rgba(30,27,38,0.85)";
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ the cascade the queue fed */

type Step = MatchupState["lastAnimation"][number];

/** Cell → centre in the new layout (the board shifted down by the chute). */
const cellAt = (g: ReturnType<typeof gemLayout>, index: number) => ({ x: g.x + (index % 7) * g.w + g.w / 2, y: g.y + CHUTE + Math.floor(index / 7) * g.h + g.h / 2 });

/** For the signature swap: per step, the refills that landed (cell ← column, queue slot) and which later clears they fed. */
function feedOf(sig: Data["sig"]) {
  const steps = sig.swap.lastAnimation as Step[];
  const pre = sig.pre.heads;
  const used = Array<number>(7).fill(0);
  const landed = new Map<number, { col: number; k: number; step: number }>();
  const perStep: { col: number; k: number; cell: number }[][] = [];
  /** Per step: the cells it cleared that a refill of an earlier step of this swap had landed on (in time order). */
  const fed: number[][] = [];
  /** Per step: where each fed gem came from (its column and queue slot, counted from the pre-swap heads). */
  const fedFrom: Map<number, { col: number; k: number }>[] = [];
  steps.forEach((step, si) => {
    const these = si === 0 ? [] : step.cleared.filter((c) => landed.has(c));
    fed.push(these);
    fedFrom.push(new Map(these.map((c) => [c, landed.get(c)!])));
    for (const c of step.cleared) landed.delete(c);
    const list: { col: number; k: number; cell: number }[] = [];
    // A column's refills take the queue in order, the deepest empty cell first (fallAndRefill).
    const byCol = new Map<number, { toRow: number; toCol: number }[]>();
    for (const m of step.moves) if (m.fromRow < 0) byCol.set(m.toCol, [...(byCol.get(m.toCol) ?? []), m]);
    // Gems already on the board move with the fall: a landed refill that falls further keeps its origin.
    for (const m of step.moves) {
      if (m.fromRow < 0) continue;
      const from = m.fromRow * 7 + m.fromCol;
      const l = landed.get(from);
      if (l) {
        landed.delete(from);
        landed.set(m.toRow * 7 + m.toCol, l);
      }
    }
    for (const [col, ms] of byCol) {
      ms.sort((a, b) => b.toRow - a.toRow);
      for (const m of ms) {
        const cell = m.toRow * 7 + col;
        const k = used[col]!;
        used[col] = k + 1;
        list.push({ col, k, cell });
        landed.set(cell, { col, k, step: si });
      }
    }
    perStep.push(list);
  });
  const firstFed = fed.findIndex((f) => f.length > 0);
  return { steps, pre, perStep, fed, fedFrom, firstFed };
}

/** Heads after the refills of steps before `upto` (the chute as it stands during the animation). */
function headsAt(sig: Data["sig"], upto: number): number[] {
  const f = feedOf(sig);
  const h = [...f.pre];
  for (let si = 0; si < upto && si < f.perStep.length; si++) for (const r of f.perStep[si]!) h[r.col]! += 1;
  return h;
}

function swapCells(sig: Data["sig"]): [number, number] {
  const a = sig.pre.cells;
  const b = sig.swap.lastAnimation[0]!.before;
  const diff: number[] = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
  return [diff[0] ?? 0, diff[1] ?? diff[0] ?? 0];
}

/** The signature overlay: the swap, the queued gems' fall into the board, and the line they made, called out. */
function drawFeed(ctx: CanvasRenderingContext2D, g: ReturnType<typeof gemLayout>, chuteY: number, sig: Data["sig"], phase: "read" | "landed", alpha = 1): void {
  const f = feedOf(sig);
  const si = f.firstFed;
  if (si < 0) return;
  const fedCells = f.fed[si]!;
  // The queued gems that make the line: where they sit in the chute now, where they land.
  const feeders = [...f.fedFrom[si]!.entries()];
  ctx.save();
  ctx.globalAlpha = alpha;
  const slotY = (k: number) => SLOTS(chuteY, CHUTE - 6)[Math.min(2, k)]!.cy;
  if (phase === "read") {
    for (const [cell, l] of feeders) {
      const fromHeadK = l.k; // relative to the pre-swap heads
      const from = { x: g.x + l.col * g.w + g.w / 2, y: slotY(Math.min(2, fromHeadK)) };
      const to = cellAt(g, cell);
      arrow(ctx, from.x + 9, from.y + 6, to.x + 9, to.y - 6, { color: JZ.gold, width: 2, dash: [5, 4], head: 7, curve: 0.12 });
    }
  }
  if (phase === "landed") {
    // The line the queue made, outlined in gold.
    for (const c of f.steps[si]!.cleared as number[]) {
      const p = cellAt(g, c);
      const fedHere = fedCells.includes(c);
      if (fedHere) glow(ctx, p.x, p.y, g.w * 0.75, "rgba(242,193,78,0.9)", 0.5);
      rr(ctx, p.x - g.w / 2 + 3, p.y - g.h / 2 + 3, g.w - 6, g.h - 6, 10);
      ctx.strokeStyle = fedHere ? JZ.gold : "rgba(242,193,78,0.55)";
      ctx.lineWidth = fedHere ? 3 : 1.5;
      ctx.stroke();
    }
    // Where the fed gems came from: a dashed gold drop from each one's chute mouth.
    for (const c of fedCells) {
      const p = cellAt(g, c);
      arrow(ctx, p.x, chuteY + CHUTE - 4, p.x, p.y - g.h / 2 + 4, { color: JZ.gold, width: 2, dash: [4, 5], head: 7, alpha: 0.9 });
    }
  }
  ctx.restore();
}

/** The chute's call, in the game's own call style (gold, heavy, centred on the board): the gems the queue dropped into a line. */
function cascadeCall(ctx: CanvasRenderingContext2D, g: ReturnType<typeof gemLayout>, n: number, k = 1, rowAt = 7.4): void {
  const cx = g.x + (g.w * 7) / 2;
  const cy = g.y + CHUTE + g.h * rowAt;
  ctx.save();
  ctx.globalAlpha = ease.clamp(k);
  const sc = 0.85 + 0.15 * ease.out(k);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  rr(ctx, -128, -30, 256, 74, 20);
  ctx.fillStyle = "rgba(24,15,50,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242,193,78,0.7)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  say(ctx, 0, 0, `CHUTE +${n}`, { size: 34, color: JZ.gold, weight: 900, outline: "rgba(24,15,50,0.95)" });
  say(ctx, 0, 30, n === 1 ? "a queued gem made the line" : `${n} queued gems made the line`, { size: 14, color: JZ.cream, weight: 700, outline: "rgba(24,15,50,0.95)" });
  ctx.restore();
}

/**
 * Race, ghost, live and Versus: the header's race strip (main's RaceStrip look: a 2 px track, your dot larger and ringed in
 * gold, a chequered flag) and a one-line rival mini-view in the strip between the board and the goals: their score, their
 * chute count, their six goal gems (lit when met) and chests home. Everything in it is a count the ghost's replay makes.
 */
function rivalView(p: Phone, g: ReturnType<typeof gemLayout>, me: St, rival: St): void {
  const mine = newScore(me);
  const theirs = newScore(rival);
  const RIVAL = "#4EA8F5";
  const strip = document.createElement("div");
  strip.style.cssText = "position:absolute;left:136px;top:18px;width:222px;height:22px;display:flex;align-items:center;gap:4px";
  const track = document.createElement("span");
  track.style.cssText = "position:relative;flex:1 1 auto;height:2px;background:rgba(255,255,255,.18);border-radius:1px";
  const dot = (at: number, colour: string, meDot: boolean) => {
    const d = document.createElement("span");
    const sz = meDot ? 14 : 10;
    d.style.cssText = `position:absolute;top:50%;left:${(at * 100).toFixed(1)}%;width:${sz}px;height:${sz}px;margin:${-sz / 2}px 0 0 ${-sz / 2}px;border-radius:50%;background:${colour};box-shadow:${meDot ? "0 0 0 2px #E2C07A,0 0 0 3.5px #1b1131" : "0 0 0 1.5px #1b1131"};z-index:${meDot ? 2 : 1}`;
    track.append(d);
  };
  dot(theirs / 200, RIVAL, false);
  dot(mine / 200, "#F3F1EC", true);
  const flag = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  flag.setAttribute("viewBox", "0 0 16 22");
  flag.setAttribute("width", "16");
  flag.setAttribute("height", "22");
  let cloth = '<rect x="1" y="2" width="1.6" height="19" fill="#c8c3d8"/>';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) cloth += `<rect x="${3 + c * 5}" y="${2 + r * 4.5}" width="5" height="4.5" fill="${(r + c) % 2 ? "#fff" : "#1b1131"}" stroke="#8a84a0" stroke-width=".5"/>`;
  flag.innerHTML = cloth;
  strip.append(track, flag);
  p.root.querySelector(".hdr")!.append(strip);

  // The mini-view: one dark row, 26 px, centred in the strip under the board.
  const ctx = p.ctx;
  const cy = g.y + CHUTE + 10 * g.h + 18;
  // Laid out for a 390 phone (366 wide); on a narrower one the whole row scales to fit, about the centre.
  const w = 366;
  const x0 = (390 - w) / 2;
  const f = Math.min(1, (W - 24) / w);
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.scale(f, f);
  ctx.translate(-195, -cy);
  rr(ctx, x0, cy - 12, w, 24, 12);
  ctx.fillStyle = "rgba(16,21,35,.96)";
  ctx.fill();
  ctx.strokeStyle = "rgba(78,168,245,.7)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + 14, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = RIVAL;
  ctx.fill();
  ctx.textBaseline = "middle";
  ctx.font = "800 12px Archivo";
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(`RIVAL ${theirs}`, x0 + 25, cy + 1);
  ctx.font = "700 12px Archivo";
  ctx.fillStyle = "#E2C07A";
  ctx.fillText(`Chute ${rival.__chute ?? 0}`, x0 + 102, cy + 1);
  // Their six goal gems: lit when met.
  const left = rival.goalLeft ?? [];
  for (let c = 0; c < 6; c++) {
    const gx = x0 + 182 + c * 19;
    const met = left[c] === 0;
    ctx.globalAlpha = met ? 1 : 0.4;
    drawMatchupGem(ctx, matchupKindOfColour(c), gx, cy, 7.5);
    ctx.globalAlpha = 1;
    if (met) {
      ctx.beginPath();
      ctx.arc(gx, cy, 9.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#E2C07A";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.font = "700 12px Archivo";
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(`Chests ${rival.treasures ?? 0}`, x0 + 298, cy + 1);
  ctx.restore();
}

function levelPill(p: Phone, g: ReturnType<typeof gemLayout>, text: string): void {
  // In the strip between the board and the goals panel (where main's success words show), centred.
  pill(p.ctx, W / 2, g.y + CHUTE + 10 * g.h + 6, text, { size: 12, bg: "rgba(16,21,35,.96)", border: "rgba(226,192,122,.55)", fg: "#F3F1EC" });
}

/** The call's row: below the fed step's clears when they sit high on the board, above them when low. */
function callRow(sig: Data["sig"], si: number): number {
  const rows = (sig.swap.lastAnimation[si]?.cleared ?? []).map((c) => Math.floor(c / 7));
  const mean = rows.reduce((a, b) => a + b, 0) / Math.max(1, rows.length);
  return mean < 5 ? Math.min(8.6, Math.max(...rows) + 2.3) : Math.max(1.2, Math.min(...rows) - 1.6);
}

/** Ms into a swap's animation at which step `si` starts (main's own step timing). */
function stepStart(sig: Data["sig"], si: number): number {
  const offsets = matchupStepOffsets(sig.swap.lastAnimation);
  return offsets[si] ?? 0;
}

/**
 * The gravity gem, tried: a gem with an arrow inlay; when it clears, the gems of its row slide towards the arrow and
 * the row's far end refills from a side chute. Drawn: the gem's ring and arrow, the row's chevron band, the side chute's
 * next gem squeezed over the board's edge (the board is full width, so there is nowhere else to put it).
 */
function gravityTry(ctx: CanvasRenderingContext2D, g: ReturnType<typeof gemLayout>): void {
  const row = 5;
  const col = 3;
  const y = g.y + CHUTE + row * g.h;
  ctx.save();
  // The row's band and its chevrons, pointing left.
  rr(ctx, g.x + 2, y + 2, g.w * 7 - 4, g.h - 4, 10);
  ctx.fillStyle = "rgba(63,230,255,0.10)";
  ctx.fill();
  ctx.strokeStyle = "rgba(63,230,255,0.75)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let c = 0; c < 7; c++) {
    if (c === col) continue;
    const cx = g.x + c * g.w + 6;
    ctx.fillStyle = "rgba(63,230,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(cx, y + g.h / 2);
    ctx.lineTo(cx + 6, y + g.h / 2 - 6);
    ctx.lineTo(cx + 6, y + g.h / 2 + 6);
    ctx.closePath();
    ctx.fill();
  }
  // The gravity gem: a ring and an arrow inlay over its gem.
  const cx = g.x + col * g.w + g.w / 2;
  const cy = y + g.h / 2;
  ctx.fillStyle = "rgba(10,14,30,0.75)";
  ctx.beginPath();
  ctx.arc(cx, cy, g.w * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3FE6FF";
  ctx.lineWidth = 3;
  ctx.stroke();
  arrow(ctx, cx + 11, cy, cx - 12, cy, { color: "#F4F1EA", width: 4, head: 9 });
  // The side chute: its next gem over the board's right edge.
  ctx.globalAlpha = 0.9;
  rr(ctx, g.x + g.w * 7 - 16, y + 8, 22, g.h - 16, 8);
  ctx.fillStyle = "#2D2150";
  ctx.fill();
  ctx.strokeStyle = "rgba(226,192,122,0.6)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawMatchupGem(ctx, 2, g.x + g.w * 7 - 5, cy, 8, 0);
  ctx.restore();
  pill(ctx, W / 2, y - 30, "Gravity gem: its row falls left when it clears", { size: 12, bg: "rgba(16,21,35,.94)", border: "rgba(63,230,255,.6)" });
}

/* ------------------------------------------------------------------ frames */

export async function draw(frame: FrameId, k: { t: number; data: Data }) {
  const d = k.data;
  switch (frame) {
    case "today-play": {
      await todayFrame(d.mid);
      return { tick: d.mid.tick };
    }
    case "today-moment": {
      // Today's luck: a five-step cascade from refills nobody could see coming.
      const s = d.luck.swap;
      const si = Math.max(1, s.lastAnimation.length - 1);
      const p = await todayFrame(s, stepStart(d.luck, si) + 60);
      return { tick: s.tick, steps: s.lastSteps, p: !!p };
    }
    case "today-win":
      await todayFrame(d.win);
      return { tick: d.win.tick };
    case "today-loss":
      await todayFrame(d.loss);
      return { tick: d.loss.tick };
    case "new-play": {
      await newFrame(d.mid, { depth: 3 });
      return { tick: d.mid.tick };
    }
    case "new-rival": {
      const { p, g } = await newFrame(d.mid, { depth: 3 });
      rivalView(p, g, d.mid, d.rival);
      return { tick: d.mid.tick };
    }
    case "new-signature": {
      const sig = d.sig;
      const f = feedOf(sig);
      const si = f.firstFed;
      const ms = stepStart(sig, si) + 40;
      const { p, g, chuteY } = await newFrame(sig.swap, { depth: 3, animMs: ms, heads: headsAt(sig, si), chute: sig.swap.__chute });
      drawFeed(p.ctx, g, chuteY, sig, "landed");
      cascadeCall(p.ctx, g, f.fed[si]!.length, 1, callRow(sig, si));
      return { tick: sig.swap.tick, step: si, steps: sig.swap.lastSteps, fed: sig.fed };
    }
    case "gravity-try" as FrameId: {
      // Joe's optional layer, tried and judged (design.md): a gravity gem turns its row's fall sideways when cleared.
      const { p, g } = await newFrame(d.mid, { depth: 3 });
      gravityTry(p.ctx, g);
      return {};
    }
    case "new-win":
      await newFrame(d.win, { depth: 3 });
      return { tick: d.win.tick, score: newScore(d.win) };
    case "new-loss":
      await newFrame(d.loss, { depth: 3 });
      return { tick: d.loss.tick, score: newScore(d.loss) };
    case "lv-easy": {
      const s = { ...d.lv.easy, lastScoreTick: d.lv.easy.tick - 400 } as St;
      const { p, g } = await newFrame(s, { depth: 3 });
      levelPill(p, g, "EASY · 5 colours · 3 ahead · hint");
      return { tick: s.tick };
    }
    case "lv-normal": {
      const { p, g } = await newFrame(d.lv.normal, { depth: 3 });
      levelPill(p, g, "NORMAL · 6 colours · 3 ahead");
      return {};
    }
    case "lv-hard": {
      const { p, g } = await newFrame(d.lv.hard, { depth: 2, stones: { queue: ["2:1", "5:0"], cells: [45] } });
      levelPill(p, g, "HARD · 7 colours · 2 ahead · stones");
      return {};
    }
    case "lv-expert": {
      const { p, g } = await newFrame(d.lv.expert, { depth: 2, stones: { queue: ["1:0", "4:1", "6:1"], cells: [38, 52] } });
      levelPill(p, g, "EXPERT · 8 colours · 2 ahead · stones");
      return {};
    }
    case "clip":
      return clip(k.t, d);
  }
}

/**
 * The 8 s clip: read the chute (the queued gems that will make the line ring gold, arrows to where they land), the swap,
 * main's own cascade animation of the real swap with the chute sliding as each column takes its refills, the fed line
 * outlined and "CASCADE ×n", then the settled board with the next gems already in view.
 */
async function clip(t: number, d: Data) {
  const sig = d.sig;
  const f = feedOf(sig);
  const si = f.firstFed;
  const feeders = [...f.fedFrom[si]!.values()].map((l) => `${l.col}:${l.k}`);
  const [a, b] = swapCells(sig);
  const SWAP = 2.6; // the swap starts
  const offsets = matchupStepOffsets(sig.swap.lastAnimation);
  const total = (offsets.at(-1) ?? 0) + 700;
  if (t < SWAP) {
    // Read: the board before the swap, the chute's two gems ringed, dashed arrows to their landing cells.
    const { p, g, chuteY } = await newFrame(sig.pre, { depth: 3, marks: t > 0.6 ? feeders : [], chute: (sig.swap.__chute ?? 0) - sig.fed });
    const ctx = p.ctx;
    if (t > 1.0) drawFeed(ctx, g, chuteY, sig, "read", ease.span(t, 1.0, 1.5));
    // The finger's pick: gold rings on the two gems to swap, then a swap arrow.
    if (t > 1.7) {
      const A = cellAt(g, a);
      const B = cellAt(g, b);
      ctx.save();
      ctx.strokeStyle = JZ.gold;
      ctx.lineWidth = 2.5;
      for (const c of [A, B]) {
        rr(ctx, c.x - g.w / 2 + 3, c.y - g.h / 2 + 3, g.w - 6, g.h - 6, 10);
        ctx.stroke();
      }
      ctx.restore();
      arrow(ctx, A.x, A.y, B.x, B.y, { color: JZ.cream, width: 3, head: 9, alpha: ease.span(t, 1.7, 2.0) });
      // The thumb.
      const k = ease.span(t, 1.9, 2.5);
      const tx = A.x + (B.x - A.x) * k;
      const ty = A.y + (B.y - A.y) * k;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#F4F1EA";
      ctx.beginPath();
      ctx.arc(tx + 6, ty + 10, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return { t };
  }
  const ms = (t - SWAP) * 1000;
  if (ms < total) {
    // Main's own animation of the real cascade; the chute shows the heads of the steps begun, sliding as they start.
    let cur = 0;
    for (let i = 0; i < offsets.length; i++) if (ms >= (offsets[i] ?? 0)) cur = i;
    const heads = headsAt(sig, cur);
    const slide = Array<number>(7).fill(0);
    const stepMs = ms - (offsets[cur] ?? 0);
    // The pill counts each fed gem as its line clears.
    let fedSoFar = 0;
    for (let i = 1; i <= cur; i++) fedSoFar += feedOf(sig).fed[i]!.length;
    const chute = (sig.swap.__chute ?? 0) - sig.fed + fedSoFar;
    const { p, g, chuteY } = await newFrame(sig.swap, { depth: 3, animMs: ms, heads, slide, chute });
    // While a step's refills fall, the columns they come from slide a slot down.
    void stepMs;
    if (cur >= si) {
      drawFeed(p.ctx, g, chuteY, sig, "landed", ease.span(ms, offsets[si]!, offsets[si]! + 150));
      cascadeCall(p.ctx, g, fedSoFar, ease.span(ms, offsets[si]!, offsets[si]! + 260), callRow(sig, si));
    }
    return { t, cur };
  }
  // Settled: the board after, the next gems already in the chute.
  const k = ease.span(t, SWAP + total / 1000, SWAP + total / 1000 + 0.4);
  const { p, g } = await newFrame(sig.swap, { depth: 3 });
  cascadeCall(p.ctx, g, f.fed[si]!.length, 1 - k * 0.999, callRow(sig, si));
  return { t, settled: true };
}

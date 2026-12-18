/**
 * Breaker: the pierce shot. Today's frames are the live renderer (breaker.renderer, brkRev 15: the continuous hit-point
 * angle, agreed 13 Dec, already dealt) on bot runs. The new frames draw the same wall with armoured bricks (steel plate,
 * rivets): an ordinary ball clinks off them; a dead-centre hit (the gold notch at the paddle's middle, where the angle is
 * straight up) fires a pierce shot that goes straight through every armoured brick in its column. No hold, no charge.
 * The view is breakerView's: x × 390/420, y through its projection of the open flight.
 *
 * Trimmed set (Joe, 18 Dec): the laser, the extra shots (×3/×5), falling capsules and hit combos are cut (stripped from
 * the state before today's renderer draws it); each wall keeps one double-ball brick in a fixed, visible place (a
 * predictable multiball); the Fireball becomes the pierce shot. Armour guards the gold bricks (gold armour).
 */
import { brkDeepBrickXY, BRK_BRICK_W, BRK_BRICK_H } from "../../../../src/lib/arcade/breaker";
import { breakerView } from "../../../../src/lib/arcade/breaker.renderer";
import { artFor, botRun, type Run } from "./today";
import { type Canvas, type Ctx, design, finishArena, phone, W, ARENA_H, glow, noGlow, clamp, lerp, ease, rivalCard, cardText } from "./kit";

const NAME = "Breaker";
const K = W / 420;
/** The world height breakerView projects to: the design height over K (set per frame by kit's design()). */
let WORLD_H = ARENA_H / K;
const inDesign = (ctx: Ctx, w: number, h: number, fn: (ctx: Ctx, dh: number) => void) =>
  design(ctx, w, h, (c, dh) => {
    WORLD_H = dh / K;
    fn(c, dh);
  });

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((5400 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};

function view(s: any) {
  const v = breakerView(s, WORLD_H);
  return { x: (x: number) => x * K, y: (y: number) => v.y(y) * K, pad: v.pad * K };
}

/** A steel plate over a brick: the armour reads by its own look (grey steel, rivets, a chevron), never by colour alone. */
function armour(ctx: Ctx, x: number, y: number, w: number, h: number, state: "whole" | "cracked" | "burst", k = 0) {
  if (state === "burst") {
    // shards flying out of the column
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const d = 6 + k * 34;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = i % 2 ? "#C9D6E8" : "#7E8CA6";
      ctx.fillRect(x + w / 2 + Math.cos(a) * d * 1.6, y + h / 2 + Math.sin(a) * d, 5, 3);
    }
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#C9D6E8");
  g.addColorStop(0.45, "#7E8CA6");
  g.addColorStop(1, "#4A556C");
  ctx.fillStyle = g;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.strokeStyle = "#1B2130";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  // gold armour: the gold brick shows through the plate's window
  const gg = ctx.createLinearGradient(x, y + 4, x, y + h - 4);
  gg.addColorStop(0, "#FFE7A8");
  gg.addColorStop(1, "#C9962E");
  ctx.fillStyle = gg;
  ctx.fillRect(x + 8, y + 4, w - 16, h - 8);
  ctx.fillStyle = "#E8EEF8";
  for (const [rx, ry] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]] as const) ctx.fillRect(x + rx, y + ry, 2, 2);
  // the chevron: "only the straight shot goes through"
  ctx.strokeStyle = "#1B2130";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 6, y + h / 2 + 3);
  ctx.lineTo(x + w / 2, y + h / 2 - 3);
  ctx.lineTo(x + w / 2 + 6, y + h / 2 + 3);
  ctx.stroke();
  if (state === "cracked") {
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y + 2);
    ctx.lineTo(x + w * 0.45, y + h * 0.55);
    ctx.lineTo(x + w * 0.38, y + h - 2);
    ctx.stroke();
  }
}

/** The paddle's dead centre: a gold notch, lit when the ball is coming down towards it. */
function notch(ctx: Ctx, cx: number, py: number, lit: number) {
  ctx.save();
  glow(ctx, "#E2C07A", 6 + lit * 14);
  ctx.fillStyle = lit > 0.5 ? "#FFF3CF" : "#E2C07A";
  ctx.fillRect(cx - 3.5, py - 3, 7, 9);
  noGlow(ctx);
  ctx.restore();
}

/** The pierce shot: a white-hot spear with a gold core and a straight trail down to where it left the paddle. */
function spear(ctx: Ctx, x: number, y: number, fromY: number) {
  ctx.save();
  const g = ctx.createLinearGradient(0, fromY, 0, y);
  g.addColorStop(0, "rgba(226,192,122,0)");
  g.addColorStop(1, "rgba(255,243,207,.95)");
  glow(ctx, "#FFE7A8", 18);
  ctx.fillStyle = g;
  ctx.fillRect(x - 3, y, 6, fromY - y);
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x - 7, y + 6);
  ctx.lineTo(x + 7, y + 6);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

function ball(ctx: Ctx, x: number, y: number) {
  ctx.save();
  glow(ctx, "#BFFBFF", 10);
  ctx.fillStyle = "#E9FEFF";
  ctx.beginPath();
  ctx.arc(x, y, 6 * K, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

function chip(ctx: Ctx, x: number, y: number, name: string, value: string, col: string) {
  ctx.save();
  ctx.font = "11px 'Press Start 2P'";
  const a = ctx.measureText(name).width;
  ctx.font = "12px 'Press Start 2P'";
  const w = a + ctx.measureText(value).width + 22;
  ctx.fillStyle = "rgba(5,6,12,.92)";
  ctx.beginPath();
  ctx.roundRect(x - w, y, w, 26, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.3)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "11px 'Press Start 2P'";
  ctx.fillText(name, x - w + 8, y + 13.5);
  ctx.fillStyle = col;
  ctx.font = "12px 'Press Start 2P'";
  ctx.fillText(value, x - w + 14 + a, y + 13.5);
  ctx.restore();
}

function pixLabel(ctx: Ctx, text: string, x: number, y: number, col: string, size = 12, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${Math.max(11, size)}px 'Press Start 2P'`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#06080F";
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = col;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ------------------------------------------------------------------ frames */

let cache: { run: Run; weak: Run; draw: any } | null = null;
async function runs() {
  if (cache) return cache;
  const run = await botRun("breaker", { level: "elite" });
  const weak = await botRun("breaker", { level: "weak" });
  cache = { run, weak, draw: (await artFor("breaker", run.rev)).draw };
  return cache;
}

/** Armoured bricks: two short columns (cols 2 and 6, rows 3 and 4) and one over a gold brick, among the bricks still standing. */
const ARMOUR = [3 * 9 + 2, 4 * 9 + 2, 3 * 9 + 6, 4 * 9 + 6, 5 * 9 + 4, 1 * 9 + 4];

/** What the new stamp shows: one double-ball brick per wall, no other power bricks, no capsules, nothing held, no combos. */
function trim(s: any): any {
  const multi = (s.gold as number[]).findIndex((g, i) => g === 1 && !(s.gild?.[i] === 1));
  return {
    ...s,
    gold: (s.gold as number[]).map((g, i) => (i === multi ? 1 : 0)),
    // the wall's gold bricks are the armoured ones
    gild: (s.gold as number[]).map((_, i) => (ARMOUR.includes(i) ? 1 : 0)),
    goldBroken: ARMOUR.filter((i) => !(s.bricks[i] > 0)).length,
    capsules: [],
    held: 0,
    power: 0,
    fire: 0,
    beam: 0,
    combo: 0,
    comboBest: 0,
    comboPts: 0,
    comboUps: 0,
  };
}
/** The kept double-ball brick: a ring and the fixed mirror angle the second ball will take (the multiball is predictable). */
function multiMark(ctx: Ctx, s: any) {
  const i = (s.gold as number[]).findIndex((g, j) => g === 1 && !(s.gild?.[j] === 1));
  if (i < 0 || !(s.bricks[i] > 0)) return;
  const v = view(s);
  const p = brkDeepBrickXY(s, i);
  const x = v.x(p.x) + (BRK_BRICK_W * K) / 2, y = v.y(p.y) + (BRK_BRICK_H * K) / 2;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 2;
  ctx.strokeRect(v.x(p.x) - 3, v.y(p.y) - 3, BRK_BRICK_W * K + 6, BRK_BRICK_H * K + 6);
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(255,255,255,.6)";
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + d * 46, y + 70);
    ctx.stroke();
  }
  ctx.restore();
  pixLabel(ctx, "x2", x, y - 18, "#FFFFFF", 9);
}

/** Multiplayer: the rival's wall at a glance: 9 × 7 cells, bricks left dim, gold armour broken (gold) or still whole
 * (steel), and their pierce count. */
function rivalMini(ctx: Ctx, h: number) {
  const brokenArm = [ARMOUR[0], ARMOUR[1], ARMOUR[4]];
  rivalCard(ctx, 10, h - 180, 160, 96, "RIVAL · GHOST", (c, x, y) => {
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 9; col++) {
        const i = r * 9 + col;
        const gone = (i * 7 + 3) % 5 < 2 || r > 5;
        const arm = ARMOUR.includes(i);
        c.fillStyle = arm ? (brokenArm.includes(i) ? "#E2C07A" : "#A9BED0") : gone ? "rgba(255,255,255,.08)" : "#5F6A86";
        c.fillRect(x + col * 9, y + r * 6, 8, 5);
      }
    cardText(c, "ARMOUR", x + 88, y + 8, { size: 11, color: "#D4D6DF" });
    cardText(c, "3/6", x + 88, y + 24, { size: 13, weight: 900 });
    cardText(c, "PIERCE 2 · BALLS 3", x, y + 56, { size: 11, weight: 900 });
  });
}

function overlay(ctx: Ctx, s: any, armoured: { i: number; state: "whole" | "cracked" | "burst"; k?: number }[], counts: { armour: number; of: number; pierce?: number; balls?: number }, notchLit = 0) {
  multiMark(ctx, s);
  const v = view(s);
  for (const a of armoured) {
    if (a.state !== "burst" && !(s.bricks[a.i] > 0)) continue;
    const p = brkDeepBrickXY(s, a.i);
    armour(ctx, v.x(p.x), v.y(p.y), BRK_BRICK_W * K, BRK_BRICK_H * K, a.state, a.k ?? 0);
  }
  notch(ctx, v.x(s.paddleX), v.pad, notchLit);
  chip(ctx, W - 6, 44, "PIERCE", `${counts.pierce ?? 0}`, "#FFE7A8");
}

export async function today(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const paint = (s: any) => (ctx: Ctx, w: number, h: number) => draw(ctx, s, { width: w, height: h });
  const mid = run.states[1200];
  // the signature moment today: a ball leaving the paddle off its centre (the continuous angle)
  const sig = run.states.find((s: any, i: number) => i > 2400 && s.balls[0] && s.balls[0].vy < 0 && s.balls[0].y / 256 > 600) ?? run.states[2500];
  const lossI = weak.states.findIndex((s: any, i: number) => i > 0 && s.losses > weak.states[i - 1].losses);
  return [
    phone(NAME, clock(mid.tick), mid.tick / 5400, paint(mid)),
    phone(NAME, clock(sig.tick), sig.tick / 5400, paint(sig)),
    phone(NAME, "0:00", 0, finishArena(paint(run.states.at(-1)), 1200)),
    phone(NAME, clock(weak.states[lossI].tick), weak.states[lossI].tick / 5400, paint(weak.states[lossI])),
  ];
}

/** A state with these bricks broken and the ball taken off (the mockup draws its own ball and spear). */
function staged(s: any, broken: number[], paddleX?: number) {
  const bricks = s.bricks.slice();
  for (const i of broken) bricks[i] = 0;
  return { ...s, bricks, balls: [], paddleX: paddleX ?? s.paddleX };
}

export async function newFrames(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const mid = run.states[1200];
  const live = ARMOUR.filter((i) => mid.bricks[i] > 0);
  const midFrame = phone(NAME, clock(mid.tick), mid.tick / 5400, (ctx, w, h) => {
    draw(ctx, trim(mid), { width: w, height: h });
    inDesign(ctx, w, h, (ctx, dh) => {
      overlay(ctx, mid, live.map((i) => ({ i, state: "whole" })), { armour: 0, of: 6 });
      rivalMini(ctx, dh);
    });
  });
  // signature: the pierce shot up column 2 through both armoured bricks
  const col = 2;
  const sigS = staged(mid, [], 12 + col * 44 + 22);
  const top = brkDeepBrickXY(sigS, 2 * 9 + col);
  const sig = phone(NAME, clock(mid.tick + 40), (mid.tick + 40) / 5400, (ctx, w, h) => {
    draw(ctx, trim(staged(mid, [3 * 9 + col, 4 * 9 + col, 5 * 9 + col], sigS.paddleX)), { width: w, height: h });
    inDesign(ctx, w, h, (ctx) => {
      const v = view(sigS);
      const sx = v.x(sigS.paddleX);
      overlay(ctx, sigS, [{ i: 3 * 9 + col, state: "burst", k: 0.55 }, { i: 4 * 9 + col, state: "burst", k: 0.35 }, ...live.filter((i) => i % 9 !== col).map((i) => ({ i, state: "whole" as const }))], { armour: 2, of: 6, pierce: 3 }, 1);
      spear(ctx, sx, v.y(top.y + BRK_BRICK_H + 6), v.pad - 4);
      pixLabel(ctx, "PIERCE x3", sx + 110, v.pad - 170, "#FFE7A8", 14);
      pixLabel(ctx, "DEAD CENTRE", sx + 110, v.pad - 144, "#E2C07A", 11);
    });
  });
  const end = run.states.at(-1);
  const win = phone(NAME, "0:00", 0, (ctx, w, h) => {
    finishArena((c, ww, hh) => draw(c, trim(end), { width: ww, height: hh }), 1200)(ctx, w, h);
    inDesign(ctx, w, h, (ctx, dh) => {
      pixLabel(ctx, "GOLD ARMOUR 6/6", W / 2, dh * 0.66, "#C9D6E8", 13);
      pixLabel(ctx, "4 PIERCE SHOTS", W / 2, dh * 0.66 + 28, "#FFE7A8", 11);
      pixLabel(ctx, "3 BALLS KEPT", W / 2, dh * 0.66 + 50, "#FFE7A8", 11);
    });
  });
  const lossI = weak.states.findIndex((s: any, i: number) => i > 0 && s.losses > weak.states[i - 1].losses);
  const ls = weak.states[lossI];
  const loss = phone(NAME, clock(ls.tick), ls.tick / 5400, (ctx, w, h) => {
    draw(ctx, trim(ls), { width: w, height: h });
    inDesign(ctx, w, h, (ctx, dh) => {
      overlay(ctx, ls, ARMOUR.filter((i) => ls.bricks[i] > 0).map((i) => ({ i, state: "whole" })), { armour: 1, of: 6, pierce: 0 });
      pixLabel(ctx, "BALL LOST", W / 2, dh * 0.59, "#FFFFFF", 13);
      pixLabel(ctx, "OFF THE PADDLE'S EDGE", W / 2, dh * 0.59 + 26, "#AEB3C7", 11);
    });
  });
  return [midFrame, sig, win, loss];
}

/**
 * The 8 s clip, staged over the mid-play wall: a ball off the paddle's edge clinks off armour (angled), the player
 * slides under the next drop and meets it dead centre, and the pierce shot goes up column 2 through both plates.
 */
export async function clip(fps = 15): Promise<Canvas[]> {
  const { run, draw } = await runs();
  WORLD_H = ARENA_H / K;
  const mid = run.states[1200];
  const live = ARMOUR.filter((i) => mid.bricks[i] > 0);
  const col = 2;
  const colX = 12 + col * 44 + 22;
  const armourY = brkDeepBrickXY(mid, 4 * 9 + col).y + BRK_BRICK_H;
  const frames: Canvas[] = [];
  for (let f = 0; f < 8 * fps; f++) {
    const t = f / fps;
    // world positions of ball and paddle over time (seconds)
    let bx = 0, by = 0, padX = 300, spearY: number | null = null, clink = -1;
    const pad = 770; // the world y the paddle line projects from (just above the paddle)
    if (t < 1.6) {
      // ball leaves the paddle off its right edge at a wide angle, up to the armour at column 6
      const k = t / 1.6;
      padX = 300;
      bx = lerp(330, 12 + 6 * 44 + 22, k);
      by = lerp(pad, brkDeepBrickXY(mid, 4 * 9 + 6).y + BRK_BRICK_H + 6, k);
    } else if (t < 3.4) {
      // clink: it bounces off the plate without breaking it, falls towards column 2
      clink = t - 1.6;
      const k = (t - 1.6) / 1.8;
      bx = lerp(12 + 6 * 44 + 22, colX, k);
      by = lerp(brkDeepBrickXY(mid, 4 * 9 + 6).y + BRK_BRICK_H + 6, pad, ease(k));
      padX = lerp(300, colX, ease(clamp(k * 1.3, 0, 1)));
    } else if (t < 4.4) {
      // dead centre: the pierce shot goes straight up the column
      padX = colX;
      bx = colX;
      const k = (t - 3.4) / 1.0;
      spearY = lerp(pad, brkDeepBrickXY(mid, 1 * 9 + col).y + BRK_BRICK_H, ease(k));
      by = spearY;
    } else {
      padX = colX;
      const k = (t - 4.4) / 3.6;
      bx = colX + k * 80;
      by = lerp(brkDeepBrickXY(mid, 1 * 9 + col).y + BRK_BRICK_H + 6, pad - 200, k);
    }
    const brokenBy = spearY ?? (t >= 4.4 ? -1e9 : 1e9);
    const broken = [3 * 9 + col, 4 * 9 + col, 2 * 9 + col].filter((i) => brokenBy <= brkDeepBrickXY(mid, i).y + BRK_BRICK_H);
    const s = staged(mid, broken, padX);
    const v = view(s);
    frames.push(phone(NAME, clock(mid.tick + f * 4), (mid.tick + f * 4) / 5400, (ctx, w, h) => {
      draw(ctx, trim(s), { width: w, height: h });
      const arm = live.map((i) => {
        const b = broken.includes(i);
        const since = b ? (t - 3.4) * 2 : 0;
        return { i, state: (b ? "burst" : "whole") as "burst" | "whole", k: clamp(since, 0, 1) };
      }).filter((a) => a.state === "whole" || a.k < 1);
      overlay(ctx, { ...s, bricks: mid.bricks }, arm, { armour: broken.filter((i) => ARMOUR.includes(i)).length, of: 6, pierce: t >= 4.4 ? 4 : 3 }, t > 2.9 && t < 3.6 ? 1 : 0.2);
      if (clink >= 0 && clink < 0.6) pixLabel(ctx, "CLINK", v.x(12 + 6 * 44 + 22), v.y(armourY) + 34, "#C9D6E8", 10, 1 - clink / 0.6);
      if (spearY !== null) {
        spear(ctx, v.x(bx), v.y(spearY), v.pad - 4);
        pixLabel(ctx, "PIERCE", v.x(colX) + 110, v.pad - 170, "#FFE7A8", 14);
      } else ball(ctx, v.x(bx), v.y(by));
      if (t >= 4.4 && t < 5.6) pixLabel(ctx, "PIERCE x3", v.x(colX) + 110, v.pad - 170, "#FFE7A8", 14, 1 - (t - 4.4) / 1.2);
    }, 1));
  }
  return frames;
}

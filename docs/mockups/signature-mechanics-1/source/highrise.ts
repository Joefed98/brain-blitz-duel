/**
 * High Rise: counterbalanced floors. Today's frames come from the live renderer (drawSkylineArt → drawRise) on bot runs;
 * the new frames are drawn with the same brushes (actionBrushes rise2: sky, city, block, crane, pop) so the world,
 * palette and crane stay today's. Each floor shifts the tower's centre of mass; overhang is trimmed as today, except over a
 * reinforcement floor (today's gold block, now steel-braced), which carries a wider overhang. Wide and narrow blocks stay
 * (they weigh more and less); the wind for the next drop is forecast on the hanging block. Perfect streak and the
 * automatic wide-block rescue are cut.
 */
import { brushes as art } from "../../../../src/lib/arcade/actionBrushes.renderer.js";
import { artFor, botRun } from "./today";
import { type Canvas, type Ctx, ease, finishArena, label, lerp, phone, pill, W, clamp, glow, noGlow, rivalCard, cardText } from "./kit";

const r = (art as any).rise2;
const NAME = "High Rise";

/* ------------------------------------------------------------------ today */

export async function today(): Promise<Canvas[]> {
  const near = await botRun("skyline", { level: "elite", seedIndex: 1 });
  const art0 = await artFor("skyline", near.rev);
  const frame = (s: any, clock: string, share: number, finishMs?: number) => {
    const paint = (ctx: Ctx, w: number, h: number) => art0.draw(ctx, s, { width: w, height: h });
    return phone(NAME, clock, share, finishMs === undefined ? paint : finishArena(paint, finishMs));
  };
  const mid = near.states[Math.floor(near.states.length * 0.42)];
  // The signature moment today: the frame just after a perfect drop (the gold join and PERFECT pop).
  let perfect = near.states.findIndex((s: any, i: number) => i > near.states.length * 0.5 && s.lastPerfect && s.tick - s.lastPerfect === 12);
  if (perfect < 0) perfect = Math.floor(near.states.length * 0.6);
  const sig = near.states[perfect];
  const elite = await botRun("skyline", { level: "elite" });
  const win = elite.states.at(-1);
  const weak = await botRun("skyline", { level: "weak" });
  const loss = weak.states.at(-1);
  return [
    frame(mid, clock(mid.tick), mid.tick / 3600),
    frame(sig, clock(sig.tick), sig.tick / 3600),
    frame(win, "0:00", 0, 1700),
    frame(loss, clock(loss.tick), loss.tick / 3600, 1700),
  ];
}

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((3600 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};

/* ------------------------------------------------------------------ new */

export interface Floor {
  off: number; // px from the plinth's centre line (screen px at the tower's scale)
  /** A reinforcement floor (today's gold block): steel-braced, the floor above may overhang it further. */
  reinf?: boolean;
  /** Block width as a share of the standard block: wide 1.3, narrow 0.75 (weight follows width). */
  w?: number;
}

export interface Rise {
  t: number; // seconds, for the sky and sheen
  floors: Floor[];
  lean: number; // the drawn lean, radians (follows the centre of mass)
  trolley: number; // the hanging block's centre x
  ghost?: number | null; // the balance drop's x, when shown
  hang?: { reinf?: boolean; w?: number } | null;
  pop?: { text: string; k: number; color?: string } | null;
  fall?: { from: number; k: number } | null; // the floors from `from` up topple (loss)
  lives: number;
  wind?: number;
  score?: { floors: number; balanced: number; reinf: number; width: number };
  end?: "win" | "loss";
}

const FH = 16; // a floor's height (drawRise's fh at this arena height)
const CAP = 52; // the top floor's width (13 % of the width, as today)

/** The tower's centre of mass over the plinth (px), every floor weighing 1 (a heavy floor 2). */
export function comOf(floors: Floor[], from = 0): number {
  let m = 0, s = 0;
  for (let i = from; i < floors.length; i++) {
    const w = floors[i]!.w ?? 1;
    m += w;
    s += w * floors[i]!.off;
  }
  return m ? s / m : 0;
}
/** The lean drawn for a centre of mass: about 1° for every 4 px off centre, at most 7°. */
export const leanFor = (com: number) => clamp(com / 4, -7, 7) * (Math.PI / 180);
/** The base's half-width the centre of mass must stay inside (the zone bands are a share of it). */
export const BASE_HALF = 30;

export function drawRiseNew(ctx: Ctx, w: number, h: number, s: Rise): void {
  const t = s.t;
  const bottom = h - 10;
  ctx.save();
  ctx.translate(0, 40);
  r.sky(ctx, w, h - 40, t);
  r.city(ctx, w, h - 40, (h - 40) * 0.018 * (1 - Math.exp(-s.floors.length / 18)), t, { lit: 0.56, ground: bottom - 40 });
  ctx.restore();
  // the street, as today
  const asphalt = ctx.createLinearGradient(0, bottom, 0, h);
  asphalt.addColorStop(0, "#19192e");
  asphalt.addColorStop(1, "#080919");
  ctx.fillStyle = asphalt;
  ctx.fillRect(0, bottom, w, h - bottom);
  const cx = w / 2;
  const n = s.floors.length;
  const com = comOf(s.floors);
  const zone = Math.abs(com) <= BASE_HALF * 0.35 ? 0 : Math.abs(com) <= BASE_HALF * 0.75 ? 1 : 2;
  const zoneCol = ["#3DDC97", "#FFB547", "#FF5A5F"][zone]!;

  // the plinth's footprint gauge on the street: centre band, amber, red
  const gy = bottom + 3;
  const seg = (a: number, b: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(cx + a, gy, b - a, 5);
  };
  seg(-BASE_HALF * 1.25, -BASE_HALF * 0.75, "rgba(255,90,95,.85)");
  seg(-BASE_HALF * 0.75, -BASE_HALF * 0.35, "rgba(255,181,71,.85)");
  seg(-BASE_HALF * 0.35, BASE_HALF * 0.35, "rgba(61,220,151,.9)");
  seg(BASE_HALF * 0.35, BASE_HALF * 0.75, "rgba(255,181,71,.85)");
  seg(BASE_HALF * 0.75, BASE_HALF * 1.25, "rgba(255,90,95,.85)");

  // the tower, leaning about the plinth's centre
  const drawTower = (from: number, to: number, extraRot: number, dx: number, dy: number) => {
    ctx.save();
    ctx.translate(cx + dx, bottom + dy);
    ctx.rotate(s.lean + extraRot);
    for (let i = from; i < to; i++) {
      const f = s.floors[i]!;
      const depth = n - 1 - i;
      const spread = Math.min(depth, 26) * w * 0.0072;
      const width = CAP * (f.w ?? 1) + spread;
      const y = -(i + 1) * FH;
      r.block(ctx, f.off - width / 2, y, width, FH, { gold: false, seed: i + 101, sheen: t * 0.6 });
      if (f.reinf) reinforce(ctx, f.off - width / 2, y, width);
    }
    ctx.restore();
  };
  const failAt = s.fall ? s.fall.from : n;
  void failAt;
  drawTower(0, failAt, 0, 0, 0);
  if (s.fall) {
    // the top section pivots off the failing floor's edge and drops
    const k = s.fall.k;
    const pivotY = -failAt * FH;
    ctx.save();
    const side = Math.sign(comOf(s.floors, failAt)) || 1;
    const px = cx + Math.sin(s.lean) * -pivotY + side * (CAP / 2 + 6);
    const py = bottom + Math.cos(s.lean) * pivotY;
    ctx.translate(px, py);
    ctx.rotate(side * ease(k) * 0.55);
    ctx.translate(-px, -py + ease(clamp((k - 0.4) / 0.6, 0, 1)) * 60);
    drawTower(failAt, n, 0, 0, 0);
    ctx.restore();
    // the failing floor's edge flashes red
    ctx.save();
    ctx.translate(cx, bottom);
    ctx.rotate(s.lean);
    const f = s.floors[failAt - 1]!;
    ctx.strokeStyle = "#FF5A5F";
    ctx.lineWidth = 3;
    glow(ctx, "#FF5A5F", 12);
    ctx.strokeRect(f.off - (CAP + Math.min(n - failAt, 26) * w * 0.0072) / 2, -failAt * FH, CAP + Math.min(n - failAt, 26) * w * 0.0072, FH);
    ctx.restore();
  }

  // the balance point: a gold ring at the centre of mass's height, a plumb line to the street, the marker on the gauge
  const comY = (n * FH) / 2;
  const bx = cx + Math.sin(s.lean) * comY + Math.cos(s.lean) * com;
  const by = bottom - Math.cos(s.lean) * comY;
  const mx = cx + com + Math.sin(s.lean) * comY;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = zone === 0 ? "rgba(226,192,122,.9)" : zoneCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx, gy);
  ctx.stroke();
  ctx.setLineDash([]);
  glow(ctx, zoneCol, 10);
  ctx.fillStyle = "#06080F";
  ctx.strokeStyle = zone === 0 ? "#E2C07A" : zoneCol;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx, by, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = zone === 0 ? "#E2C07A" : zoneCol;
  ctx.beginPath();
  ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // the marker on the gauge
  ctx.beginPath();
  ctx.moveTo(bx, gy - 2);
  ctx.lineTo(bx - 6, gy - 11);
  ctx.lineTo(bx + 6, gy - 11);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
  void mx;

  if (!s.end) {
    // the crane and the hanging floor (today's brushes)
    const topY = bottom - n * FH * Math.cos(s.lean);
    const y = Math.min(topY - FH * 7, 250);
    const hw = CAP * (s.hang?.w ?? 1);
    const x = s.trolley - hw / 2;
    r.crane(ctx, w, 56, s.trolley, t, { x: s.trolley, y: y + FH, w: hw * 0.75 });
    ctx.strokeStyle = "rgba(225,230,245,.85)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(s.trolley, 70);
    ctx.lineTo(s.trolley, y - 7);
    ctx.moveTo(s.trolley - hw / 2 + 3, y);
    ctx.lineTo(s.trolley, y - 7);
    ctx.lineTo(s.trolley + hw / 2 - 3, y);
    ctx.stroke();
    // the balance drop: where the next floor must land to bring the centre of mass home (dashed gold outline + a rail tick)
    if (s.ghost !== null && s.ghost !== undefined) {
      const gx = s.ghost;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(226,192,122,.95)";
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - hw / 2, y, hw, FH);
      ctx.setLineDash([]);
      ctx.fillStyle = "#E2C07A";
      ctx.beginPath();
      ctx.moveTo(gx, y - 4);
      ctx.lineTo(gx - 6, y - 13);
      ctx.lineTo(gx + 6, y - 13);
      ctx.closePath();
      ctx.fill();
      label(ctx, "BALANCE", gx, y - 22, { size: 10, color: "#E2C07A" });
      ctx.restore();
    }
    r.block(ctx, x, y, hw, FH, { gold: false, seed: n + 2, sheen: t * 0.7 });
    if (s.hang?.reinf) reinforce(ctx, x, y, hw);
    if (s.hang?.w && s.hang.w !== 1) label(ctx, s.hang.w > 1 ? "WIDE" : "NARROW", s.trolley, y + FH + 12, { size: 10, color: "#D4D6DF" });
    // the wind forecast for this drop: streaks across the block and the drift it will add on the way down
    if (s.wind) {
      const d = s.wind;
      ctx.save();
      ctx.strokeStyle = "rgba(190,226,255,.85)";
      ctx.lineWidth = 2;
      for (let k = 0; k < Math.abs(d); k++) {
        const yy = y - 4 + k * 8;
        const x0 = s.trolley - d * 0 - Math.sign(d) * (hw / 2 + 26);
        ctx.beginPath();
        ctx.moveTo(x0, yy + 6);
        ctx.lineTo(x0 + Math.sign(d) * 18, yy + 6);
        ctx.lineTo(x0 + Math.sign(d) * 13, yy + 2);
        ctx.moveTo(x0 + Math.sign(d) * 18, yy + 6);
        ctx.lineTo(x0 + Math.sign(d) * 13, yy + 10);
        ctx.stroke();
      }
      // the forecast landing spot: where the floor lands if dropped now (the wind's drift), a thin tick on the top floor
      const land = s.trolley + d * 9;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(s.trolley, y + FH + 2);
      ctx.quadraticCurveTo(s.trolley, (y + topY) / 2, land, topY - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // HUD: FLOORS, IN BALANCE, REINFORCED, WIDTH and the lean gauge (today's dark band and type)
  ctx.fillStyle = "rgba(6,8,18,.94)";
  ctx.fillRect(0, 0, w, 40);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const sc = s.score ?? { floors: n - 1, balanced: 0, reinf: 0, width: 100 };
  const items: [string, string, string][] = [["FLOORS", String(sc.floors), "#fff"], ["BALANCE", String(sc.balanced), "#fff"], ["STEEL", String(sc.reinf), "#A9BED0"], ["WIDTH", `${sc.width}%`, "#fff"]];
  let lx = 10;
  for (const [name, v, col] of items) {
    ctx.font = "800 10px Archivo";
    ctx.fillStyle = "#c3c7da";
    ctx.fillText(name, lx, 21);
    const a = ctx.measureText(name).width + 4;
    ctx.font = "900 15px Archivo";
    ctx.fillStyle = col;
    ctx.fillText(v, lx + a, 21);
    lx += a + ctx.measureText(v).width + 9;
  }
  // the lean gauge, top right: the same five zones, the marker where the centre of mass is
  const g0 = w - 64, gw = 56;
  ctx.font = "800 10px Archivo";
  ctx.fillStyle = "#c3c7da";
  ctx.textAlign = "right";
  void 0;
  const cols = ["#FF5A5F", "#FFB547", "#3DDC97", "#FFB547", "#FF5A5F"];
  const bounds = [-1.25, -0.75, -0.35, 0.35, 0.75, 1.25];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = cols[i]!;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(g0 + ((bounds[i]! + 1.25) / 2.5) * gw, 17, ((bounds[i + 1]! - bounds[i]!) / 2.5) * gw - 1, 8);
  }
  ctx.globalAlpha = 1;
  const mk = g0 + clamp((com / BASE_HALF + 1.25) / 2.5, 0, 1) * gw;
  ctx.fillStyle = "#fff";
  ctx.fillRect(mk - 1.5, 12, 3, 18);

  pill(ctx, 10, h - 52, "LIVES", String(s.lives));
  if (s.wind) pill(ctx, w - 10, h - 52, "NEXT WIND", (s.wind > 0 ? "→" : "←").repeat(Math.abs(s.wind)), { right: true });
  if (s.pop && s.pop.k > 0 && s.pop.k < 1) art.pop(ctx, s.pop.text, cx, 300, s.pop.k, { size: 17, color: s.pop.color } as never);

  if (s.end) {
    const win = s.end === "win";
    ctx.fillStyle = "rgba(4,6,14,.45)";
    ctx.fillRect(0, 40, w, h - 40);
    label(ctx, win ? "BALANCED TO THE TOP" : `TIPPED AT FLOOR ${s.fall?.from ?? n}`, cx, 150, { size: 22, color: win ? "#E2C07A" : "#FFFFFF" });
    label(ctx, win ? `${sc.floors} floors · ${sc.balanced} in balance · width ${sc.width}%` : `${sc.floors} floors · last life`, cx, 180, { size: 14, color: "#D4D6DF" });
    label(ctx, win ? `${sc.reinf} steel floors landed on` : "dropped with the wind, off the steel", cx, 202, { size: 12, color: "#A9BED0" });
  }
  ctx.restore();
}

/** A reinforcement floor: steel plate, X braces and bracket arms past each side (the wider overhang it carries). */
function reinforce(ctx: Ctx, x: number, y: number, width: number) {
  ctx.save();
  ctx.fillStyle = "rgba(34,42,60,.86)";
  ctx.fillRect(x, y + 1, width, FH - 2);
  ctx.strokeStyle = "#A9BED0";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let bx = x; bx < x + width - 4; bx += 13) {
    const e = Math.min(bx + 13, x + width);
    ctx.moveTo(bx, y + 2);
    ctx.lineTo(e, y + FH - 2);
    ctx.moveTo(e, y + 2);
    ctx.lineTo(bx, y + FH - 2);
  }
  ctx.stroke();
  ctx.fillStyle = "#A9BED0";
  ctx.fillRect(x - 8, y + 1, 8, 3);
  ctx.fillRect(x + width, y + 1, 8, 3);
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 4);
  ctx.lineTo(x, y + 10);
  ctx.lineTo(x, y + 4);
  ctx.moveTo(x + width + 8, y + 4);
  ctx.lineTo(x + width, y + 10);
  ctx.lineTo(x + width, y + 4);
  ctx.fill();
  ctx.restore();
}

/** A leaning tower: floors offset in a gentle S; reinforcement floors at `steel`, wide blocks at `wide`, narrow at `narrow`. */
function tower(n: number, drift: number[], steel: number[] = [], wide: number[] = [], narrow: number[] = []): Floor[] {
  const floors: Floor[] = [];
  let off = 0;
  for (let i = 0; i < n; i++) {
    off += drift[i % drift.length]!;
    floors.push({ off: i === 0 ? 0 : off, reinf: steel.includes(i), w: wide.includes(i) ? 1.3 : narrow.includes(i) ? 0.75 : 1 });
  }
  return floors;
}

export function newFrames(): Canvas[] {
  // mid-play: 24 floors, a gentle right lean in the amber, the balance drop shown on the left
  const midFloors = tower(24, [0.4, 1.4, 0.8, -0.3, 1.6, 0.9], [7, 15], [11], [19]);
  const mid: Rise = { t: 20, floors: midFloors, lean: leanFor(comOf(midFloors)), trolley: 248, ghost: balanceX(midFloors), hang: { w: 1.3 }, lives: 3, wind: 1, score: { floors: 23, balanced: 14, reinf: 2, width: 88 } };
  // signature: the offset drop lands at the balance point and the tower rights itself
  const sigFloors = [...midFloors, { off: balanceX(midFloors) - 195 }];
  const sig: Rise = { t: 23, floors: sigFloors, lean: lerp(leanFor(comOf(midFloors)), leanFor(comOf(sigFloors)), 0.85), trolley: balanceX(midFloors), ghost: null, lives: 3, wind: 1, pop: { text: "REBALANCED", k: 0.4 }, score: { floors: 24, balanced: 15, reinf: 2, width: 88 } };
  const winFloors = tower(61, [1.1, -0.8, 0.6, -1.2, 0.9, -0.5, 0.3], [9, 18, 30, 41, 52], [20, 33], [47]);
  const win: Rise = { t: 60, floors: winFloors.slice(0, 44), lean: leanFor(comOf(winFloors)), trolley: 195, lives: 2, score: { floors: 61, balanced: 52, reinf: 5, width: 71 }, end: "win" };
  const lossFloors = tower(38, [1.3, 1.9, 0.6, 2.2, 1.4], [9], [14], [27]);
  const loss: Rise = { t: 41, floors: lossFloors, lean: leanFor(comOf(lossFloors)), trolley: 300, lives: 0, fall: { from: 26, k: 0.55 }, score: { floors: 37, balanced: 11, reinf: 1, width: 46 }, end: "loss" };
  return [
    phone(NAME, "0:38", 22 / 60, (c, w, h) => {
      drawRiseNew(c, w, h, mid);
      rivalMini(c, h);
    }),
    phone(NAME, "0:36", 24 / 60, (c, w, h) => drawRiseNew(c, w, h, sig)),
    phone(NAME, "0:00", 0, (c, w, h) => drawRiseNew(c, w, h, win)),
    phone(NAME, "0:19", 19 / 60, (c, w, h) => drawRiseNew(c, w, h, loss)),
  ];
}

/** Multiplayer: the rival's tower at a glance (race, ghost, live, Versus): its lean, the gauge zone and its floor count. */
function rivalMini(ctx: Ctx, h: number) {
  rivalCard(ctx, 10, h - 146, 156, 84, "RIVAL · LIVE", (c, x, y, w, hh) => {
    const lean = -4.5 * (Math.PI / 180);
    c.save();
    c.translate(x + 18, y + hh - 2);
    c.rotate(lean);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i === 4 ? "#A9BED0" : "#5F6A86";
      const ww = 22 - i * 0.6;
      c.fillRect(-ww / 2 + Math.sin(i * 0.7) * 1.5 - i * 0.25, -(i + 1) * 4.2, ww, 3.4);
    }
    c.restore();
    cardText(c, "FLOOR 21", x + 42, y + 8, { size: 12, weight: 900 });
    cardText(c, "leaning left", x + 42, y + 24, { size: 11, color: "#FFB547" });
    // the same five-zone gauge, the rival's marker in the amber
    const g0 = x + 42, gw = w - 44;
    const cols = ["#FF5A5F", "#FFB547", "#3DDC97", "#FFB547", "#FF5A5F"];
    const b = [-1.25, -0.75, -0.35, 0.35, 0.75, 1.25];
    for (let i = 0; i < 5; i++) {
      c.fillStyle = cols[i]!;
      c.fillRect(g0 + ((b[i]! + 1.25) / 2.5) * gw, y + 38, ((b[i + 1]! - b[i]!) / 2.5) * gw - 1, 6);
    }
    c.fillStyle = "#fff";
    c.fillRect(g0 + ((-0.6 + 1.25) / 2.5) * gw - 1.5, y + 34, 3, 14);
  });
}

/** The trolley x (screen) whose drop brings the centre of mass back to the plinth's centre line. */
export function balanceX(floors: Floor[]): number {
  const n = floors.length;
  const s = floors.reduce((a, f) => a + (f.w ?? 1) * f.off, 0);
  const m = floors.reduce((a, f) => a + (f.w ?? 1), 0);
  // the next floor's offset so (s + off) / (m + 1) = 0, held to one floor's width from the top floor
  const top = floors[n - 1]!.off;
  const off = clamp(-s, top - CAP * 0.45, top + CAP * 0.45);
  void m;
  return W / 2 + off;
}

/** The 8 s clip: a careless drop leans the tower into the amber, the balance drop brings it home. */
export function clip(fps = 15): Canvas[] {
  const frames: Canvas[] = [];
  const base = tower(22, [0.4, 1.4, 0.8, -0.3, 1.6, 0.9], [7, 15], [11], [19]);
  let floors = base.slice();
  let lean = leanFor(comOf(floors));
  const drops = [
    { at: 1.3, x: () => 262 }, // careless: lands right of the top floor
    { at: 4.2, x: () => balanceX(floorsAt(4.19)) }, // the balance drop
    { at: 6.6, x: () => W / 2 + floorsAt(6.59).at(-1)!.off }, // straight on top: balanced
  ];
  const states: { t: number; floors: Floor[] }[] = [];
  function floorsAt(t: number): Floor[] {
    for (let i = states.length - 1; i >= 0; i--) if (states[i]!.t <= t) return states[i]!.floors;
    return base;
  }
  let pop: Rise["pop"] = null;
  let popAt = -9;
  let balanced = 14;
  for (let f = 0; f < 8 * fps; f++) {
    const t = f / fps;
    for (const d of drops) {
      if (t >= d.at && !states.some((s) => s.t === d.at)) {
        const x = d.x();
        floors = [...floors, { off: x - W / 2 }];
        states.push({ t: d.at, floors });
        const c = Math.abs(comOf(floors));
        if (c <= BASE_HALF * 0.35) balanced++;
        pop = { text: d.at === 1.3 ? "LEANING" : d.at === 4.2 ? "REBALANCED" : "BALANCED", k: 0, color: d.at === 1.3 ? "#FFB547" : undefined };
        popAt = t;
      }
    }
    const target = leanFor(comOf(floors));
    lean += (target - lean) * 0.18;
    // the trolley swings along the rail; between drops it sweeps, before a drop it reaches the drop's x
    const next = drops.find((d) => d.at > t);
    let trolley = W / 2 + 120 * Math.sin(t * 2.1);
    if (next && next.at - t < 0.25) trolley = next.x();
    const ghost = t > 1.6 && t < 4.2 ? balanceX(floors) : null;
    const k = (t - popAt) / 1.2;
    frames.push(
      phone(NAME, `0:${String(38 - Math.floor(t)).padStart(2, "0")}`, (22 + t) / 60, (c, w, h) =>
        drawRiseNew(c, w, h, { t: 20 + t, floors, lean, trolley, ghost, lives: 3, wind: t < 4.2 ? 1 : -1, pop: pop && k < 1 ? { ...pop, k } : null, score: { floors: floors.length - 1, balanced, reinf: 2, width: 88 } }), 1),
    );
  }
  return frames;
}

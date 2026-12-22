import { brushes as art } from "./actionBrushes.renderer.js";
import { reducedMotion } from "./art.renderer";
import { WALL_MOVE, type FlipState } from "./flip";
import {
  skylineKindAt,
  skylineLivesLeft,
  skylineGustAt,
  skylineEnded,
  skylineFlagAt,
  skylineLandingOf,
  skylinePlanAt,
  skylineStands,
  SKY15,
  SKYLINE_PLAN_FLOOR,
  SKYLINE_PLAN_NARROW_L,
  SKYLINE_PLAN_WIDE,
  SKYLINE_RUN_TICKS,
  type SkylineState,
} from "./skyline";
type Context = CanvasRenderingContext2D;
type Size = { width: number; height: number };

// A separate scenery-only canvas below the interactive stage. Its height
// comes from the actual clearance, including any extra safe-area space.
export const actionEdges = new WeakMap<HTMLCanvasElement, Context>();
function sceneBottom(ctx: Context, W: number, H: number) {
  const layer = actionEdges.get(ctx.canvas)?.canvas;
  return layer ? H + (W * layer.height) / layer.width : H;
}
export function actionFoot(
  ctx: Context,
  W: number,
  H: number,
  paint: (c: Context, end: number) => void,
) {
  const c = actionEdges.get(ctx.canvas);
  if (!c) return;
  const scale = c.canvas.width / W;
  c.save();
  c.setTransform(scale, 0, 0, scale, 0, -H * scale);
  paint(c, sceneBottom(ctx, W, H));
  c.restore();
}

const ends = new WeakMap<Context, { state: object; start: number }>();
export const ACTION_HOLD = 2600;

// Compress the gallery's 4.4 seconds into the stage hold. Never advance a sim tick here.
export function finishAction(
  ctx: Context,
  state: object,
  W: number,
  H: number,
  game: "roof" | "moon" | "rise" | "grap",
  win: boolean,
) {
  const now = performance.now();
  let end = ends.get(ctx);
  if (end?.state !== state) ends.set(ctx, (end = { state, start: now }));
  const age = reducedMotion() ? ACTION_HOLD : now - end.start;
  const draw = game === "roof" ? art.fin4.roof : art.fin[game];
  const bottom = sceneBottom(ctx, W, H);
  const paint = (c: Context) => {
    c.save();
    draw({ ctx: c, W, H: bottom }, Math.min(4.4, age / 450), win);
    if (age >= 1980) {
      c.fillStyle = "rgba(4,6,14,.55)";
      c.fillRect(0, 0, W, bottom);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = "900 26px Archivo";
      c.fillText("RUN BANKED", W / 2, H / 2);
    }
    c.restore();
  };
  paint(ctx);
  actionFoot(ctx, W, H, paint);
}

export function actionPill(
  ctx: Context,
  x: number,
  y: number,
  label: string,
  value: string,
  right = false,
  big = false,
) {
  ctx.save();
  ctx.font = "800 11px Archivo";
  const a = ctx.measureText(label).width;
  ctx.font = big ? "900 26px Archivo" : "900 17px Archivo";
  const w = a + (value ? ctx.measureText(value).width : 34) + 30,
    h = big ? 44 : 34;
  if (right) x -= w;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = "rgba(7,8,16,.87)";
  ctx.fill();
  ctx.strokeStyle = big ? "rgba(246,215,126,.6)" : "rgba(255,255,255,.22)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = big ? "#f6d77e" : "#fff";
  ctx.fillText(value, x + a + 18, y + h / 2);
  ctx.font = "800 11px Archivo";
  ctx.fillStyle = "#d4d6df";
  ctx.fillText(label, x + 11, y + h / 2);
  ctx.restore();
}

// Only the distant rock and lighting layer is sampled down. All projected
// coordinates stay in stage units, including the Captain and wall contacts.
const caves = new WeakMap<Context, HTMLCanvasElement>();
const stillFeet = new WeakMap<Context, HTMLCanvasElement>();
export function drawCorridor(ctx: Context, s: FlipState, { width: W, height: H }: Size) {
  const c = s.corridor!;
  if (s.ended) {
    stillFeet.delete(ctx);
    return finishAction(ctx, s, W, H, "roof", !s.saves);
  }
  const reduced = reducedMotion();
  if (!reduced) stillFeet.delete(ctx);
  const t = s.tick / 60;
  const moves = [{ at: -1, to: s.side, kind: "side" }];
  if (s.side === 2) moves[0]!.kind = "flip";
  if (!s.side) moves.pop();
  if (s.flipT) {
    // In the sim the boots remain in contact for four ticks at either end.
    // Interpolate the airborne part only between those two contact ticks.
    const airborne = WALL_MOVE - 8;
    const progress = Math.max(0, Math.min(1, (WALL_MOVE - s.flipT - 4) / airborne));
    moves.push({
      at: t - (progress * WALL_MOVE) / 60,
      to: c.target,
      kind: Math.abs(s.side - c.target) === 2 ? "flip" : "side",
    });
  }
  const haz = [];
  for (const gate of c.gates.slice(Math.max(0, s.cursor - 1), s.cursor + 4)) {
    for (let wall = 0; wall < 4; wall++)
      if (wall !== gate.open)
        haz.push({
          wall,
          kind: gate.lava && !wall ? "lava" : "spikes",
          a: gate.at / 60,
          b: gate.until / 60,
        });
  }
  const p = { ctx, W, H };
  ctx.save();
  let cave = caves.get(ctx);
  if (!cave) caves.set(ctx, (cave = document.createElement("canvas")));
  const ratio = Math.min(1, Math.sqrt(140000 / (W * H)));
  const end = sceneBottom(ctx, W, H);
  const width = Math.ceil(W * ratio),
    height = Math.ceil(end * ratio);
  if (width !== cave.width || height !== cave.height) {
    cave.width = width;
    cave.height = height;
  }
  const layer = cave.getContext("2d", { alpha: false })!;
  layer.setTransform(width / W, 0, 0, height / end, 0, 0);
  const next = c.gates[s.cursor];
  const scene = art.roof4.scene({ ctx: layer, W, H }, t, {
    moves,
    haz,
    play: true,
    bleed: end - H,
    route: next,
  });
  ctx.drawImage(cave, 0, 0, W, end);
  actionFoot(ctx, W, H, (foot) => {
    // Freeze only the clearance pixels. ResizeObserver can clear the canvas
    // even at the same size, so keep a copy to repaint after a reset.
    const still = stillFeet.get(ctx);
    const { width, height } = foot.canvas;
    if (still && still.width === width && still.height === height) {
      foot.resetTransform();
      foot.drawImage(still, 0, 0);
      return;
    }
    foot.drawImage(cave, 0, 0, W, end);
    if (reduced) {
      const copy = document.createElement("canvas");
      copy.width = width;
      copy.height = height;
      copy.getContext("2d")!.drawImage(foot.canvas, 0, 0);
      stillFeet.set(ctx, copy);
    }
  });
  art.roof4.hero(p, t, scene, {
    draw: (c, q, size, rot) => {
      // The lit brush rotates the complete figure about its soles. An
      // upright screen-space crop here cuts through the leaning helmet.
      art.captainBackLit(c, q.x, q.y, size, t * 14, { t, rot: -rot });
    },
  });
  if (c.hit >= 0 && s.tick - c.gates[c.hit]!.at < 18) {
    ctx.strokeStyle = "#ef5844";
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, W, H);
  }
  const landing = c.gates.find((g) => g.at >= c.lastLanding && g.at - c.lastLanding <= 9);
  if (!reduced && !s.flipT && c.lastLanding > 0) {
    const perfect = landing && landing.open === s.side;
    // Keep the 18 px rise between WALL and FLOW, clear of the route and helmet.
    if (perfect || s.side)
      art.pop(
        ctx,
        perfect ? "PERFECT" : "WALL RUN",
        W / 2,
        38,
        (s.tick - c.lastLanding) / 28,
        { size: 16 },
      );
  }
  actionPill(ctx, 10, 10, "WALL", "");
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === c.target ? "#f6d77e" : "#626478";
    ctx.fillRect(57 + [0, 9, 0, -9][i]!, 26 + [9, 0, -9, 0][i]!, 6, 6);
  }
  actionPill(ctx, W - 10, 10, "FLOW", "×" + s.streak, true, true);
  ctx.restore();
}

/**
 * Shared horizontal camera for the full crane track and the landing test.
 * One scale and origin per drop. Preserve the ratios of narrow and wide
 * pieces, and keep both ends of the 390 px track visible on thin towers.
 */
export function riseView(s: SkylineState, W: number, H: number) {
  const support = s.blocks[s.placed]!;
  const track = 390 * 256;
  // skylineRev 15: closer in, so the exposed roof and its supports read; a pair keeps one scale from its roof to its wide floor.
  const land = s.pairs ? skylineLandingOf(s) : support;
  const k = s.pairs
    ? Math.min(W / track, (W * PAIRS_SHARE) / (s.pairs.bw > 0 ? s.pairs.roof : support.w))
    : Math.min(W / track, Math.round(W * 0.13) / support.w);
  const centre = land.x + land.w / 2;
  const origin = Math.min(W - track * k, Math.max(0, W / 2 - centre * k));
  const fh = Math.max(11, Math.round((H - 40) * 0.021));
  const top = 40 + Math.round((H - 40) * 0.4);
  const project = (x: number) => origin + x * k;
  return { project, k, fh, top, centre: project(centre) };
}

const drops = new WeakMap<Context, { count: number; tick: number }>();

/* skylineRev 15 (22 Dec 2026): the pairs, drawn plainly; every edge is the sim's own. */

/** The roof's share of the view's width at most. */
const PAIRS_SHARE = 0.36;
const STEEL = "#e9a23b";
const STEEL_DARK = "#5b3510";

/** Braced steel over a box: the supports' only look. */
function steelBox(ctx: Context, x: number, y: number, w: number, h: number) {
  if (w < 0.5) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = STEEL_DARK;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let at = x; at < x + w; at += h) {
    ctx.moveTo(at, y);
    ctx.lineTo(at + h, y + h);
    ctx.moveTo(at + h, y);
    ctx.lineTo(at, y + h);
  }
  ctx.stroke();
  ctx.fillStyle = STEEL;
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.restore();
}

/** The supports beside floor `i`: out as soon as its narrow floor lands, and kept under the wide floor on them. */
function drawSteel(ctx: Context, s: SkylineState, i: number, project: (x: number) => number, k: number, y: number, fh: number) {
  const steel = s.pairs!.steel;
  for (let n = 0; n < steel.length; n += 3) if (steel[n] === i) steelBox(ctx, project(steel[n + 1]!), y, steel[n + 2]! * k, fh);
}

/** Before a narrow floor drops: the part of the roof its supports can cover, dashed along the roof's edge. */
function drawReach(ctx: Context, s: SkylineState, project: (x: number) => number, k: number, top: number) {
  const kind = skylinePlanAt(s, s.placed);
  if (kind === SKYLINE_PLAN_FLOOR || kind === SKYLINE_PLAN_WIDE) return;
  const on = skylineLandingOf(s);
  const reach = on.w - s.w;
  const from = project(kind === SKYLINE_PLAN_NARROW_L ? on.x : on.x + on.w - reach);
  ctx.save();
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(from, top - 2);
  ctx.lineTo(from + reach * k, top - 2);
  ctx.stroke();
  ctx.restore();
}

/** The folded supports on a hanging narrow floor, inside its marked end. */
function drawFolded(ctx: Context, kind: number, x: number, y: number, w: number, h: number) {
  if (kind === SKYLINE_PLAN_FLOOR || kind === SKYLINE_PLAN_WIDE) return;
  const at = Math.max(3, Math.min(14, w / 4));
  steelBox(ctx, kind === SKYLINE_PLAN_NARROW_L ? x : x + w - at, y, at, h);
}

/** What the last drop lost, falling away from the edge it broke off at (display only; not under reduced motion). */
const hung = new WeakMap<Context, { placed: number; tick: number; x: number; w: number; cut: { x: number; w: number; tick: number }[] }>();
function drawOffcut(ctx: Context, s: SkylineState, project: (x: number) => number, k: number, top: number, fh: number) {
  let was = hung.get(ctx);
  if (!was || was.tick > s.tick) was = { placed: s.placed, tick: s.tick, x: s.x, w: s.w, cut: [] };
  if (s.placed > was.placed) {
    const b = s.blocks[s.placed]!;
    was.cut = [];
    // A perfect ordinary floor grows, so nothing of it is off the edge.
    if (was.x < b.x && was.x + was.w > b.x) was.cut.push({ x: was.x, w: b.x - was.x, tick: s.tick });
    if (was.x + was.w > b.x + b.w && was.x < b.x + b.w) was.cut.push({ x: b.x + b.w, w: was.x + was.w - b.x - b.w, tick: s.tick });
    was.cut = was.cut.filter((c) => c.w > 1_024);
  }
  hung.set(ctx, { placed: s.placed, tick: s.tick, x: s.x, w: s.w, cut: was.cut });
  if (reducedMotion()) return;
  ctx.fillStyle = "rgba(169,190,208,.8)";
  for (const c of was.cut) {
    const age = s.tick - c.tick;
    if (age < 30) ctx.fillRect(project(c.x), top + (age * age) / 4, c.w * k, fh);
  }
}

/** FLOORS, and the next three floors of the plan: narrow ones with their steel on its side. */
function drawPairsHud(ctx: Context, s: SkylineState, W: number, r: typeof art.rise2) {
  ctx.font = "800 10px Archivo";
  ctx.fillStyle = "#c3c7da";
  ctx.fillText("FLOORS", 10, 21);
  ctx.fillStyle = "#fff";
  ctx.font = "900 17px Archivo";
  ctx.fillText(`${s.placed}/${SKY15.floors}`, 56, 21);
  const from = W - 150;
  ctx.font = "800 10px Archivo";
  ctx.fillStyle = "#c3c7da";
  ctx.fillText("NEXT", from - 32, 21);
  for (let n = 0; n < 3; n++) {
    if (s.placed + 1 + n >= SKY15.floors) break;
    const kind = skylinePlanAt(s, s.placed + 1 + n);
    const w = kind === SKYLINE_PLAN_FLOOR ? 32 : kind === SKYLINE_PLAN_WIDE ? 42 : 24;
    const x = from + n * 50 + (42 - w) / 2;
    r.block(ctx, x, 15, w, 12, { gold: false, seed: 1 });
    if (kind !== SKYLINE_PLAN_FLOOR && kind !== SKYLINE_PLAN_WIDE) steelBox(ctx, kind === SKYLINE_PLAN_NARROW_L ? x : x + w - 7, 15, 7, 12);
  }
}
export function drawRise(ctx: Context, s: SkylineState, { width: W, height: H }: Size) {
  if (s.pairs ? skylineEnded(s) : s.missed || s.tick >= SKYLINE_RUN_TICKS) return finishAction(ctx, s, W, H, "rise", skylineStands(s));
  const r = art.rise2;
  const t = reducedMotion() ? 0 : s.tick / 60;
  const { project, k, top, fh, centre } = riseView(s, W, H);
  ctx.save();
  ctx.translate(0, 40);
  r.sky(ctx, W, H - 40, t);
  // Anchor the street and near skyline together. Only the distant roofs drift.
  const bottom = H - 10;
  const parallax = (H - 40) * 0.018 * (1 - Math.exp(-s.placed / 18));
  r.city(ctx, W, H - 40, parallax, t, { lit: 0.56, ground: bottom - 40 });
  ctx.restore();
  ctx.save();
  // Only the top slab can receive a drop. Below its exact footprint,
  // the facade spreads toward the camera like the gallery's plinth.
  // Continue it under the starting slab without awarding extra floors.
  const street = (c: Context, end: number) => {
    const asphalt = c.createLinearGradient(0, bottom, 0, end);
    asphalt.addColorStop(0, "#19192e");
    asphalt.addColorStop(1, "#080919");
    c.fillStyle = asphalt;
    c.fillRect(0, bottom, W, end - bottom);
    for (let x = 18; x < W; x += 53) {
      const glow = c.createRadialGradient(x, bottom, 0, x, bottom, 18);
      glow.addColorStop(0, "rgba(255,184,93,.22)");
      glow.addColorStop(1, "rgba(255,147,75,0)");
      c.fillStyle = glow;
      c.fillRect(x - 18, bottom, 36, 18);
    }
  };
  street(ctx, sceneBottom(ctx, W, H));
  actionFoot(ctx, W, H, street);
  ctx.beginPath();
  ctx.rect(0, top, W, bottom - top);
  ctx.clip();
  const cap = s.blocks[s.placed]!.w * k;
  for (let depth = 0; top + depth * fh < bottom; depth++) {
    const i = s.placed - depth;
    const b = s.blocks[Math.max(i, 0)]!;
    const centreOffset = project(b.x + b.w / 2) - centre;
    const spread = depth * W * 0.0072;
    const width = cap + spread;
    const mid = centre + Math.max(-spread * 0.24, Math.min(spread * 0.24, centreOffset));
    if (!depth) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(mid - width / 2, top, width, fh);
      ctx.clip();
    }
    r.block(ctx, mid - width / 2, top + depth * fh, width, fh, {
      gold: i > 0 && skylineKindAt(s, i - 1) === 1,
      seed: i + 101,
      sheen: t * 0.6,
    });
    if (!depth) ctx.restore();
    if (s.pairs && i > 0) drawSteel(ctx, s, i, project, k, top + depth * fh, fh);
  }
  ctx.restore();
  if (s.pairs) drawReach(ctx, s, project, k, top);
  const x = project(s.x),
    w = s.w * k,
    y = top - fh * 7,
    gold = skylineKindAt(s, s.placed) === 1;
  const trolley = x + w / 2;
  const jibY = 56;
  r.crane(ctx, W, jibY, trolley, t, { x: trolley, y: y + fh, w: w * 0.75 });
  // Both slings end inside the projected slab, even after a narrow cut.
  const span = Math.max(0, w / 2 - 3);
  ctx.save();
  ctx.strokeStyle = "rgba(225,230,245,.85)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(trolley, jibY + 14);
  ctx.lineTo(trolley, y);
  ctx.moveTo(trolley - span, y);
  ctx.lineTo(trolley, y - 7);
  ctx.lineTo(trolley + span, y);
  ctx.stroke();
  ctx.restore();
  // Even the final sliver must not spill a window or a bevel beyond
  // the projected hit edges.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, fh);
  ctx.clip();
  r.block(ctx, x, y, w, fh, { seed: s.placed + 2, gold, glow: gold, sheen: t * 0.7 });
  if (s.pairs) drawFolded(ctx, skylinePlanAt(s, s.placed), x, y, w, fh);
  ctx.restore();
  if (s.pairs) drawOffcut(ctx, s, project, k, top, fh);
  ctx.fillStyle = "rgba(6,8,18,.94)";
  ctx.fillRect(0, 0, W, 40);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (s.pairs) drawPairsHud(ctx, s, W, r);
  else for (const [i, label] of ["BLOCKS", "STREAK", "GOLD", "NEXT"].entries()) {
    const left = 10 + i * W * 0.245;
    ctx.font = "800 10px Archivo";
    ctx.fillStyle = "#c3c7da";
    ctx.fillText(label, left, 21);
    const at = left + ctx.measureText(label).width + 5;
    if (i === 3) {
      const next = skylineKindAt(s, s.placed + 1);
      r.block(ctx, at, 15, next === 2 ? 20 : next === 3 ? 40 : 31, 12, {
        gold: next === 1,
        seed: 1,
      });
    } else {
      ctx.fillStyle = i === 2 ? "#f6d77e" : "#fff";
      ctx.font = "900 17px Archivo";
      ctx.fillText(String([s.placed, s.streak, s.golds][i]), at, 21);
    }
  }
  let drop = drops.get(ctx);
  if (!drop || s.placed !== drop.count || drop.tick > s.tick) {
    drops.set(ctx, (drop = { count: s.placed, tick: s.tick }));
  }
  if (!reducedMotion() && s.placed && s.tick - drop.tick < 60) {
    const placed = s.blocks[s.placed]!;
    const mid = project(placed.x + placed.w / 2);
    // skylineRev 15: the word keeps off the open steel.
    const steelLeft = s.pairs && s.pairs.bw > 0 && s.pairs.bx < placed.x;
    const side =
      s.pairs?.bw ? (steelLeft ? Math.min(W - 55, project(placed.x + placed.w) + 55) : Math.max(55, project(placed.x) - 55)) : mid > W / 2
        ? Math.max(55, project(placed.x) - 55)
        : Math.min(W - 55, project(placed.x + placed.w) + 55);
    const age = (s.tick - drop.tick) / 60;
    const perfect = s.lastPerfect && Math.abs(s.lastPerfect - drop.tick) < 6;
    if (s.lastKind === 1) art.pop(ctx, "GOLD", side, top - 18, age, { size: 15 });
    if (perfect) {
      art.pop(ctx, "PERFECT", side, top + 6, age, { size: 14 });
      ctx.strokeStyle = "rgba(246,215,126," + (1 - age) + ")";
      ctx.beginPath();
      ctx.ellipse(
        mid,
        top + fh / 2,
        (placed.w * k) / 2 + age * 28,
        fh / 2 + age * 12,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
  }
  const wind = skylineGustAt(s, s.tick);
  const soon = s.pairs && !wind ? skylineFlagAt(s, s.tick) : 0;
  actionPill(ctx, 8, H - 44, "LIVES", String(skylineLivesLeft(s)));
  if (soon) actionPill(ctx, W - 8, H - 44, "WIND SOON", soon < 0 ? "←" : "→", true);
  if (wind) actionPill(ctx, W - 8, H - 44, "WIND", wind < 0 ? "←" : "→", true);
  ctx.restore();
}

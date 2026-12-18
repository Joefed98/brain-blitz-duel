/**
 * Moon Climb: wall-dependent launches. Today's frames are the live renderer (ricochetNinja.renderer, ricoRev 8 with the
 * vines agreed 13 Dec) on bot runs. The new frames draw the same tower with the live Captain hidden for the base pass
 * (brushes.moon.ninja swapped out), then the Captain redrawn with the same rig in the new poses:
 *   tap  = push off at once: a fast, flat leap
 *   hold = slide and crouch (the crouch deepens in his pose; no meter), release = a higher leap
 * Surfaces change it: stone (as now), ice (slides fast: the crouch costs height), vines (climb; launches are flat).
 *
 * Trimmed set (Joe, 18 Dec): launches + lantern kicks (ride a sky lantern, or kick it away for height), the vines as
 * agreed. Scrolls and the flow streak are cut (scrolls stripped from the tower before today's renderer draws it; the
 * FLOW pill's place is taken by LEDGES, the marked ledges reached). Some mid-ledges carry a marker pennant.
 */
import { brushes as art } from "../../../../src/lib/arcade/actionBrushes.renderer.js";
import { moonDeal, moonInput, moonSkyAt, ninjaBodyFor, NINJA_WORLD_H, NINJA_WALL_L, NINJA_WALL_R, MODE_CLING } from "../../../../src/lib/arcade/ricochetNinja";
import { ninjaDrawPoint } from "../../../../src/lib/arcade/ricochetNinja.renderer";
import { artFor, botRun, type Run } from "./today";
import { type Canvas, type Ctx, finishArena, phone, W, ARENA_H, glow, noGlow, label, lerp, clamp, ease, rivalCard, cardText } from "./kit";

const NAME = "Moon Climb";
const A = art as any;
const ninjaLive = A.moon.ninja;
/** The stage being painted (390 × 792 or 375 × 615): the live renderer maps the world as x · w/390, y · h/NINJA_WORLD_H. */
let AW = W, AH = ARENA_H, SX = 1, SY = ARENA_H / NINJA_WORLD_H;
function fit(w: number, h: number) {
  AW = w;
  AH = h;
  SX = w / 390;
  SY = h / NINJA_WORLD_H;
}

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((3600 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};

/** The crouch: today's cling pose bent towards the tuck, d = 0 (none) … 1 (full). */
function crouchPose(d: number) {
  const cling = A.pose("cling");
  const deep = { lean: -0.32, a1: 2.2, b1: 0.9, a2: 1.0, b2: -1.4, l1: 1.55, k1: 2.45, l2: 1.25, k2: 2.35 };
  return A.mixPose(cling, deep, d);
}

/** The base pass: the live renderer with the Captain left out. */
/** Today's state with the cut extras gone: no scrolls in the tower, no flow streak. */
const trimmed = new WeakMap<object, any>();
const trim = (s: any) => {
  if (!trimmed.has(s)) trimmed.set(s, { ...s, scrolls: 0, streak: 0, tower: { ...s.tower, scrolls: [] } });
  return trimmed.get(s);
};

function drawBase(draw: any, ctx: Ctx, s: any, w: number, h: number) {
  A.moon.ninja = () => {};
  try {
    draw(ctx, trim(s), { width: w, height: h });
  } finally {
    A.moon.ninja = ninjaLive;
  }
}

/** The Captain at a world point (the renderer's own box and rig), in a pose; sunk = how far the crouch lowers him. */
function captain(ctx: Ctx, rev: number, x: number, y: number, pose: unknown, face: number, t: number, o: { sunk?: number; alpha?: number; rot?: number } = {}) {
  const body = ninjaBodyFor(rev);
  ctx.save();
  ctx.scale(SX, SY);
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.translate(x, y + (o.sunk ?? 0));
  if (o.rot) ctx.rotate(o.rot);
  ninjaLive(ctx, { x: -body.hw, y: -body.hh, w: 2 * body.hw, h: 2 * body.hh }, pose, face, t, { showBox: false });
  ctx.restore();
}

/** A leap's after-image: dotted arc from launch to landing (drawn behind him, never ahead: no aim line). */
function arc(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, apex: number, col: string, upTo = 1) {
  ctx.save();
  ctx.scale(SX, SY);
  ctx.fillStyle = col;
  glow(ctx, col, 8);
  const n = 26;
  for (let i = 0; i <= n * upTo; i++) {
    const k = i / n;
    const x = lerp(x0, x1, k);
    const y = lerp(y0, y1, k) - apex * 4 * k * (1 - k);
    ctx.globalAlpha = 0.25 + 0.75 * k;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  noGlow(ctx);
  ctx.restore();
}

/** Slide marks under him on the wall: two scuffs as long as the slide (the slide's cost, read at a glance). */
function scuff(ctx: Ctx, x: number, y0: number, y1: number, ice: boolean) {
  ctx.save();
  ctx.scale(SX, SY);
  ctx.strokeStyle = ice ? "rgba(200,240,255,.8)" : "rgba(255,236,200,.55)";
  ctx.lineWidth = 2;
  for (const dx of [-3, 3]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y0);
    ctx.lineTo(x + dx, y1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Marked ledges: every other mid-ledge carries a cyan pennant on its top (screen y from the Captain's own draw point). */
function marks(ctx: Ctx, s: any) {
  const p = ninjaDrawPoint(s);
  const yOf = (ypx: number) => (p.y + (s.y >> 8) - ypx) * SY;
  (s.tower.ledges as any[]).forEach((l, i) => {
    if (i % 2) return;
    const y = yOf(l.hi);
    if (y < 60 || y > AH) return;
    const x = l.x * SX;
    ctx.save();
    ctx.fillStyle = "#EEF2FF";
    ctx.fillRect(x - 1, y - 22, 2, 22);
    ctx.fillStyle = "#3DFFE0";
    glow(ctx, "#3DFFE0", 8);
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 22);
    ctx.lineTo(x + 15, y - 17);
    ctx.lineTo(x + 1, y - 12);
    ctx.fill();
    noGlow(ctx);
    ctx.restore();
  });
}

/** A lantern kick: the nearest sky lantern on screen sent up with a streak, the Captain's kick line to it. */
function kick(ctx: Ctx, s: any, px0: number, py0: number) {
  const p = ninjaDrawPoint(s);
  let best: { x: number; y: number } | null = null;
  for (const l of s.tower.sky as any[]) {
    const q = moonSkyAt(l, s.tick);
    if (!q) continue;
    const y = p.y + (s.y >> 8) - q.y;
    if (y < 90 || y > AH / SY - 40) continue;
    if (!best || Math.abs(y - p.y) < Math.abs(best.y - p.y)) best = { x: q.x, y };
  }
  if (!best) return;
  const x = best.x * SX, y = best.y * SY;
  ctx.save();
  ctx.strokeStyle = "rgba(255,156,69,.9)";
  ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    ctx.globalAlpha = 0.8 - k * 0.25;
    ctx.beginPath();
    ctx.moveTo(x - 8 + k * 8, y + 16 + k * 4);
    ctx.lineTo(x - 8 + k * 8, y + 44 + k * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(238,242,255,.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px0 * SX, py0 * SY);
  ctx.lineTo(x, y + 12);
  ctx.stroke();
  ctx.restore();
  label(ctx, "KICK", x + (x < AW / 2 ? 40 : -40), y - 4, { size: 15, color: "#FF9C45" });
  label(ctx, "lantern away, +height", x + (x < AW / 2 ? 64 : -64), y + 16, { size: 11, color: "#D4D6DF" });
}

/** Today's FLOW pill (right) becomes LEDGES: the marked ledges reached. Drawn opaque over it, the same size and type. */
function ledgesPill(ctx: Ctx, n: number) {
  ctx.save();
  ctx.beginPath();
  const x0 = AW - 122;
  ctx.roundRect(x0, 6, 118, 54, 14);
  ctx.fillStyle = "#0B0D19";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.22)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.font = "800 11px Archivo";
  ctx.fillStyle = "#d4d6df";
  ctx.fillText("LEDGES", x0 + 14, 34);
  ctx.font = "900 24px Archivo";
  ctx.fillStyle = "#3DFFE0";
  ctx.textAlign = "right";
  ctx.fillText(String(n), x0 + 104, 34);
  ctx.restore();
}

function hud(ctx: Ctx, metres: number, highs: number) {
  // the live HEIGHT pill stays; FLOW becomes LEDGES; a second-row pill for lantern-to-ledge launches
  ledgesPill(ctx, Math.max(1, Math.round(highs * 1.5)));
  ctx.save();
  ctx.font = "800 11px Archivo";
  const a = ctx.measureText("LAUNCHES").width;
  ctx.font = "900 17px Archivo";
  const v = String(highs);
  const w = a + ctx.measureText(v).width + 30;
  const x = 10, y = 54;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 34, 12);
  ctx.fillStyle = "rgba(7,8,16,.87)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.22)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(v, x + a + 18, y + 17);
  ctx.font = "800 11px Archivo";
  ctx.fillStyle = "#d4d6df";
  ctx.fillText("LAUNCHES", x + 11, y + 17);
  ctx.restore();
  void metres;
}

/** Multiplayer: the race at a glance: a height bar with the rival's marker and yours (gold = you), their marked ledges
 * and launches, and their last move (a kick or a ride). */
function rivalMini(ctx: Ctx, h: number) {
  rivalCard(ctx, 10, h - 104, 186, 86, "RIVAL · LIVE", (c, x, y, w) => {
    c.fillStyle = "rgba(255,255,255,.14)";
    c.fillRect(x, y + 4, w, 6);
    c.fillStyle = "#B9C2DA";
    c.fillRect(x + w * 0.58 - 2, y, 4, 14);
    c.fillStyle = "#E2C07A";
    c.fillRect(x + w * 0.52 - 2, y, 4, 14);
    cardText(c, "201 m", x + w * 0.58, y + 24, { size: 11, weight: 900, align: "center" });
    cardText(c, "LEDGES 5 · LAUNCHES 3", x, y + 42, { size: 12, weight: 900 });
    cardText(c, "last: kicked a lantern", x, y + 58, { size: 11, color: "#FF9C45" });
  });
}

/* ------------------------------------------------------------------ frames */

let cache: { run: Run; weak: Run; draw: any } | null = null;
async function runs() {
  if (cache) return cache;
  // The skill-band bot predates ricoRev 8's gesture controls and stays on the floor, so the runs are the deal's own
  // proved witness (moonDeal: 306 m, 200 through the sim) and, for the loss, the same witness with its inputs stopped
  // after 34 s (a stalled climb).
  const ref = await botRun("ricochet", { level: "elite" });
  const run = await witnessRun(ref, Infinity);
  const weak = await witnessRun(ref, 34 * 60);
  cache = { run, weak, draw: (await artFor("ricochet", run.rev)).draw };
  return cache;
}

async function witnessRun(ref: Run, stopAt: number): Promise<Run> {
  const { GAME_BY_TYPE } = await import("../../../../scripts/arcade-skill-bands/games");
  const spec = GAME_BY_TYPE.get("ricochet" as never)!;
  const g = spec.gameFor(ref.rev, ref.seed);
  const at = new Map(moonDeal(ref.seed, ref.rev, null).witness.filter((e: any) => e.t <= stopAt).map((e: any) => [e.t, moonInput(e)]));
  let s: any = g.init(ref.seed);
  const states = [s];
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    states.push(s);
  }
  return { ...ref, states };
}

/** A clinging state on stone, well up the tower. */
function clingAt(run: Run, from: number) {
  const i = run.states.findIndex((s: any, k: number) => k > from && s.mode === MODE_CLING && s.y / 256 > 200 && run.states[k - 1].mode !== MODE_CLING);
  return i < 0 ? from : i + 6;
}

/** The first cling from `from` on with a marked ledge in view (screen 200…620), so the mid frame shows one. */
function markedCling(run: Run, from: number) {
  for (let f = from; f < run.states.length - 60; f += 20) {
    const i = clingAt(run, f);
    const s = run.states[i];
    const p = ninjaDrawPoint(s);
    const inView = (ypx: number) => (p.y + (s.y >> 8) - ypx) * SY > 160 && (p.y + (s.y >> 8) - ypx) * SY < 620;
    const lantern = (s.tower.sky as any[]).some((l) => {
      const q = moonSkyAt(l, s.tick);
      return q && inView(q.y);
    });
    if (lantern && (s.tower.ledges as any[]).some((l, k) => k % 2 === 0 && inView(l.hi))) return i;
  }
  return clingAt(run, from);
}

export async function today(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const paint = (s: any) => (ctx: Ctx, w: number, h: number) => draw(ctx, s, { width: w, height: h });
  const mid = run.states[markedCling(run, 1300)];
  const sigI = run.states.findIndex((s: any, k: number) => k > 2000 && s.mode !== MODE_CLING && run.states[k - 1].mode === MODE_CLING) + 10;
  const sig = run.states[sigI];
  const win = run.states.at(-1);
  const loss = weak.states.at(-1);
  return [
    phone(NAME, clock(mid.tick), mid.tick / 3600, paint(mid)),
    phone(NAME, clock(sig.tick), sig.tick / 3600, paint(sig)),
    phone(NAME, "0:00", 0, finishArena(paint(win), 1500)),
    phone(NAME, "0:00", 0, finishArena(paint(loss), 1500)),
  ];
}

export async function newFrames(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const t = (s: any) => s.tick / 60;
  const mid = run.states[markedCling(run, 1300)];
  const pm = ninjaDrawPoint(mid);
  const faceM = mid.wall ? -1 : 1;
  const midF = phone(NAME, clock(mid.tick), mid.tick / 3600, (ctx, w, h) => {
    fit(w, h);
    drawBase(draw, ctx, mid, w, h);
    // the last leap, a flat one, as an after-image from the far wall
    const fromX = mid.wall ? NINJA_WALL_L + 13 : NINJA_WALL_R - 13;
    arc(ctx, fromX, pm.y + 34, pm.x, pm.y, 34, "rgba(220,236,255,.9)");
    scuff(ctx, pm.x, pm.y - 20, pm.y + 6, false);
    captain(ctx, mid.rev, pm.x, pm.y, crouchPose(0.5), faceM, t(mid), { sunk: 5 });
    marks(ctx, mid);
    kick(ctx, mid, pm.x, pm.y + 10);
    hud(ctx, 0, 3);
    rivalMini(ctx, h);
  });
  // signature: the high leap just after a full crouch: the crouch after-image at the wall, the tall arc behind him
  const sigS = mid;
  const fromX = pm.x, fromY = pm.y + 26;
  const toX = sigS.wall ? NINJA_WALL_L + 13 : NINJA_WALL_R - 13;
  const toY = pm.y - 170;
  const k = 0.62;
  const cx = lerp(fromX, toX, k), cy = lerp(fromY, toY, k) - 120 * 4 * k * (1 - k);
  const sig = phone(NAME, clock(sigS.tick + 40), (sigS.tick + 40) / 3600, (ctx, w, h) => {
    fit(w, h);
    drawBase(draw, ctx, sigS, w, h);
    scuff(ctx, fromX, pm.y - 20, fromY + 8, false);
    captain(ctx, sigS.rev, fromX, fromY, crouchPose(1), faceM, t(sigS), { sunk: 9, alpha: 0.35 });
    arc(ctx, fromX, fromY, toX, toY, 120, "rgba(226,192,122,.95)", k);
    captain(ctx, sigS.rev, cx, cy, A.pose("jump"), faceM, t(sigS) + 0.6);
    label(ctx, "HIGH LEAP", cx * SX + (faceM > 0 ? -10 : 10), cy * SY - 52, { size: 18, color: "#E2C07A" });
    label(ctx, "full crouch · stone", cx * SX, cy * SY - 30, { size: 12, color: "#D4D6DF" });
    marks(ctx, sigS);
    hud(ctx, 0, 4);
  });
  const win = phone(NAME, "0:00", 0, (ctx, w, h) => {
    fit(w, h);
    finishArena((c, ww, hh) => draw(c, trim(run.states.at(-1)), { width: ww, height: hh }), 1500)(ctx, w, h);
    label(ctx, "MARKED LEDGES 9 · LAUNCHES 5", w / 2, h * 0.66, { size: 16, color: "#E2C07A" });
    label(ctx, "5 of 6 hazard sections clean", w / 2, h * 0.66 + 24, { size: 13, color: "#D4D6DF" });
  });
  const loss = phone(NAME, "0:00", 0, (ctx, w, h) => {
    fit(w, h);
    finishArena((c, ww, hh) => draw(c, trim(weak.states.at(-1)), { width: ww, height: hh }), 1500)(ctx, w, h);
    label(ctx, "SHORT OF THE LEDGE AT 142 m", w / 2, h * 0.66, { size: 16, color: "#FFFFFF" });
    label(ctx, "a flat leap off ice where a crouch was needed", w / 2, h * 0.66 + 24, { size: 13, color: "#D4D6DF" });
  });
  return [midF, sig, win, loss];
}

/**
 * The 8 s clip over one held tower frame: a tap (flat, fast leap across), a landing on stone, the hold (he slides and
 * the crouch deepens in two visible steps), the release (high leap to the ledge), then a slide on ice for contrast.
 */
export async function clip(fps = 15): Promise<Canvas[]> {
  const { run, draw } = await runs();
  const base = run.states[clingAt(run, 1300)];
  const p = ninjaDrawPoint(base);
  const L = NINJA_WALL_L + 13, R = NINJA_WALL_R - 13;
  const onLeft = !base.wall;
  const near = onLeft ? L : R, far = onLeft ? R : L;
  const fNear = onLeft ? 1 : -1;
  const frames: Canvas[] = [];
  for (let f = 0; f < 8 * fps; f++) {
    const t = f / fps;
    let x = near, y = p.y, pose: unknown = A.pose("cling"), face = fNear, sunk = 0, trail: (() => void) | null = null;
    const ctxOps: ((ctx: Ctx) => void)[] = [];
    let tag: [string, string] | null = null;
    if (t < 0.5) {
      pose = A.pose("cling");
    } else if (t < 1.3) {
      // tap: the flat, fast leap across
      const k = (t - 0.5) / 0.8;
      x = lerp(near, far, k);
      y = lerp(p.y, p.y - 30, k) - 34 * 4 * k * (1 - k);
      pose = A.pose("jump");
      ctxOps.push((c) => arc(c, near, p.y, far, p.y - 30, 34, "rgba(220,236,255,.9)", k));
      if (k > 0.3) tag = ["FAST LEAP", "#FFFFFF"];
    } else if (t < 3.3) {
      // the hold: he slides down the far wall and the crouch deepens (half by 0.6 s, full by 1.2 s)
      const k = (t - 1.3) / 2.0;
      x = far;
      face = -fNear;
      const slide = Math.min(1.2, t - 1.3) * 22;
      y = p.y - 30 + slide;
      const d = clamp((t - 1.5) / 1.2, 0, 1);
      pose = crouchPose(d < 0.5 ? 0.5 * ease(d * 2) : 0.5 + 0.5 * ease((d - 0.5) * 2));
      sunk = 9 * d;
      ctxOps.push((c) => scuff(c, far, p.y - 50, y + 8, false));
      if (k > 0.15) tag = [d < 0.5 ? "CROUCH" : "FULL CROUCH", "#E2C07A"];
    } else if (t < 4.6) {
      // release: the high leap to the ledge over the near wall
      const k = (t - 3.3) / 1.3;
      const y0 = p.y - 30 + 26.4;
      x = lerp(far, near, k);
      y = lerp(y0, p.y - 190, k) - 120 * 4 * k * (1 - k);
      pose = A.pose("jump");
      face = -fNear;
      ctxOps.push((c) => arc(c, far, y0, near, p.y - 190, 120, "rgba(226,192,122,.95)", k));
      tag = ["HIGH LEAP", "#E2C07A"];
    } else if (t < 6.0) {
      x = near;
      y = p.y - 190;
      pose = A.pose("cling");
      tag = ["LEDGE +1", "#E2C07A"];
    } else {
      // ice: the same hold costs more height (the slide is longer and faster)
      x = near;
      const d = clamp((t - 6.0) / 1.2, 0, 1);
      y = p.y - 190 + d * 58;
      pose = crouchPose(d);
      sunk = 9 * d;
      ctxOps.push((c) => scuff(c, near, p.y - 190, y + 8, true));
      tag = ["ICE: LONGER SLIDE", "#BFE9FF"];
    }
    // the camera follows him up: shift the tower frame's state for height (cheap: use a later state as the base)
    const s = base;
    frames.push(phone(NAME, clock(s.tick + f * 4), (s.tick + f * 4) / 3600, (ctx, w, h) => {
    fit(w, h);
      ctx.save();
      // pan up as he climbs (display only in this mockup: the base frame slides down)
      const pan = Math.max(0, (p.y - y - 60) * 0.6) * SY;
      ctx.translate(0, pan);
      drawBase(draw, ctx, s, w, h);
      marks(ctx, s);
      ledgesPill(ctx, 4);
      for (const op of ctxOps) op(ctx);
      captain(ctx, s.rev, x, y, pose, face, t, { sunk });
      if (tag) label(ctx, tag[0], x * SX + (x < 195 ? 80 : -80), y * SY - 40, { size: 15, color: tag[1] });
      ctx.restore();
      void trail;
    }, 1));
  }
  return frames;
}

/**
 * The race in the flat view (downhillRev 5, 31 Dec 2026; display only, never read by the sim): the skier in the push, over a pole, in the air
 * and down, his grooves, the trees between the two ways and the five others, for downhill3.renderer.ts, which draws the mountain. The same
 * numbers as the 3D view's (downhillRaceShow.ts); the pictures are cut from it (scripts/shots/flat-cuts.ts downhill --part=race).
 */
import { characterNow } from "./cast/cast";
import { castSheet, dressSheet } from "./cast/castSuit.renderer";
import { courseGhostsMost, drawGhostTag, liveRivalsNow } from "./courseGhosts.renderer";
import type { Projected } from "./chaseCam";
import type { DownhillPlan, DownhillState } from "./downhill";
import { downhillIslandAt } from "./downhillRace";
import { raceBlock, raceEase, raceFall, raceReach, raceSquare, raceSwing, RaceMemory, type RacePush } from "./downhillRaceShow";
import { downhillRivals } from "./downhillRivals";
import { DOWNHILL_LEANS, DOWNHILL_YAWS, nearestOf } from "./downhillCuts";
import { DOWNHILL_FLAT, DOWNHILL_FLAT_URL } from "./downhillFlat.data";
import { dvX, dvZ, type HillCam } from "./downhillView";
import { drawCut, flatSheet, type FlatCut } from "./flatSheet";
import { drawGhostFigure, rivalGhostNow } from "./courseGhosts.renderer";

type Ctx = CanvasRenderingContext2D;
type RaceCut = keyof (typeof DOWNHILL_FLAT)["race"];
type At = (x: number, z: number, up?: number) => Projected | null;

export const loadDownhillRaceFlat = (): void => [DOWNHILL_FLAT_URL.race, DOWNHILL_FLAT_URL.land, DOWNHILL_FLAT_URL.sky].forEach((u) => void flatSheet(u));

const memories = new WeakMap<DownhillPlan, RaceMemory>();
/** What this view remembers of a run, up to the state it is shown. */
export function flatMemory(s: Readonly<DownhillState>): RaceMemory {
  let m = memories.get(s.plan);
  if (!m) memories.set(s.plan, (m = new RaceMemory()));
  m.see(s);
  return m;
}

/** The lean he is drawn at (−1 … 1): his edge, and square to the hill between pushes. */
export const flatLean = (s: Readonly<DownhillState>): number => Math.max(-1, Math.min(1, (s.ski!.edge / 4096) * 1.15)) * (1 - 0.94 * raceSquare(s));

const leaned = (lean: number, yaw: number): RaceCut => `s${nearestOf(DOWNHILL_LEANS, lean)}${nearestOf(DOWNHILL_YAWS, yaw)}` as RaceCut;
function pushCut(p: RacePush | null, reach: number): RaceCut | null {
  if (p && (p.let < 0 ? p.age < 0.22 : true)) {
    if (p.age < 0.05) return "bite";
    if (p.let < 0 || p.let < 0.05) return "press";
    if (p.let < 0.3) return p.worth < 0.5 ? "bite" : "flung";
  }
  return reach > 0.45 ? "reach" : null;
}
/** Which picture shows him, and how far it is tipped (radians). */
export function raceCut(s: Readonly<DownhillState>, m: RaceMemory, home: number): { name: RaceCut; tip: number } {
  if (home > 0.45) return { name: "rest", tip: 0 };
  const q = s.ski!, lean = flatLean(s), p = s.ended ? null : m.push(s), push = Math.abs(lean) < 0.35 ? pushCut(p, s.ended ? 0 : raceReach(s)) : null;
  if (push) return { name: push, tip: 0 };
  const arm = raceBlock(s), i = nearestOf(DOWNHILL_LEANS, lean), tip = (lean - DOWNHILL_LEANS[i]!) * 0.35;
  if (arm.k > 0.6 && !s.ended) return { name: arm.side < 0 ? "overl" : "overr", tip: 0 };
  if (q.down > 6 && !q.hold && !s.ended) return { name: q.down < 14 && Math.abs(lean) < 0.25 ? "half" : (`t${i}` as RaceCut), tip };
  return { name: leaned(lean, q.th / 65536 + raceSwing(s)), tip };
}

let shade: { of: HTMLCanvasElement; c: HTMLCanvasElement } | null = null;
function shadows(img: HTMLCanvasElement): HTMLCanvasElement {
  if (shade?.of === img) return shade.c;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  if (g) {
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#6082cd"; // design-lint-ignore: game art (his shadow on the snow)
    g.fillRect(0, 0, c.width, c.height);
  }
  shade = { of: img, c };
  return c;
}
/** One skier's picture with its shadow: feet at `foot`, `up` metres off the snow. */
function figure(ctx: Ctx, img: CanvasImageSource, dark: CanvasImageSource, cut: FlatCut, foot: Projected, far: Projected | null, up: number, turn: number): void {
  if (far) {
    const [sx, sy, w, h, ax, ay, m] = cut as readonly [number, number, number, number, number, number, number], k = foot.k / m, tall = (foot.k * 0.92) / m;
    ctx.save();
    ctx.globalAlpha *= 0.5;
    ctx.translate(foot.x - (foot.x - far.x) * up, foot.y - (foot.y - far.y) * up);
    ctx.transform(k, 0, ((foot.x - far.x) * tall) / foot.k, ((foot.y - far.y) * tall) / foot.k, 0, 0);
    ctx.drawImage(dark, sx, sy, w, h, -ax, -ay, w, h);
    ctx.restore();
  }
  drawCut(ctx, img, cut, foot.x, foot.y - up * foot.k, foot.k, turn);
}

/** Draws him; false until his pictures have arrived. */
export function drawRaceSkier(ctx: Ctx, cam: HillCam, at: At, s: Readonly<DownhillState>, m: RaceMemory, z: number, home: number): boolean {
  const his = flatSheet(DOWNHILL_FLAT_URL.race);
  if (!his) return false;
  const who = characterNow(), img = who ? dressSheet(his, castSheet("downhillRace", who), who) : his, x = dvX(s.px / 256), foot = at(x, z);
  if (!foot) return true;
  const { name, tip } = raceCut(s, m, home), fall = s.ended ? null : raceFall(s), roll = Math.atan2(cam.rs, cam.rc);
  figure(ctx, img, shadows(img), DOWNHILL_FLAT.race[fall ? "t2" : name], foot, at(x - 1.24, z - 0.72), s.ended ? 0 : s.ski!.h / 5120, roll + tip + (fall ? fall.side * 1.25 * fall.down * (1 - fall.up) : 0));
  return true;
}

/** A rival's picture: the Captain's with the cape in the rival's colour, made once for each. */
const dyed = new Map<string, { img: HTMLCanvasElement; dark: HTMLCanvasElement; cut: FlatCut }>();
function rivalCut(name: RaceCut, cape: string): { img: HTMLCanvasElement; dark: HTMLCanvasElement; cut: FlatCut } | null {
  const key = name + cape, had = dyed.get(key);
  if (had) return had;
  const his = flatSheet(DOWNHILL_FLAT_URL.race);
  if (!his) return null;
  const [sx, sy, w, h, ax, ay, m] = DOWNHILL_FLAT.race[name], img = document.createElement("canvas"), dark = document.createElement("canvas");
  // Smaller than his own: they are seen further off.
  const k = 0.6;
  img.width = dark.width = Math.ceil(w * k);
  img.height = dark.height = Math.ceil(h * k);
  const g = img.getContext("2d", { willReadFrequently: true }), d = dark.getContext("2d");
  if (!g || !d) return null;
  g.drawImage(his, sx, sy, w, h, 0, 0, w * k, h * k);
  const px = g.getImageData(0, 0, img.width, img.height), a = px.data, to = [1, 3, 5].map((i) => parseInt(cape.slice(i, i + 2), 16));
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i]!, y = a[i + 1]!;
    // The cape's gold, and not his dark suit.
    if (r < 90 || a[i + 2]! > r * 0.62) continue;
    const v = (r + y) / 420;
    for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, to[j]! * v);
  }
  g.putImageData(px, 0, 0);
  d.drawImage(img, 0, 0);
  d.globalCompositeOperation = "source-in";
  d.fillStyle = "#6082cd"; // design-lint-ignore: game art (a rival's shadow)
  d.fillRect(0, 0, dark.width, dark.height);
  const made = { img, dark, cut: [0, 0, img.width, img.height, ax * k, ay * k, m * k] };
  dyed.set(key, made);
  return made;
}

/** The five others on the hill, as things to draw at their depths. */
export function raceField(ctx: Ctx, at: At, s: Readonly<DownhillState>, m: RaceMemory, z0: number, far: number, put: (z: number, draw: () => void) => void): void {
  const x0 = dvX(s.px / 256);
  // A live race has the hill to itself: the other players, and none of the deal's own company.
  if (courseGhostsMost()) {
    for (const g of liveRivalsNow<DownhillState>()) {
      const q = g.run, z = q.py / 256 / 20, x = dvX(q.px / 256), foot = z - z0 < -7 || z > far ? null : at(x, z);
      if (!foot) continue;
      const fall = raceFall(q), lean = flatLean(q), name = fall || (q.ski!.down > 6 && !q.ski!.hold) ? "t2" : leaned(lean, q.ski!.th / 65536 + raceSwing(q));
      put(foot.z, () => {
        const c = rivalCut(name, g.colour);
        if (!c) return;
        ctx.save();
        // One between the camera and you is thinned, so you are never hidden.
        ctx.globalAlpha *= z < z0 - 0.3 && Math.abs(x - x0) < 1.6 ? 0.3 : 0.8;
        figure(ctx, c.img, c.dark, c.cut, foot, at(x - 1.24, z - 0.72), q.ski!.h / 5120, fall ? fall.side * 1.25 * fall.down * (1 - fall.up) : 0);
        ctx.restore();
        drawGhostTag(ctx, g, { x: foot.x, y: foot.y - foot.k * 2, w: 0, h: 0 });
      });
    }
    return;
  }
  for (const [i, r] of downhillRivals(s.plan).entries()) {
    const q = r.at(s.tick), away = q.s - z0;
    if (away < -7 || q.s > far) continue;
    const x = q.x + m.aside(i, q.x - x0, away, z0, s.tick), foot = at(x, q.s);
    if (!foot) continue;
    const name = s.tick < 20 ? "reach" : (pushCut(q.push < 0.7 ? { age: q.push, let: q.push - 0.13, worth: 1, x: 0, s: 0 } : null, q.push < 9 ? raceEase(q.push, 0.42, 0.58) : 0) ?? (q.tuck ? "t2" : leaned(q.lean, q.th)));
    put(foot.z, () => {
      const c = rivalCut(name, r.cape);
      if (c) figure(ctx, c.img, c.dark, c.cut, foot, at(x - 1.24, q.s - 0.72), 0, 0);
    });
  }
}

/** The opponent in a ranked race: his own picture where they are, turned the way they go, washed in their colour; nothing outside one. */
export function raceGhost(ctx: Ctx, at: At, s: Readonly<DownhillState>, z0: number, put: (z: number, draw: () => void) => void): void {
  const g = rivalGhostNow(), his = g && !s.ended ? flatSheet(DOWNHILL_FLAT_URL.race) : null;
  if (!g || !his) return;
  const x = dvX(g.gx / 256), z = dvZ(g.gy / 256), foot = at(x, z), [vx, vy] = g.vel ?? [0, 0];
  if (!foot) return;
  const turn = vy > 0 ? Math.max(-0.9, Math.min(0.9, Math.atan2(vx, vy))) : 0, lean = Math.max(-1, Math.min(1, turn / 0.55)), fast = vy / 5120 > 21 && Math.abs(lean) < 0.25, k = foot.k;
  put(foot.z, () => drawGhostFigure(ctx, { ...g, clear: (Math.hypot(x - dvX(s.px / 256), z - z0) - 0.5) / 1.3 }, { x: foot.x - 1.5 * k, y: foot.y - 2.6 * k, w: 3 * k, h: 3.3 * k }, (c) => {
    const they = characterNow();
    drawCut(c, they ? dressSheet(his, castSheet("downhillRace", they), they) : his, DOWNHILL_FLAT.race[fast ? "t2" : leaned(lean, turn)], foot.x, foot.y - ((g.gz ?? 0) / 5120) * k, k, 0);
  }));
}

/** His grooves: two thin cuts from a carve, a wide scrape from a skid, nothing where he was off the snow. */
export function raceTracks(ctx: Ctx, at: At, m: RaceMemory, z0: number): void {
  const way = m.way;
  ctx.lineCap = "butt";
  // A stretch at a time, never shorter than a third of a metre: standing still leaves no pile of strokes.
  for (let i = way.length - 1, j = i; i > 0; i = j) {
    for (j = i - 1; j > 0 && (i - j < 3 || way[i]!.s - way[j]!.s < 0.35); ) j--;
    const a = way[i]!, b = way[j]!;
    if (a.off || b.off || a.s < z0 - 12) continue;
    const old = 1 - (way.length - 1 - i) / 240, gap = a.skid ? 0.3 : 0.17 + 0.09 * Math.abs(a.edge), w = a.skid ? 0.62 : 0.1;
    for (const e of [-1, 1]) {
      const p = at(a.x + e * gap, a.s - 0.5), q = at(b.x + e * gap, b.s - 0.6);
      if (!p || !q) continue;
      ctx.strokeStyle = `rgba(112,142,205,${((a.skid ? 0.34 : 0.6 + 0.25 * Math.max(0, a.edge * e)) * old).toFixed(3)})`; // design-lint-ignore: game art (his track)
      ctx.lineWidth = Math.max(1, p.k * w);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      if (a.skid) continue;
      const u = at(a.x + e * gap + 0.075, a.s - 0.5), v = at(b.x + e * gap + 0.075, b.s - 0.6);
      if (!u || !v) continue;
      ctx.strokeStyle = `rgba(255,255,255,${(0.8 * old).toFixed(3)})`; // design-lint-ignore: game art (its lit lip)
      ctx.lineWidth = Math.max(0.8, p.k * 0.04);
      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(v.x, v.y);
      ctx.stroke();
    }
  }
}

/** The snow thrown up at him: two bursts where the poles bit, a cloud where he fell or came down hard or a pole went over. */
export function raceSnow(ctx: Ctx, at: At, s: Readonly<DownhillState>): void {
  const f01 = (n: number) => {
    const v = Math.sin(n * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (snow)
  for (const p of s.pops) {
    const age = (s.tick - p.t) / 60, push = p.k >= 7 && p.k <= 9, big = push ? (p.k === 7 ? 1 : p.k === 8 ? 0.7 : 0.35) : p.k === 13 ? 2.6 : p.k === 16 ? 1.6 : p.k === 17 ? 0.6 : p.k === 3 ? 0.8 : 0, life = push ? 0.45 : 0.8;
    if (!big || age >= life) continue;
    const u = age / life, n = Math.round((push ? 26 : 46) * big);
    for (let i = 0; i < n; i++) {
      const a = f01(i * 13 + p.t), b = f01(i * 29 + p.t), c = f01(i * 47 + p.t), e = i % 2 ? 1 : -1;
      const o = push ? at(dvX(p.x) + e * (0.44 + (a - 0.3) * 0.5 * u), p.y / 20 + 0.66 + (b - 0.5) * 0.5, 0.05 + 3 * u * (1 - u) * (0.3 + c * 0.9)) : at(dvX(p.x) + (a - 0.5) * (0.7 + 1.9 * big * u), p.y / 20 + (b - 0.5) * (0.7 + 1.2 * big), 0.05 + 4 * u * (1 - u) * (0.2 + c) * (0.4 + 0.45 * big));
      if (!o) continue;
      ctx.globalAlpha = Math.min(1, (1 - u) * 1.5) * 0.9;
      ctx.beginPath();
      ctx.arc(o.x, o.y, Math.max(0.8, o.k * (0.02 + 0.035 * a) * (push ? 1 : 1.6)), 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** The trees that part the two ways, and the net round them on the line that stops him. */
export function raceTrees(p: NonNullable<DownhillPlan["race"]>, z0: number, far: number, tree: (x: number, z: number, tall: number, n: number) => void, net: (x: readonly [number, number], z: readonly [number, number]) => void): void {
  const t = p.island, x = dvX(t.x), half = (z: number) => downhillIslandAt(t, Math.round(z * 20)) / 20, from = t.y0 / 20, to = t.y1 / 20, n = Math.round((to - from) / 5);
  for (let i = 0; i < n; i++) {
    const za = from + ((to - from) * i) / n, zb = from + ((to - from) * (i + 1)) / n;
    if (zb < z0 - 7 || za > far) continue;
    for (const e of [-1, 1]) net([x + e * half(za), x + e * half(zb)], [za, zb]);
  }
  const count = Math.round((to - from) / 5);
  for (let i = 0; i < count; i++) {
    const z = from + 5 + ((to - from - 10) * (i + 0.5)) / count, room = half(z), tall = Math.min(3.4 + (i % 5) * 0.8, (room * 0.98) / 0.3);
    if (z < z0 - 6 || z > far) continue;
    tree(x + ((((i * 7919) % 100) / 100 - 0.5) * 2) * Math.max(0, room - tall * 0.3), z, tall, i);
  }
}

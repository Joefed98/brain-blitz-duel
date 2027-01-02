/**
 * Orbit's two finishes, on the play screen's own camera (the December 2026 looks build; signed final-3). Reached: the craft
 * flies from the last ring into the sun on a thin gold line, the sun flares, and its light washes back down the course and
 * turns every world and ring gold. Out of time: the sun dims, the craft's orbit decays into its world, and all goes dark.
 *
 * Observes the ended state only. `p` runs 0 to 1; 1 is the settled last frame, which is all reduced motion shows.
 */
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";

import { BITS, CRAFT, orbitImage } from "./orbitArt.renderer";
import { ORBIT_TOTAL } from "./orbit";
import { orbitShown, type OrbitRaceState } from "./orbitRace";
import { castLight, CRAFT_UNITS, craftLong, glow, paintCourse, paintCraft, paintPlume, paintRibbon, PICTURE, puff, ringPath, ringStrength, type Scene, type Sun } from "./orbitSun.renderer";

const FP = 256;
export const ORBIT_FINISH_MS: FinishLengths = { win: 3400, loss: 3400 };
export function orbitOutcome(state: Readonly<Pick<OrbitRaceState, "finished">>): RoundOutcome {
  return state.finished ? { result: "win" } : { result: "loss", cause: "clock" };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A gold thread, pale in the middle. */
function thread(ctx: Scene["ctx"], pts: readonly { x: number; y: number }[], w: number, a: number, shut = false): void {
  if (a <= 0.01 || pts.length < 2) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#FFD562"; // design-lint-ignore: game art (gold light)
  ctx.beginPath();
  pts.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  if (shut) ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;
}
/** Where it has just been, as the play picture's trail shows it, and on along `more`. */
function wake(v: Scene, way: readonly { x: number; y: number }[], more: readonly { x: number; y: number }[], w: number, rgb: string, a: number, spent = false): void {
  const pts = [...way.map((q) => v.lens.at(q.x, q.y)), ...more], n = pts.length - 1;
  // Gone in, the way fades out before the fire; the laps before it lay on the ring itself, so they stay faint.
  const strength = (k: number) => spent ? (k < way.length ? 0.3 : 0.9) * clamp01((n - k - 1) / 10) : lerp(0.45, 1, k / Math.max(1, n));
  paintRibbon(v.ctx, pts.map((q, k) => ({ x: q.x, y: q.y, w, a: a * strength(k) })), rgb, spent ? 40 : 6);
}

export function paintOrbitWin(v: Scene, sun: Sun, p: number, _burn: string, heading: number, way: readonly { x: number; y: number }[] = []): void {
  const { ctx, s, lens } = v, from = lens.at(s.x / FP, s.y / FP), to = { x: sun.x, y: sun.y + sun.r * 0.2 };
  const go = ease(part(p, 0.02, 0.34)), flare = p < 0.28 ? 0 : lerp(1, 0.14, ease(part(p, 0.44, 0.62))) * ease(part(p, 0.28, 0.38));
  // The light's front, down the picture from the sun; a world is gold once it has passed.
  const front = lerp(sun.y + sun.r * 0.7, PICTURE.h + 170, part(p, 0.32, 0.57));
  const gold = (i: number) => {
    const w = lens.at(s.planets[i]!.x / FP, s.planets[i]!.y / FP);
    return p < 0.32 ? 0 : ease(clamp01((front - w.y) / 70));
  };
  // Struck by the light a world blazes, then settles to a steady glow.
  const fresh = 1 - ease(part(p, 0.46, 0.7)), seen: Scene = { ...v, gold: (i) => gold(i) * lerp(0.8, 1, fresh) };
  paintCourse(seen, [sun, 1, flare], undefined, (i) => ({ a: Math.max(ringStrength(i, 37), i >= 36 ? 0.8 : 0), pulse: 0.3 * gold(i) * fresh }));
  const a = 1 - part(p, 0.6, 0.76), reach = front - sun.y;
  if (p > 0.32 && a > 0 && !castLight(ctx, "front", "255,170,80", sun.x, sun.y, reach * 1.2, reach * 1.2, 0.36 * a)) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.36 * a;
    const g = ctx.createRadialGradient(sun.x, sun.y, Math.max(1, reach * 0.45), sun.x, sun.y, reach * 1.2);
    g.addColorStop(0, "rgba(255,150,60,0)");
    g.addColorStop(0.72, "rgba(255,170,80,1)");
    g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-200, v.top, PICTURE.w + 400, v.foot - v.top);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  // The course is tied to the sun: a gold line round each orbit, and a thread from the sun down through every world.
  const spot = (i: number) => lens.at(s.planets[i]!.x / FP, s.planets[i]!.y / FP);
  let above: { x: number; y: number } = to;
  for (let i = ORBIT_TOTAL; i >= Math.max(0, ORBIT_TOTAL - 14); i--) {
    const g = gold(i), at = spot(i), home = orbitShown(s, i), px = (home.ring / FP) * at.s;
    if (g <= 0.02) break;
    if (px > 5) {
      const pts = ringPath(home), out = 1 + Math.min(0.12, 2.6 / px), step = px > 40 ? 1 : 2, line = [];
      for (let k = 0; k < pts.length / 2; k += step) line.push(lens.at(home.x / FP + pts[k * 2]! * out, home.y / FP + pts[k * 2 + 1]! * out));
      thread(ctx, line, 1.5, 0.9 * g, true);
    }
    thread(ctx, [above, { x: lerp(above.x, at.x, g), y: lerp(above.y, at.y, g) }], 1.8, 0.95);
    above = at;
  }
  // Off its ring on a last bend, then straight in.
  const dx = Math.sin(heading), dy = -Math.cos(heading) * 0.67, path = (t: number) => {
    const bx = from.x + dx * 110, by = from.y + dy * 110, u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * bx + t * t * to.x, y: u * u * from.y + 2 * u * t * by + t * t * to.y };
  };
  const line: { x: number; y: number }[] = [];
  for (let k = 0; k <= 26; k++) line.push(path((go * k) / 26));
  wake(v, way, line, 4.2, "255,196,96", 1);
  const at = path(go), a0 = path(Math.max(0, go - 0.03)), last = path(0.9), turn = go < 0.02 ? heading : go > 0.97 ? Math.atan2(to.x - last.x, (last.y - to.y) / 0.67) : Math.atan2(at.x - a0.x, (a0.y - at.y) / 0.67);
  const px = lerp(craftLong(v.s) * from.s, 88, go);
  if (go < 1) {
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, "255,190,90", a0.x, a0.y, 30, 30, 0.8);
    ctx.globalCompositeOperation = "source-over";
  }
  paintCraft(ctx, at, turn, 0, px);
}

const chance = (k: number, a: number) => (((Math.sin(k * 12.9898 + a * 78.233) * 43758.5453) % 1) + 1) % 1;
/** Fire standing on a place, `tall` px of it: white at its foot, orange, then a red that breaks up. */
function fire(ctx: Scene["ctx"], x: number, y: number, tall: number, wide: number, a: number, flick: number): void {
  if (a <= 0.01) return;
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 22; k++) {
    const up = (k + chance(k, 1)) / 22, side = (chance(k, 2) - 0.5) * wide * (0.45 + 0.75 * up) + Math.sin(flick + k) * 1.2, r = wide * lerp(0.44, 0.32, up) * (0.8 + 0.4 * chance(k, 3));
    puff(ctx, up < 0.3 ? "255,196,96" : up < 0.62 ? "255,128,40" : "214,66,18", x + side, y - tall * up, r, r * 1.15, a * lerp(0.75, 0.4, up));
  }
  puff(ctx, "255,150,60", x, y, wide * 0.95, wide * 0.8, 0.6 * a);
  puff(ctx, "255,244,206", x, y + wide * 0.05, wide * 0.42, wide * 0.36, a);
  ctx.globalCompositeOperation = "source-over";
}
/** Burnt smoke leaning off it, thick at the foot and torn away above. */
function smoke(ctx: Scene["ctx"], x: number, y: number, tall: number, wide: number, lean: number, a: number): void {
  if (a <= 0.01) return;
  for (let k = 0; k < 11; k++) {
    const up = (k + 0.6 * chance(k, lean)) / 11, r = wide * (0.55 + 0.6 * up) * (0.8 + 0.4 * chance(k, 5));
    puff(ctx, k % 3 ? "104,60,50" : "52,30,30", x + lean * up + (chance(k, 6) - 0.5) * wide * 0.5, y - tall * up, r, r, a * lerp(0.95, 0.42, up));
  }
}

/** The crash's sparks: short bright strokes thrown out over the world, a fan of them falling towards the eye. */
function sparks(ctx: Scene["ctx"], at: { x: number; y: number }, age: number, size: number): void {
  if (age <= 0 || age >= 1) return;
  ctx.lineCap = "butt";
  for (let k = 0; k < 34; k++) {
    const n = (a: number) => chance(k, a), turn = lerp(-0.5, Math.PI + 0.5, n(1)), far = size * lerp(0.7, 2.5, n(2)) * (1 - (1 - age) ** 2.4), len = lerp(3, 8, n(3)) * (1 - age * 0.5);
    const x = at.x + Math.cos(turn) * far, y = at.y + size * 0.35 + Math.sin(turn) * far * 0.8 + 16 * age * age;
    ctx.globalAlpha = 1 - ease(part(age, 0.55, 1));
    ctx.lineWidth = lerp(0.9, 2, n(4));
    ctx.strokeStyle = k % 3 ? "#FFF6E4" : "#FF9A3C"; // design-lint-ignore: game art (sparks)
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len * 0.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function paintOrbitLoss(v: Scene, sun: Sun, p: number, burn: string, heading: number, way: readonly { x: number; y: number }[] = []): void {
  const { ctx, s, lens } = v, dark = ease(part(p, s.cur >= s.planets.length - 2 ? 0.3 : 0.04, 0.62)), fall = part(p, 0, 0.52), hit = part(p, 0.52, 1);
  const home = s.planets[s.cur]!, cx = home.x / FP, cy = home.y / FP, r = home.r / FP, turns = s.race.here.dir;
  // Round and in, from wherever the clock found it, to the world's far edge.
  const a0 = Math.atan2(s.y / FP - cy, s.x / FP - cx), r0 = Math.hypot(s.x / FP - cx, s.y / FP - cy);
  const goal = -Math.PI / 2, want = (((goal - a0) * turns) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), sweep = want + (want < 2.4 ? Math.PI * 2 : 0);
  const spot = (t: number) => {
    const a = a0 + turns * sweep * (0.75 * t + 0.25 * t * t), q = lerp(r0, r * 0.9, t * t * 0.55 + t * 0.45);
    return { x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q };
  };
  paintCourse(v, [sun, 1 - 0.62 * dark, 0], undefined, (i) => ({ a: ringStrength(i, s.cur) * (i > s.cur + 1 ? lerp(1, 0.85, dark) : 1), pulse: 0 }));
  // The dark comes down with the sun; the world it was circling keeps its light.
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(0, v.top, 0, v.foot);
  g.addColorStop(0, `rgba(12,7,3,${0.56 * dark})`);
  g.addColorStop(0.42, `rgba(12,7,4,${0.48 * dark})`);
  g.addColorStop(0.62, `rgba(3,2,6,${0.12 * dark})`);
  g.addColorStop(0.75, "rgba(3,2,6,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-200, v.top, PICTURE.w + 400, v.foot - v.top);
  const line: { x: number; y: number }[] = [];
  for (let k = 0; k <= 60; k++) {
    const q = spot((fall * k) / 60);
    line.push(lens.at(q.x, q.y));
  }
  wake(v, way, line, 3.2, "255,140,60", 1, p > 0.52);
  const q = spot(fall), before = spot(Math.max(0, fall - 0.02)), face = fall < 0.02 ? heading : Math.atan2(q.x - before.x, before.y - q.y), at = lens.at(q.x, q.y), big = Math.min(1, Math.max(0.8, (r * at.s) / 34));
  if (hit <= 0) {
    paintPlume(v, q.x, q.y, face, burn, 1.2 * (1 - fall), 0.7, 0.8 * (1 - fall * 1.4), craftLong(v.s) * at.s);
    paintCraft(ctx, at, face, turns * 0.5, craftLong(v.s) * at.s);
    return;
  }
  // What is left of it burns on the world's far edge, its smoke leaning off into the dark.
  const kit = orbitImage("kit"), rise = ease(part(hit, 0.08, 0.5)), burst = 1 - ease(part(hit, 0.16, 0.5)), foot = at.y - 2 * big, flick = v.still ? 0 : hit * 60 * (1 - hit);
  smoke(ctx, at.x - 9 * big, foot - 8 * big, 52 * big * rise, 34 * big, -16 * big, rise);
  smoke(ctx, at.x + 14 * big, foot - 6 * big, 44 * big * rise, 28 * big, 12 * big, 0.85 * rise);
  // The flash of it going in, over the whole of the world's near face.
  const flash = 1 - ease(part(hit, 0, 0.3));
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, "255,150,50", at.x, at.y, 92 * big, 84 * big, 0.95 * flash);
  glow(ctx, "255,240,200", at.x, at.y + 4 * big, 46 * big, 40 * big, flash);
  ctx.globalCompositeOperation = "source-over";
  fire(ctx, at.x + 3 * big, foot, lerp(20, 50, burst) * big * part(hit, 0, 0.06), lerp(20, 46, burst) * big, lerp(0.8, 1, burst), flick);
  if (kit) {
    ctx.globalAlpha = part(hit, 0.04, 0.1);
    const d = (BITS.cell * ((80 * big) / CRAFT_UNITS)) / CRAFT.unit;
    for (const [k, x, y, a] of [[1, -17, 3, 0.5], [2, 8, 6, -0.6], [0, 24, -10, 1.1]] as const) {
      ctx.save();
      ctx.translate(at.x + x * big, at.y + y * big);
      ctx.rotate(a);
      ctx.drawImage(kit, BITS.x + k * BITS.cell, BITS.y, BITS.cell, BITS.cell, -d / 2, -d / 2, d, d);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  sparks(ctx, at, hit * 2, Math.max(30, r * at.s) * 0.95);
}

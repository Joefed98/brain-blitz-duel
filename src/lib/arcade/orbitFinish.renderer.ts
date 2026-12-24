/**
 * Orbit's two finishes, on the play screen's own camera (the December 2026 looks build; signed final-3). Reached: the craft
 * flies from the last ring into the sun on a thin gold line, the sun flares, and its light washes back down the course and
 * turns every world and ring gold. Out of time: the sun dims, the craft's orbit decays into its world, and all goes dark.
 *
 * Observes the ended state only. `p` runs 0 to 1; 1 is the settled last frame, which is all reduced motion shows.
 */
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";

import { BITS, BOOMS, CRAFT, orbitImage, SMOKE } from "./orbitArt.renderer";
import type { OrbitRaceState } from "./orbitRace";
import { castLight, CRAFT_UNITS, craftLong, glow, paintBlast, paintCourse, paintCraft, paintPlume, paintRibbon, PICTURE, ringStrength, type Scene, type Sun } from "./orbitSun.renderer";

const FP = 256;
export const ORBIT_FINISH_MS: FinishLengths = { win: 3400, loss: 3400 };
export function orbitOutcome(state: Readonly<Pick<OrbitRaceState, "finished">>): RoundOutcome {
  return state.finished ? { result: "win" } : { result: "loss", cause: "clock" };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function paintOrbitWin(v: Scene, sun: Sun, p: number, _burn: string, heading: number): void {
  const { ctx, s, lens } = v, from = lens.at(s.x / FP, s.y / FP), to = { x: sun.x, y: sun.y + sun.r * 0.24 };
  const go = ease(part(p, 0.02, 0.4)), flare = p < 0.36 ? 0 : lerp(1, 0.2, ease(part(p, 0.5, 0.92))) * ease(part(p, 0.36, 0.46));
  // The light's front, down the picture from the sun; a world is gold once it has passed.
  const front = lerp(sun.y + sun.r * 0.7, PICTURE.h + 170, part(p, 0.44, 0.86));
  const gold = (i: number) => {
    const w = lens.at(s.planets[i]!.x / FP, s.planets[i]!.y / FP);
    return p < 0.44 ? 0 : ease(clamp01((front - w.y) / 70)) * lerp(1, 0.86, part(p, 0.86, 1));
  };
  const lit: Scene = { ...v, gold };
  paintCourse(lit, [sun, 1, flare], undefined, (i) => {
    const g = gold(i);
    return { a: Math.max(ringStrength(i, 37), i >= 36 ? 0.8 : 0), pulse: 0.35 * g * (1 - part(p, 0.86, 1) * 0.6) };
  });
  const a = 1 - part(p, 0.7, 0.9), reach = front - sun.y;
  if (p > 0.44 && p < 0.9 && !castLight(ctx, "front", "255,170,80", sun.x, sun.y, reach * 1.2, reach * 1.2, 0.3 * a)) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.3 * a;
    const g = ctx.createRadialGradient(sun.x, sun.y, Math.max(1, reach * 0.45), sun.x, sun.y, reach * 1.2);
    g.addColorStop(0, "rgba(255,150,60,0)");
    g.addColorStop(0.72, "rgba(255,170,80,1)");
    g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-200, v.top, PICTURE.w + 400, v.foot - v.top);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  // Off its ring on a last bend, then straight in.
  const dx = Math.sin(heading), dy = -Math.cos(heading) * 0.67, way = (t: number) => {
    const bx = from.x + dx * 90, by = from.y + dy * 90, u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * bx + t * t * to.x, y: u * u * from.y + 2 * u * t * by + t * t * to.y };
  };
  const line: { x: number; y: number; w: number; a: number }[] = [];
  for (let k = 0; k <= 26; k++) line.push({ ...way((go * k) / 26), w: 3.4, a: 1 });
  paintRibbon(ctx, line, "255,190,80", 1);
  const at = way(go), a0 = way(Math.max(0, go - 0.03)), turn = go < 0.02 ? heading : go > 0.97 ? Math.atan2(to.x - way(0.9).x, (way(0.9).y - to.y) / 0.67) : Math.atan2(at.x - a0.x, (a0.y - at.y) / 0.67);
  const px = lerp(craftLong(v.s) * from.s, 46, go);
  if (go < 1) {
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, "255,190,90", a0.x, a0.y, 26, 26, 0.8);
    ctx.globalCompositeOperation = "source-over";
  }
  paintCraft(ctx, at, turn, 0, px);
}

export function paintOrbitLoss(v: Scene, sun: Sun, p: number, burn: string, heading: number): void {
  const { ctx, s, lens } = v, dark = ease(part(p, 0.04, 0.8)), fall = part(p, 0, 0.52), hit = part(p, 0.52, 1);
  const home = s.planets[s.cur]!, cx = home.x / FP, cy = home.y / FP, r = home.r / FP, turns = s.race.here.dir;
  // Round and in, from wherever the clock found it, to the world's far edge.
  const a0 = Math.atan2(s.y / FP - cy, s.x / FP - cx), r0 = Math.hypot(s.x / FP - cx, s.y / FP - cy);
  const goal = -Math.PI / 2, want = (((goal - a0) * turns) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), sweep = want + (want < 2.4 ? Math.PI * 2 : 0);
  const spot = (t: number) => {
    const a = a0 + turns * sweep * (0.75 * t + 0.25 * t * t), q = lerp(r0, r * 0.9, t * t * 0.55 + t * 0.45);
    return { x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q };
  };
  const shut: Scene = { ...v, dim: lerp(1, 0.94, dark) };
  paintCourse(shut, [sun, 1 - 0.86 * dark, 0], undefined, (i) => ({ a: ringStrength(i, s.cur) * (i > s.cur ? lerp(1, 0.85, dark) : 1), pulse: 0 }));
  // The dark comes down with the sun; the world it was circling keeps the last of the light.
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(0, v.top, 0, v.foot);
  g.addColorStop(0, `rgba(3,2,8,${0.3 * dark})`);
  g.addColorStop(0.5, `rgba(3,2,8,${0.12 * dark})`);
  g.addColorStop(1, `rgba(3,2,8,0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-200, v.top, PICTURE.w + 400, v.foot - v.top);
  const line: { x: number; y: number; w: number; a: number }[] = [];
  for (let k = 0; k <= 60; k++) {
    const q = spot((fall * k) / 60), at = lens.at(q.x, q.y);
    line.push({ x: at.x, y: at.y, w: 3, a: lerp(0.35, 0.95, k / 60) * (1 - 0.15 * dark) });
  }
  paintRibbon(ctx, line, "255,140,60", 6);
  const q = spot(fall), before = spot(Math.max(0, fall - 0.02)), face = fall < 0.02 ? heading : Math.atan2(q.x - before.x, before.y - q.y), at = lens.at(q.x, q.y);
  if (hit <= 0) {
    paintPlume(v, q.x, q.y, face, burn, 1.2 * (1 - fall), 0.7, 0.8 * (1 - fall * 1.4), craftLong(v.s) * at.s);
    paintCraft(ctx, at, face, turns * 0.5, craftLong(v.s) * at.s);
    return;
  }
  const kit = orbitImage("kit");
  if (kit) {
    // What is left of it lies on the world's far edge, smoking.
    const [sx, sy, sw, sh] = SMOKE, rise = ease(hit);
    ctx.globalAlpha = 0.42 * part(hit, 0.1, 0.4);
    ctx.drawImage(kit, sx, sy, sw, sh, at.x - 21 - 5 * rise, at.y - 34 - 18 * rise, 42 + 10 * rise, 42 + 14 * rise);
    // Its fire, still going when the picture settles.
    const [bx, by, bw, bh] = BOOMS[1]!, wide = 40 + 3 * Math.sin(hit * 40) * (1 - hit);
    ctx.globalAlpha = part(hit, 0.12, 0.3);
    ctx.drawImage(kit, bx, by, bw, bh, at.x + 2 - wide / 2, at.y - 1 - wide * 0.72, wide, (wide * bh) / bw);
    ctx.globalAlpha = part(hit, 0.05, 0.12);
    const d = (BITS.cell * (40 / CRAFT_UNITS)) / CRAFT.unit;
    for (const [k, x, y, a] of [[1, -9, 2, 0.4], [2, 8, 4, -0.5], [0, 1, -7, 1.1]] as const) {
      ctx.save();
      ctx.translate(at.x + x, at.y + y);
      ctx.rotate(a);
      ctx.drawImage(kit, BITS.x + k * BITS.cell, BITS.y, BITS.cell, BITS.cell, -d / 2, -d / 2, d, d);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  paintBlast(v, at, hit * 1.7, Math.max(18, r * at.s * 0.9), { x: 0, y: 0 });
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, "255,96,24", at.x, at.y - 5, 34, 32, 0.95);
  glow(ctx, "255,170,60", at.x, at.y - 3, 20, 20, 0.95);
  glow(ctx, "255,240,190", at.x + 1, at.y - 2, 9, 9, 1);
  ctx.globalCompositeOperation = "source-over";
}

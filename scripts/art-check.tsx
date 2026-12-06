/**
 * art-check (design foundation F5, 6 Nov 2026; ~3 s, no browser): the approved art (docs/art/) stays the art the
 * app draws.
 *
 *  1. Rewards: src/design/art/markup.ts, with every token resolved from src/design/tokens.css, writes each of the
 *     17 approved reward SVGs (emblems, medals, trophies, badges) byte for byte as docs/art/svg/ has them.
 *  2. Tokens: the five metals' stops, their inks and the glow in tokens.css are docs/art/README.md's values.
 *  3. Captain Joulz: the renderer's poses are docs/art/source/captain-poses.json exactly, and drawCaptain at
 *     the art's scale matches docs/art/svg/captain-joulz-{ready,run,win}.svg pixel for pixel but for
 *     anti-aliasing (under 0.5 % of pixels more than 96 levels apart).
 *  4. The games' figures (Grappler's cave and jungle, Moon Climb with its gear) are drawn no further out on any
 *     side than today's figure, recorded on main (scripts/fixtures/hero-bounds-main.json), plus 0.5 px; Grappler,
 *     drawn larger since 8 Nov 2026 and measured at its game's scale, + 0.5 px down, + 3 px across, + 3.5 px up.
 *     Roofbound's grown runner stays within its box's ±16 px across, 25 px up and 18 px down. Grappler swingRev 18 (its
 *     14 px body, Joe's approval of 15 Nov 2026) is its own entry: main's jungle figure plus the allowance, × 1.4.
 *  5. The celebration poses keep their contract (feet on the ground, arms up in a V, the run leaving the
 *     ground) and draw without error.
 *  6. Medal: 1st to 3rd render the medal art (no number), 4th on the plain number, a shared place says so.
 *
 *   bun scripts/art-check.tsx [--record=<main checkout>]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { renderToStaticMarkup } from "react-dom/server";

import * as A from "../src/design/art/markup";
import * as H from "../src/lib/arcade/hero.renderer";
import { Medal } from "../src/design/components/Medal";
import { Badge, Emblem, Trophy } from "../src/design/art";
import { drawNinja } from "../src/lib/arcade/ricochetNinja.renderer";
// Changed with Joe's approval, 29 Nov 2026 (S5 PR C): the render lookups the two assertions below accept.
import { medalRender, trophyRender } from "../src/design/art/trophyArt";

let passes = 0;
const fails: string[] = [];
const ok = (cond: boolean, msg: string) => {
  if (cond) passes++;
  else fails.push(msg);
};

/* 1–2. rewards and tokens */
const css = readFileSync("src/design/tokens.css", "utf8");
const token = (name: string): string => {
  if (name === "--jz-font") return "Archivo, sans-serif";
  const m = css.match(new RegExp(`${name.replace(/-/g, "\\-")}:\\s*([^;]+);`));
  return m ? m[1]!.trim() : `MISSING${name}`;
};
const doc = (box: { x: number; y: number; w: number; h: number }, w: number, h: number, inner: string) =>
  `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='${box.x} ${box.y} ${box.w} ${box.h}'>${inner}</svg>`;
const pieces: [string, string][] = [];
for (const m of ["gold", "silver", "bronze"] as const) pieces.push([`medal-${m}`, doc(A.MEDAL_BOX, 120, 140, A.defs("m") + A.medal("m", m))]);
for (const t of ["spark", "charge", "volt", "surge", "storm", "lightning"] as const)
  pieces.push([`emblem-${t}`, doc(A.EMBLEM_BOX, 140, 164, A.defs("e") + A.emblem("e", t))]);
for (const k of ["bronze", "silver", "gold", "championship"] as const) {
  const b = A.TROPHY_BOX[k];
  const L = A.TROPHY_LEVEL[k];
  pieces.push([`trophy-${k}`, doc(b, b.w, b.h, A.defs("t") + A.trophy("t", L.metal, L.level))]);
}
for (const k of ["winner", "arena", "club", "founder"] as const) pieces.push([`badge-${k}`, doc(A.BADGE_BOX, 120, 120, A.defs("b") + A.badge("b", k, 42))]);
for (const [name, mine] of pieces) {
  const ref = readFileSync(`docs/art/svg/${name}.svg`, "utf8").trim();
  ok(A.resolved(mine, token) === ref, `${name}: the art's markup differs from docs/art/svg/${name}.svg`);
  ok(!/#[0-9A-Fa-f]{3,8}\b/.test(mine.replace(/url\(#[^)]*\)|id='[^']*'|>[^<]*</g, "")), `${name}: a colour value in the markup (tokens only)`);
}
const README_METALS: Record<string, string[]> = {
  bronze: ["#F6D2AE", "#D49461", "#9A5E30", "#E2AB76"],
  silver: ["#FFFFFF", "#D3DCEF", "#97A4C0", "#E6ECF8"],
  gold: ["#FBEDC4", "#E6C67E", "#D2AC5E", "#EED79C"],
  platinum: ["#F2FCFF", "#AEEAF7", "#62B9CE", "#D6F7FF"],
  obsidian: ["#4A5680", "#1E2640", "#0B0F1C", "#36406A"],
};
const README_INK: Record<string, string> = { bronze: "#2A1608", silver: "#151B2C", gold: "#1A1206", platinum: "#08202A" };
for (const [m, stops] of Object.entries(README_METALS)) {
  stops.forEach((s, i) => ok(token(`--jz-metal-${m}-${i + 1}`).toUpperCase() === s, `--jz-metal-${m}-${i + 1} is not ${s}`));
  if (README_INK[m]) ok(token(`--jz-ink-${m}`).toUpperCase() === README_INK[m], `--jz-ink-${m} is not ${README_INK[m]}`);
}
ok(token("--jz-ink-obsidian") === token("--jz-gold"), "obsidian's ink is not the gold");
ok(token("--jz-glow").toUpperCase() === "#F3D894", "--jz-glow is not #F3D894");
ok(token("--jz-art-edge").toUpperCase() === "#06080F", "--jz-art-edge is not #06080F");

/* 3. Captain Joulz */
const poses = JSON.parse(readFileSync("docs/art/source/captain-poses.json", "utf8")) as Record<string, unknown>;
for (const name of ["ready", "run", "win"] as const)
  ok(JSON.stringify(H.CAPTAIN_POSES[name]) === JSON.stringify(poses[name]), `the ${name} pose differs from captain-poses.json`);
const S = 3;
const W = 180 * S;
const HH = 240 * S;
for (const pose of ["ready", "run", "win"] as const) {
  const ref = createCanvas(W, HH);
  const rx = ref.getContext("2d");
  rx.fillStyle = "#0F1424";
  rx.fillRect(0, 0, W, HH);
  rx.drawImage(await loadImage(readFileSync(`docs/art/svg/captain-joulz-${pose}.svg`)), 0, 0, W, HH);
  const mine = createCanvas(W, HH);
  const mx = mine.getContext("2d") as unknown as CanvasRenderingContext2D;
  mx.fillStyle = "#0F1424";
  mx.fillRect(0, 0, W, HH);
  mx.translate(10 * S, 40 * S);
  mx.scale(S, S);
  H.drawCaptain(mx, H.captainArtRig(H.captainRig(), pose));
  const a = rx.getImageData(0, 0, W, HH).data;
  const b = (mx as unknown as ReturnType<typeof rx.getContext>).getImageData(0, 0, W, HH).data;
  let big = 0;
  for (let k = 0; k < a.length; k += 4) {
    const d = Math.max(Math.abs(a[k]! - b[k]!), Math.abs(a[k + 1]! - b[k + 1]!), Math.abs(a[k + 2]! - b[k + 2]!));
    if (d > 96) big++;
  }
  const share = big / (W * HH);
  ok(share < 0.005, `Captain Joulz ${pose}: ${(100 * share).toFixed(2)} % of pixels differ from the approved SVG`);
}

/*
 * 4. The games' figures are no bigger than the figure they replace. Today's hero already reaches past its body
 * (Grappler's hands to the rope, Moon Climb's glow and headband tails), so each pose's drawn extent (left, right,
 * top, bottom, measured at 4×) is held to the old figure's, recorded on main ca4066ce
 * (scripts/fixtures/hero-bounds-main.json), plus half a pixel. Grappler's figure is measured at its game's drawing
 * scale (GRAPPLER_HERO_GROW, 8 Nov 2026, approved by Joe): down + 0.5 px as before (it grows from the soles), across
 * + 3 px, up + 3.5 px. Roofbound clips its runner to its collision box across; its grown rev-2 runner (×1.65,
 * ROOFBOUND_HERO_GROW) is held to the box's ±16 px across, 25 px up (18 + the 7 px headroom) and 18 px down.
 * `--record=<main checkout>` re-measures the old figure (main's module has no growth, so it measures main's figure).
 */
const Z = 4;
type Ext = [number, number, number, number];
type Mods = { H: typeof H; drawNinja: typeof drawNinja };
function ink(draw: (x: CanvasRenderingContext2D) => void, C = 120): Ext {
  const c = createCanvas(C * Z, C * Z);
  const x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
  x.translate((C * Z) / 2, (C * Z) / 2);
  x.scale(Z, Z);
  draw(x);
  const d = (x as unknown as { getImageData: (a: number, b: number, c: number, d: number) => { data: Uint8ClampedArray } }).getImageData(0, 0, C * Z, C * Z).data;
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (let y = 0; y < C * Z; y++)
    for (let i = 0; i < C * Z; i++)
      if (d[(y * C * Z + i) * 4 + 3]! > 40) {
        l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, y); b = Math.max(b, y);
      }
  const h = (C * Z) / 2;
  return [(h - l) / Z, (r + 1 - h) / Z, (h - t) / Z, (b + 1 - h) / Z];
}
function measure(m: Mods): Record<string, Ext> {
  const out: Record<string, Ext> = {};
  const motion = [[0, 0, 0, 0], [6, -1, 1, 0.9], [-6, 2, 1, -0.9], [0, 6, 1, 0], [3, -6, 0.6, 0.4]] as const;
  // Grappler's two caves (swing.renderer.ts: the cave figure and the jungle's larger one), the arms round the clock.
  for (const [name, headR, stick, hy, ny, hipy, arm, fx, fy] of [
    ["cave", 3.4, 2.4, -6.5, -3, 3, 8, 3, 9],
    ["jungle", 4.2, 3, -7.5, -3.2, 3.6, 9.5, 3.6, 11],
  ] as const)
    for (const [mi, [mx, my, sp, face]] of motion.entries())
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const ax = Math.cos(ang), ay = Math.sin(ang);
        const p = Object.assign(m.H.heroPose(), {
          headR, stick, headX: 0, headY: hy, neckX: 0, neckY: ny, hipX: 0, hipY: hipy, shoulderX: 0, shoulderY: ny,
          handAX: ax * arm, handAY: ny + ay * arm, handBX: ax * (arm - 1) + ay * 2.4, handBY: ny + ay * (arm - 1) - ax * 2.4,
          footAX: -fx, footAY: fy, footBX: fx, footBY: fy, moveX: mx, moveY: my, speed: sp, face, gentle: true,
        });
        // The game's drawing scale (swing.renderer.ts sets it on both figures); absent on main's module.
        if (m.H.heroGrow && m.H.GRAPPLER_HERO_GROW) m.H.heroGrow(p, m.H.GRAPPLER_HERO_GROW);
        out[`grappler-${name}-m${mi}-a${a}`] = ink((x) => m.H.drawHero(x, p));
      }
  // Moon Climb through its own drawNinja (the gear overlaid).
  for (const pose of [0, 1, 2, 3, 4])
    for (const face of [1, -1])
      for (const tick of [0, 7, 19])
        out[`ninja-p${pose}-f${face}-t${tick}`] = ink((x) => m.drawNinja(x, 0, 0, pose, face, tick, pose === 2 ? 0.7 : 0, 1));
  return out;
}
const FIXTURE = "scripts/fixtures/hero-bounds-main.json";
const record = process.argv.find((a) => a.startsWith("--record="))?.slice(9);
if (record) {
  const root = resolve(record);
  const old = measure({
    H: (await import(`${root}/src/lib/arcade/hero.renderer.ts`)) as typeof H,
    drawNinja: ((await import(`${root}/src/lib/arcade/ricochetNinja.renderer.ts`)) as { drawNinja: typeof drawNinja }).drawNinja,
  });
  writeFileSync(FIXTURE, JSON.stringify(old, null, 0) + "\n");
  console.log(`recorded ${Object.keys(old).length} poses from ${root} to ${FIXTURE}`);
}
{
  const old = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Ext>;
  const now = measure({ H, drawNinja });
  const sides = ["left", "right", "top", "bottom"];
  // Grappler (drawn larger, 8 Nov 2026): + 3 px across, + 3.5 px up, + 0.5 px down; everything else + 0.5 px.
  const GRAPPLER_ALLOW = [3, 3, 3.5, 0.5];
  for (const [key, ext] of Object.entries(now)) {
    const was = old[key];
    ok(Boolean(was), `${key}: no recorded extent on main`);
    if (!was) continue;
    const allow = key.startsWith("grappler-") ? GRAPPLER_ALLOW : [0.5, 0.5, 0.5, 0.5];
    ext.forEach((v, i) => ok(v <= was[i]! + allow[i]!, `${key}: drawn ${v.toFixed(2)} px to the ${sides[i]}, the old figure ${was[i]!.toFixed(2)} (+${allow[i]} allowed)`));
  }
}

/*
 * 4a. Moon Climb's bigger ninja (ricoRev 4). Joe's explicit approval, 15 Nov 2026 (the Action overhaul's stage 2: "a
 * bigger ninja, the same approach as Grappler"): on ricoRev 4 the sim's body box is MOON_BIG_HW × MOON_BIG_HH (34 × 68,
 * was 26 × 52) and the same figure is drawn at ninjaArtScale(4) = 17 / 13. Each pose's drawn extent is held to the old
 * stamps' allowance grown by that scale, (main's recorded figure + 0.5) × 17 / 13 (the fixture above, never
 * re-recorded), plus 0.25 px (one sample of the 4× measure). The old stamps' figure (scale 1) stays held to main's
 * exactly as before, above.
 */
{
  const { ninjaArtScale } = await import("../src/lib/arcade/ricochetNinja.renderer");
  const { MOON_BIG_HW, MOON_BIG_HH, NINJA_HW, NINJA_HH } = await import("../src/lib/arcade/ricochetNinja");
  const k = ninjaArtScale(4);
  ok(k === MOON_BIG_HW / NINJA_HW && Math.abs(k - MOON_BIG_HH / NINJA_HH) < 1e-9 && ninjaArtScale(3) === 1 && ninjaArtScale(2) === 1, `Moon Climb's drawing scale: ricoRev 4 ${k}, the body box's own growth; 1 before`);
  const old = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Ext>;
  for (const pose of [0, 1, 2, 3, 4])
    for (const face of [1, -1])
      for (const tick of [0, 7, 19]) {
        const key = `ninja-p${pose}-f${face}-t${tick}`;
        const was = old[key]!;
        const ext = ink((x) => drawNinja(x, 0, 0, pose, face, tick, pose === 2 ? 0.7 : 0, k));
        ext.forEach((v, i) => ok(v <= (was[i]! + 0.5) * k + 0.25, `ricoRev 4 ${key}: drawn ${v.toFixed(2)} px to the ${["left", "right", "top", "bottom"][i]}, main's figure + 0.5 × ${k.toFixed(3)} = ${((was[i]! + 0.5) * k).toFixed(2)} (+0.25, one 4× sample)`));
      }
}

/*
 * 4a2. Moon Climb's 30 × 60 ninja (ricoRev 5). Joe's approval of 20 Nov 2026 (the polish plan's row C3.5; D5): on ricoRev 5
 * the sim's body box is MOON_MID_HW × MOON_MID_HH (30 × 60, between the 26 × 52 and 34 × 68 boxes) and the same figure
 * is drawn at ninjaArtScale(5) = 15 / 13. Held as 4a holds rev 4's: each pose's drawn extent within main's recorded
 * figure + 0.5, × 15 / 13 (the fixture above, never re-recorded), plus 0.25 px (one sample of the 4× measure).
 * Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5, the 30 × 60 ninja): this block added.
 */
{
  const { ninjaArtScale } = await import("../src/lib/arcade/ricochetNinja.renderer");
  const { MOON_MID_HW, MOON_MID_HH, NINJA_HW, NINJA_HH } = await import("../src/lib/arcade/ricochetNinja");
  const k = ninjaArtScale(5);
  ok(k === MOON_MID_HW / NINJA_HW && Math.abs(k - MOON_MID_HH / NINJA_HH) < 1e-9, `Moon Climb's drawing scale: ricoRev 5 ${k}, the body box's own growth`);
  const old = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Ext>;
  for (const pose of [0, 1, 2, 3, 4])
    for (const face of [1, -1])
      for (const tick of [0, 7, 19]) {
        const key = `ninja-p${pose}-f${face}-t${tick}`;
        const was = old[key]!;
        const ext = ink((x) => drawNinja(x, 0, 0, pose, face, tick, pose === 2 ? 0.7 : 0, k));
        ext.forEach((v, i) => ok(v <= (was[i]! + 0.5) * k + 0.25, `ricoRev 5 ${key}: drawn ${v.toFixed(2)} px to the ${["left", "right", "top", "bottom"][i]}, main's figure + 0.5 × ${k.toFixed(3)} = ${((was[i]! + 0.5) * k).toFixed(2)} (+0.25, one 4× sample)`));
      }
}

/*
 * 4c. Grappler swingRev 18's bigger hero: Joe's explicit approval, 15 Nov 2026 (the Action overhaul's stage 2), its own
 * entry beside main's recorded bounds (which stay exactly as recorded and still hold every older figure above). On the
 * new stamp the hero's body is 14 px (10 before) and the jungle figure is drawn GRAPPLER_V18_SCALE (1.4, the radius
 * ratio) about the body's centre, so each pose's drawn extent is held to main's jungle figure's, plus the Grappler
 * allowance, both times 1.4, plus half a pixel: the same figure filling the larger hit circle as it filled the old one.
 */
{
  ok(H.GRAPPLER_V18_SCALE === 1.4, `swingRev 18's figure scale is ${H.GRAPPLER_V18_SCALE}, not the approved 1.4 (14 px over 10)`);
  const old = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, Ext>;
  const k = H.GRAPPLER_V18_SCALE;
  const ALLOW = [3, 3, 3.5, 0.5];
  const big = measure({ H, drawNinja });
  let n = 0;
  for (const [key, ext] of Object.entries(big)) {
    if (!key.startsWith("grappler-jungle-")) continue;
    const was = old[key]!;
    // The same pose drawn as swing.renderer.ts draws it on swingRev 18: scaled k about the body's centre.
    const scaled = ext.map((v) => v * k) as Ext;
    scaled.forEach((v, i) => ok(v <= (was[i]! + ALLOW[i]!) * k + 0.5, `swingRev 18 ${key}: drawn ${v.toFixed(2)} px to the ${["left", "right", "top", "bottom"][i]}, main's ${was[i]!.toFixed(2)} (+${ALLOW[i]}) × ${k}`));
    n++;
  }
  // And measured for real at that scale (the figure drawn under the scale, its detail cut-off at the real size).
  const p = Object.assign(H.heroPose(), {
    headR: 4.2, stick: 3, headX: 0, headY: -7.5, neckX: 0, neckY: -3.2, hipX: 0, hipY: 3.6, shoulderX: 0, shoulderY: -3.2,
    handAX: 0, handAY: -12.7, handBX: -2.4, handBY: -11.7, footAX: -3.6, footAY: 11, footBX: 3.6, footBY: 11, detailScale: k, gentle: true,
  });
  H.heroGrow(p, H.GRAPPLER_HERO_GROW);
  const real = ink((x) => { x.scale(k, k); H.drawHero(x, p); });
  const was = old["grappler-jungle-m0-a6"]!;
  real.forEach((v, i) => ok(v <= (was[i]! + ALLOW[i]!) * k + 0.75, `swingRev 18's hanging figure drawn at ×${k}: ${v.toFixed(2)} px to the ${["left", "right", "top", "bottom"][i]} (main's ${was[i]!.toFixed(2)} + ${ALLOW[i]}, × ${k})`));
  ok(n === 40, `swingRev 18's allowance covers the 40 jungle poses (${n})`);
}

/* 4b. Roofbound's grown rev-2 runner (flipArt.renderer.ts drawRunnerHero's joints at ×1.65) inside its box across. */
{
  const room = H.ROOFBOUND_HERO_HEADROOM_PX;
  ok(room === 7, `Roofbound's headroom is ${room} px, not the approved 7`);
  for (const stride of [0, 1.5, -1.5])
    for (const face of [1, 0, -1]) {
      const p = Object.assign(H.heroPose(), {
        headR: 3.4, stick: 2.4, scale: 1.65, headX: 0, headY: -6.5, neckX: 0, neckY: -3, hipX: 0, hipY: 3, shoulderX: 0, shoulderY: -3,
        handAX: -5, handAY: 2 + stride, handBX: 5, handBY: 1 - stride, footAX: -3 + stride, footAY: 9, footBX: 3 - stride, footBY: 9,
        moveX: face * 4, moveY: 0, speed: Math.abs(face) * 0.6, face, gentle: true,
      });
      H.heroGrow(p, H.ROOFBOUND_HERO_GROW);
      const [l, r, t, b] = ink((x) => { x.scale(1.65, 1.65); H.drawHero(x, p); });
      const key = `roofbound-s${stride}-f${face}`;
      ok(l <= 16 && r <= 16, `${key}: drawn ${l.toFixed(2)} / ${r.toFixed(2)} px across, the box ±16`);
      ok(t <= 18 + room, `${key}: drawn ${t.toFixed(2)} px up, at most ${18 + room}`);
      ok(b <= 18, `${key}: drawn ${b.toFixed(2)} px down, at most 18`);
    }
}

/* 5. celebration poses */
{
  const v = H.heroVictoryPose(H.heroPose(), 50, 200, 100, 0);
  ok(v.footAY === 200 && v.footBY === 200, "the victory pose's feet are off the ground");
  ok(v.handAY < v.headY && v.handBY < v.headY && v.handAX < v.headX && v.handBX > v.headX, "the victory pose's arms are not up in a V");
  let lowest = Infinity;
  let highest = -Infinity;
  for (let k = 0; k < 40; k++) {
    const p = H.heroRunPose(H.heroPose(), 50, 200, 100, k / 40);
    const g = Math.max(p.footAY, p.footBY);
    lowest = Math.min(lowest, g);
    highest = Math.max(highest, g);
  }
  ok(highest > 199 && highest <= 200.01 && lowest > 190, `the run cycle's feet ${lowest.toFixed(1)}–${highest.toFixed(1)}, not touching down and lifting under 10 px`);
  const c = createCanvas(200, 200);
  const x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
  H.drawHero(x, H.heroVictoryPose(H.heroPose(), 100, 190, 120, 0));
  H.drawHero(x, H.heroRunPose(H.heroPose(), 100, 190, 120, 0.3));
  H.drawHero(x, H.heroDancePose(H.heroPose(), 100, 190, 120, 140));
  ok(true, "the celebration poses draw");
}

/* 6. Medal and the art components */
for (const [place, metal] of [[1, "gold"], [2, "silver"], [3, "bronze"]] as const) {
  const html = renderToStaticMarkup(<Medal place={place} />);
  // Changed with Joe's approval, 29 Nov 2026 (S5 PR C): the medal art is the approved drawing or its Blender render.
  ok(html.includes("<svg") && (html.includes(`--jz-metal-${metal}-1`) || html.includes(medalRender(metal) ?? "\0")), `Medal ${place} does not draw the ${metal} medal art`);
  ok(!/>\s*\d\s*</.test(html), `Medal ${place} shows a number on the art`);
  ok(/role="img"/.test(html) && html.includes(`aria-label="${place === 1 ? "1st" : place === 2 ? "2nd" : "3rd"}"`), `Medal ${place} has no accessible label`);
  for (const [size, px] of [["s", 22], ["m", 36], ["l", 64]] as const)
    ok(renderToStaticMarkup(<Medal place={place} size={size} />).includes(`width="${px}"`), `Medal ${place} at ${size} is not ${px} px wide`);
}
ok(renderToStaticMarkup(<Medal place={1} shared />).includes('aria-label="Joint 1st"'), "a shared 1st does not read Joint 1st");
ok(/>4</.test(renderToStaticMarkup(<Medal place={4} />)), "4th lost its number");
ok(renderToStaticMarkup(<Emblem tier="volt" division={2} size={28} />).includes('aria-label="Volt II"'), "the emblem's label");
ok(renderToStaticMarkup(<Emblem tier="lightning" rank={37} size={150} />).includes("#<!-- -->37") || renderToStaticMarkup(<Emblem tier="lightning" rank={37} size={150} />).includes("#37"), "Lightning shows no rank");
ok(renderToStaticMarkup(<Badge kind="founder" player={42} />).includes("#0042"), "the founder badge's number is not data");
// Changed with Joe's approval, 29 Nov 2026 (S5 PR C): the plate is in the approved drawing's markup or in its Blender render.
ok(renderToStaticMarkup(<Trophy kind="championship" />).includes("CHAMPION") || renderToStaticMarkup(<Trophy kind="championship" />).includes(trophyRender("championship") ?? "\0"), "the championship trophy's plate");

// Stage 12 N3 (5 Dec 2026): Roofbound's run from the A1 rig. The sheet the app asks for is the file in public (its hash),
// every one of its eight frames' figure lies inside CAPTAIN_RUN_BOX, and the placement draws each frame inside the live
// revisions' runner box (12 px either side across, its 28 px height), so the art never leaves the collision box.
{
  const { createHash } = await import("node:crypto");
  const R = await import("../src/lib/arcade/captainRunSheet");
  const F = await import("../src/lib/arcade/flip");
  const bytes = readFileSync("public/identity/captain-rig/run.webp");
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
  const src = readFileSync("src/lib/arcade/captainRunSheet.ts", "utf8");
  ok(src.includes(`RUN_SHEET_HASH = "${hash}"`), `captainRunSheet.ts asks for run.webp?v=… not the file's hash ${hash}`);
  const img = await loadImage(bytes);
  ok(img.width === R.CAPTAIN_RUN_FRAMES * R.CAPTAIN_RUN_FRAME_W && img.height === R.CAPTAIN_RUN_FRAME_H, `the run sheet is ${img.width}×${img.height}`);
  const c = createCanvas(img.width, img.height);
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const px = x.getImageData(0, 0, img.width, img.height).data;
  const b = R.CAPTAIN_RUN_BOX;
  for (let f = 0; f < R.CAPTAIN_RUN_FRAMES; f++) {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let yy = 0; yy < img.height; yy++)
      for (let xx = 0; xx < R.CAPTAIN_RUN_FRAME_W; xx++)
        if ((px[(yy * img.width + f * R.CAPTAIN_RUN_FRAME_W + xx) * 4 + 3] ?? 0) > 0) {
          x0 = Math.min(x0, xx); x1 = Math.max(x1, xx + 1); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy + 1);
        }
    ok(x1 > 0, `run frame ${f} is empty`);
    ok(x0 >= b.x0 && x1 <= b.x1 && y0 >= b.y0 && y1 <= b.y1, `run frame ${f}'s figure (${x0}–${x1}, ${y0}–${y1}) leaves CAPTAIN_RUN_BOX`);
    const p = R.captainRunPlacement(f, F.FLIP_RUNNER_HALF_PX, F.FLIP_RUNNER_H_PX);
    const e = 1e-9;
    ok(p.dx >= -F.FLIP_RUNNER_HALF_PX - e && p.dx + p.dw <= F.FLIP_RUNNER_HALF_PX + e, `run frame ${f} is drawn ${p.dx}…${p.dx + p.dw} across, outside ±${F.FLIP_RUNNER_HALF_PX}`);
    ok(p.dy >= -F.FLIP_RUNNER_H_PX / 2 - e && p.dy + p.dh <= F.FLIP_RUNNER_H_PX / 2 + e, `run frame ${f} is drawn ${p.dy}…${p.dy + p.dh} up and down, outside the ${F.FLIP_RUNNER_H_PX} px box`);
    ok(Math.abs(p.dy + p.dh - F.FLIP_RUNNER_H_PX / 2) < 1e-6, `run frame ${f}'s feet are not on the box's floor`);
    ok(p.sx === f * R.CAPTAIN_RUN_FRAME_W + b.x0 && p.sw === b.x1 - b.x0, `run frame ${f}'s source rectangle`);
  }
}

// An unchanged ArtSvg re-rendered (a room or game clock tick) changes nothing in the DOM.
{
  const { createElement, Fragment } = await import("react");
  const { rerenderMutations } = await import("./rerender-mutations");
  const mutations = await rerenderMutations(() =>
    createElement(Fragment, null, createElement(Medal, { place: 2 }), createElement(Trophy, { kind: "championship" }), createElement(Emblem, { tier: "volt", division: 2 })),
  );
  if (mutations === 0) passes++;
  else fails.push(`an unchanged ArtSvg re-rendered makes ${mutations} DOM change(s): keep one dangerouslySetInnerHTML object per markup`);
}

if (fails.length) {
  for (const f of fails) console.log(`FAIL ${f}`);
  console.log(`FAIL art-check: ${fails.length} failed, ${passes} passed`);
  process.exit(1);
}
console.log(`PASS art-check: ${passes} checks (17 reward pieces byte for byte, metals, the three captain poses, game figures no bigger than before, celebrations, Medal)`);

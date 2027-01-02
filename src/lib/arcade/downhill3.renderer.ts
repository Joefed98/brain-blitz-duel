/**
 * Downhill's signed look in the flat view (downhillRev 3; looks build, December 2026; display only): the same bright
 * mountain, gates, arches and finishes as the 3D view (lib/three/games/downhillMtnView.ts), drawn on a 2D canvas from the
 * state alone through the same chase camera. Players without the 3D engine, or with reduced motion, see this one. The
 * first two stamps keep the night slope (downhill.renderer.ts).
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { artHash, reducedMotion } from "./art.renderer";
import { camSpace, polyPath, project, projectPoly, screenOf, type Projected, type V3 } from "./chaseCam";
import { downhillBeat, downhillGateLit, downhillPoles, downhillSplitGates, DH_BEAT, DH_LEAN_MAX, DH_PANEL_W, DH_POLE_R, type DownhillState } from "./downhill";
import { downhillSplitShown } from "./downhillBest";
import { drawLand, drawPeaks } from "./downhill3Land.renderer";
import { drawDaySkier } from "./downhill3Skier.renderer";
import { drawRaceSkier, flatLean, flatMemory, raceField, raceGhost, raceSnow, raceTracks, raceTrees } from "./downhillRaceFlat.renderer";
import { raceHillAt, raceRank, raceRows } from "./downhillRaceShow";
import { downhillEnd, downhillOutcome, DOWNHILL3_FINISH_MS, mtnEndPlace, shadeRound, type DownhillLossCause } from "./downhill3End";
import { downhillStateCam, dv3Skyline, dvX, dvZ, DV3_CAM, DV_PX_PER_M, type HillCam } from "./downhillView";
import { MTN_ARCH, mtnBeam, MTN_GOLD, MTN_LINE, MTN_MARK, MTN_SPLIT_AHEAD, MTN_START, MTN_TRUSS, mtnHill, mtnPale, mtnWinBack } from "@/lib/three/games/downhillMtnLayout";

type Ctx = CanvasRenderingContext2D;
export interface DayBounds { x0: number; y0: number; x1: number; y1: number }
/** `out`: it stands on or outside the nets. */
interface Item { z: number; draw: () => void; out: boolean }

const RED = "#d3202f", BLUE = "#1c55c4", GOLD = "#e8b04a", NAVY = "#14265e", WHITE = "#f7faff", INK = "#12182c"; // design-lint-ignore: game art (race paint)
const HAZE = "#cfe0f5", SNOW = "#e3ebfb", PALE = "#e3ebf8", ORANGE = "#f2542e"; // design-lint-ignore: game art (daylight)
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const f01 = (i: number, k: number): number => (artHash(i, k) % 1000) / 1000;
const inks = new Map<string, string>();
/** `a` a tenth-step of the way to `b` (kept: a frame asks for the same few hundred). */
function mix(a: string, b: string, t: number): string {
  const n = Math.round(Math.max(0, Math.min(1, t)) * 20), key = `${a}${b}${n}`;
  let c = inks.get(key);
  if (!c) {
    const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), u = n / 20;
    c = `rgb(${[16, 8, 0].map((s) => Math.round(((p >> s) & 255) * (1 - u) + ((q >> s) & 255) * u)).join(",")})`;
    inks.set(key, c);
  }
  return c;
}
const haze = (z: number, far: number): number => 0.62 * smooth(far * 0.3, far, z);

let ended: { tick: number; seed: number; at: number } | null = null;
/** Where the finish is: seconds into it, on the shared sequence's clock when it has one, else since the last tick. */
function finishOf(s: DownhillState, now: number): { t: number; cause: DownhillLossCause | null; home: boolean } | null {
  if (!s.ended) {
    ended = null;
    return null;
  }
  const end = downhillEnd(now), o = downhillOutcome(s), cause = end ? (end.win ? null : end.cause) : o?.result === "loss" ? (o.cause as DownhillLossCause) : null, ms = DOWNHILL3_FINISH_MS[cause ?? "win"];
  if (!ended || ended.tick !== s.tick || ended.seed !== s.py) ended = { tick: s.tick, seed: s.py, at: now };
  return { t: (end ? end.p * ms : reducedMotion() ? ms : Math.min(ms, now - ended.at)) / 1000, cause, home: s.ended === 1 };
}

/** The whole view over the bounds; `skier` draws him at the state it is given until his own pictures have arrived. */
export function drawDownhillDay(ctx: Ctx, s0: DownhillState, b: DayBounds, skier: (ctx: Ctx, cam: HillCam, s: DownhillState, still: boolean) => void): void {
  const still = reducedMotion(), now = still ? 0 : performance.now(), fin = finishOf(s0, now), finishS = dvZ(s0.plan.finish), base = downhillStateCam(s0);
  /** downhillRev 5: the race's own (downhillRaceFlat.renderer.ts). */
  const race = s0.plan.race, memory = race ? flatMemory(s0) : null, rank = race ? raceRank(s0) : (i: number) => i - s0.next, rows = race ? raceRows(race) : null;
  let s = s0;
  if (race) {
    const q = s0.ski!, off = q.air || q.hold;
    s = s0 = { ...s0, lean: Math.round((off ? 0 : q.skid ? Math.sign(q.edge) : flatLean(s0)) * DH_LEAN_MAX), tuck: 0 };
  }
  if (fin) {
    // A copy rolled on to where he stands, never the sim's own state.
    const from = dvZ(s0.py / 256), e = mtnEndPlace(from, 0, finishS, fin.home, fin.t), k = Math.max(0, 1 - fin.t * 2.4);
    s = { ...s0, py: Math.round(s0.py + (e.s - from) * DV_PX_PER_M * 256), tuck: 0, vx: fin.home ? Math.round(s0.vx * k) : s0.vx, vy: Math.max(256, Math.round(s0.vy * k)), lean: fin.home ? Math.round(s0.lean * k) : s0.lean } as DownhillState;
  }
  const hill = mtnHill(race ? raceHillAt(s, dvX(s.px / 256)) : base.hill, finishS), chase = fin ? downhillStateCam(s) : base, back = fin?.home && !fin.cause ? mtnWinBack(fin.t) : 0, cam: HillCam = { ...chase, pos: { x: chase.pos.x - chase.f.x * back, y: chase.pos.y - chase.f.y * back, z: chase.pos.z - chase.f.z * back }, hill }, z0 = dvZ(s.py / 256), W = cam.fenceR, end = finishS + MTN_ARCH, far = z0 + cam.far;
  const at = (x: number, z: number, up = 0): Projected | null => project(cam, { x, y: hill.y(z) + up, z });
  const stand = at;
  const quad = (pts: readonly V3[], ink: string) => {
    const q = projectPoly(cam, pts);
    if (!q) return;
    ctx.fillStyle = ink;
    ctx.beginPath();
    polyPath(q.pts, ctx);
    ctx.fill();
  };
  const flat = (xa: number, xb: number, za: number, zb: number, ink: string) => quad([{ x: xa, y: hill.y(za), z: za }, { x: xb, y: hill.y(za), z: za }, { x: xb, y: hill.y(zb), z: zb }, { x: xa, y: hill.y(zb), z: zb }], ink);
  const line = (p: Projected | null, q: Projected | null, w: number, ink: string) => {
    if (!p || !q) return;
    ctx.strokeStyle = ink;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  };

  /* ---- the sky and the peaks */
  const rise = dv3Skyline(cam.pos.z + DV3_CAM.back, DV3_CAM.back, cam.pos.y, hill), h = camSpace(cam, { x: cam.pos.x, y: cam.pos.y + rise * 1000, z: cam.pos.z + 1000 }), hy = h.z > 0 ? screenOf(cam, h).y : b.y0;
  if (!drawPeaks(ctx, cam, (hill.y(z0) - hill.y(z0 + 200)) / 200, b.x0, b.y0, b.x1, b.y1)) plainPeaks();
  function plainPeaks(): void {
    const g = ctx.createLinearGradient(0, hy - 330, 0, hy);
    g.addColorStop(0, "#6fa9e6"); // design-lint-ignore: game art (sky)
    g.addColorStop(1, "#d6e8fa"); // design-lint-ignore: game art (sky)
    ctx.fillStyle = g;
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    for (const [layer, step, tall, lift, lightInk, darkInk] of [[0, 118, 250, 60, "#c3d4ec", "#92aace"], [1, 84, 120, 14, "#d9e5f6", "#a9bedd"]] as const) { // design-lint-ignore: game art (peaks)
      const drift = cam.pos.x * (layer + 1) * 1.6, a = Math.floor((b.x0 + drift) / step) - 1, c = Math.ceil((b.x1 + drift) / step) + 1, top = (k: number) => hy - lift - tall * (0.45 + 0.55 * f01(k, 70 + layer)), low = hy + 16;
      for (let k = a; k <= c; k++) {
        const x = k * step - drift + (f01(k, 60 + layer) - 0.5) * step * 0.5, y = top(k), w = step * 1.25;
        const face = (e: number, ink: string) => {
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let j = 1; j <= 5; j++) ctx.lineTo(x + e * w * (j / 5) * (0.82 + 0.36 * f01(k * 9 + j, 40 + e)), y + (low - y) * (j / 5) ** 1.15);
          ctx.lineTo(x + 7 * (f01(k, 5) - 0.5), low);
          ctx.fill();
        };
        face(-1, darkInk);
        face(1, lightInk);
        // Rock showing on the shaded side.
        ctx.fillStyle = "rgba(96,120,164,.38)"; // design-lint-ignore: game art (rock)
        for (let j = 0; j < 5; j++) {
          const v = 0.16 + 0.15 * j, X = x - w * v * (0.2 + 0.5 * f01(k * 7 + j, 33)), Y = y + (low - y) * v;
          ctx.beginPath();
          ctx.moveTo(X, Y);
          ctx.lineTo(X - 13, Y + 23);
          ctx.lineTo(X - 2, Y + 17);
          ctx.lineTo(X + 7, Y + 27);
          ctx.fill();
        }
      }
    }
  }

  /* ---- the snow: banks, the cut piste and its lines */
  const lean = arcadeReducedEffects();
  const near = z0 - 11, STEP = race ? 3.75 : 7.5, plain = (z: number) => 1 - smooth(finishS + 60, finishS + 170, z) * 0.92;
  const bank = (x: number, z: number): number => hill.y(z) + Math.min(60, Math.max(0, Math.abs(x) - W - 1.5)) * 0.15 * plain(z);
  for (let z = Math.ceil((far + 60) / STEP) * STEP; z > near; z -= STEP) {
    const za = Math.max(near, z - STEP), t = haze(z - cam.pos.z, cam.far * 1.3);
    for (const e of [-1, 1]) {
      const X = [W * e, (W + 14) * e, (W + 62) * e, (W + 200) * e];
      for (let i = 0; i < 3; i += lean ? 3 : 1) quad([[X[i]!, za], [X[lean ? 3 : i + 1]!, za], [X[lean ? 3 : i + 1]!, z + 0.4], [X[i]!, z + 0.4]].map(([x, q]) => ({ x: x!, y: bank(x!, q!), z: q! })), mix(["#dfe8f8", "#ecf2fd", "#e2eaf9"][i]!, HAZE, t)); // design-lint-ignore: game art (banks)
    }
    flat(-W, W, za, z + 0.4, mix(SNOW, HAZE, t));
  }
  ctx.lineCap = "butt";
  // Fainter with distance, each stretch drawn once, and only the lines that show: strokes this long are the dearest thing here.
  for (let i = -64; i <= 64; i += lean ? 16 : 1) {
    const x = (i * W) / 64, pass = i % 16 === 0;
    for (const [from, to, a] of pass ? ([[0, 30, 0.24], [30, 70, 0.12]] as const) : ([[0, 22, 0.24], [22, 44, 0.13], [44, 78, 0.06]] as const)) {
      const p0 = at(x, near + 1.5 + from), p1 = at(x, near + 1.5 + to);
      if (p0 && p1 && (Math.max(p0.x, p1.x) < b.x0 || Math.min(p0.x, p1.x) > b.x1)) continue;
      ctx.beginPath();
      let on = false;
      for (let j = 0, n = lean ? 6 : (pass ? 12 : 5) * (race ? 2 : 1); j <= n; j++) {
        const p = at(x, near + 1.5 + from + (to - from) * (j / n) ** 1.7);
        if (!p) continue;
        if (on) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
        on = true;
      }
      ctx.strokeStyle = pass ? `rgba(120,146,200,${a})` : `rgba(150,172,218,${a})`; // design-lint-ignore: game art (corduroy)
      ctx.lineWidth = pass ? 1.5 : 1;
      ctx.stroke();
    }
  }

  /* ---- what stands on it, far to near */
  const items: Item[] = [], put = (z: number, draw: () => void) => items.push({ z, draw, out: false }), beyond = (z: number, draw: () => void) => items.push({ z, draw, out: true });
  const net = 5;
  const netting = ([x, xb]: readonly [number, number], [za, zb]: readonly [number, number], to: (z: number, draw: () => void) => void) => {
    const q = projectPoly(cam, [{ x, y: hill.y(za), z: za }, { x: xb, y: hill.y(zb), z: zb }, { x: xb, y: hill.y(zb) + 1.5, z: zb }, { x, y: hill.y(za) + 1.5, z: za }]);
    if (!q || q.pts.length < 4) return;
    to(q.z, () => {
      const t = haze(q.z, cam.far), [a, c, d, e] = q.pts as [Projected, Projected, Projected, Projected];
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = mix(ORANGE, HAZE, t);
      ctx.beginPath();
      polyPath(q.pts, ctx);
      ctx.fill();
      ctx.globalAlpha = 1;
      const on = (u: number, v: number) => ({ x: (a.x + (c.x - a.x) * u) * (1 - v) + (e.x + (d.x - e.x) * u) * v, y: (a.y + (c.y - a.y) * u) * (1 - v) + (e.y + (d.y - e.y) * u) * v });
      ctx.strokeStyle = mix(ORANGE, HAZE, t);
      ctx.lineWidth = q.z < 40 ? 1.4 : 1;
      ctx.beginPath();
      const n = lean ? 0 : q.z < 45 ? 6 : 2;
      for (let i = 0; i < n; i++) for (const [p, r] of [[on(i / n, 0), on((i + 1) / n, 1)], [on((i + 1) / n, 0), on(i / n, 1)]] as const) {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(r.x, r.y);
      }
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
      line(at(x, za), at(x, za, 1.75), Math.max(1, a.k * 0.08), WHITE);
    });
  };
  for (let k = Math.floor((z0 - 7) / net); k * net < Math.min(far, finishS + 8); k++) for (const x of [-W, W]) netting([x, x], [k * net, Math.min(finishS + 8, k * net + net)], beyond);
  if (race) {
    raceTrees(race, z0, far, (x, z, tall, n) => {
      const p = at(x, z);
      if (p) put(p.z, () => void (drawLand(ctx, `tree${(n % 3) as 0 | 1 | 2}`, p, haze(p.z, cam.far * 1.2), tall / 10, 0, b) || spruce(ctx, p, tall, haze(p.z, cam.far * 1.2), n)));
    }, (x, z) => netting(x, z, put));
    raceField(ctx, at, s0, flatMemory(s0), z0, Math.min(far, 90 + z0), put);
    if (!fin) raceGhost(ctx, at, s0, z0, put);
  }
  // Spruces, chalets and people beyond the nets, each from its own place's hash.
  for (let k = Math.floor((z0 - 6) / 6); k * 6 < (lean ? Math.min(far + 40, z0 + 90) : far + 40); k++) for (const e of [-1, 1]) {
    const n = k * 2 + (e > 0 ? 1 : 0), z = k * 6 + f01(n, 21) * 5, square = z > finishS - 10 && z < end + 60;
    const home = !square && k % 4 === (e > 0 ? 1 : 3) && f01(n, 22) < 0.85, x = e * (W + (home ? 9.5 + f01(n, 23) * 3 : 5 + f01(n, 24) ** 1.5 * 46));
    if (square ? k % 4 === 0 : home) {
      const X = square ? e * (W + 11 + f01(n, 23) * 5) : x, p = project(cam, { x: X, y: bank(X, z), z });
      if (p) beyond(p.z, () => void (drawLand(ctx, `home${(Math.abs(n) % 3) as 0 | 1 | 2}${e < 0 ? "l" : "r"}`, p, haze(p.z, cam.far * 1.2) + 0.1, 1, 0, b) || chalet(X, z, e, n)));
      continue;
    }
    if (square) continue;
    const p = project(cam, { x, y: bank(x, z), z });
    const tall = 6 + f01(n, 25) * 6;
    if (p) beyond(p.z, () => void (drawLand(ctx, `tree${(Math.abs(n) % 3) as 0 | 1 | 2}`, p, haze(p.z, cam.far * 1.2), tall / 10, 0, b) || spruce(ctx, p, tall, haze(p.z, cam.far * 1.2), n)));
  }
  const folk = (from: number, to: number, rows: number) => {
    for (let z = Math.max(from, z0 - 3); z < Math.min(to, far + 20); z += lean ? 5.25 : 1.05) for (const e of [-1, 1]) for (let r = 0; r < rows; r++) {
      const n = Math.round(z * 20) * 8 + r * 2 + (e > 0 ? 1 : 0), x = e * (W + 1 + r * 0.95 + f01(n, 3) * 0.3), p = project(cam, { x, y: bank(x, z) + r * 0.4, z });
      if (p) beyond(p.z, () => fan(ctx, p, n, now, fin?.cause ? 0 : 1));
    }
  };
  // A church in each hamlet, where the 3D view has them.
  for (let z = 190, i = 0; z < finishS - 170; z += 270, i++) {
    const x = (i % 2 ? 1 : -1) * (W + 21), p = z > z0 - 6 && z < far + 40 ? project(cam, { x, y: bank(x, z), z }) : null;
    if (p) beyond(p.z, () => steeple(x, z, bank(x, z)));
  }
  const splits = (race ? race.parts.slice(0, -1).map((q) => dvZ(q.y1)) : downhillSplitGates(s.plan.gates.length).map((n) => dvZ(s.plan.gates[n - 1]!.y))).map((z) => z + MTN_SPLIT_AHEAD);
  for (const z of splits) folk(z - 30, z + 6, 2);
  folk(finishS - 46, end + 6, 3);

  function chalet(x: number, z: number, e: number, n: number): void {
    const t = haze(z - cam.pos.z, cam.far * 1.2) + 0.1, yaw = e * (0.65 + f01(n, 9) * 0.2), c = Math.cos(yaw), q = Math.sin(yaw), y = bank(x, z) - 0.4, P = (u: number, v: number, up: number): V3 => ({ x: x + u * c - v * q, y: y + up, z: z - v * c - u * q });
    const w = 4.2, d = 4.7, hgt = 5.6, roof = 8.1, wood = mix(["#96603a", "#744a2e", "#ab7246"][n % 3]!, HAZE, t), dark = mix("#5a3a26", HAZE, t); // design-lint-ignore: game art (chalets)
    quad([P(e * w, d, 0), P(e * w, -d, 0), P(e * w, -d, hgt), P(e * w, d, hgt)], dark);
    quad([P(-e * w, d, 0), P(-e * w, -d, 0), P(-e * w, -d, hgt), P(-e * w, d, hgt)], dark);
    quad([P(-w, d, 0), P(w, d, 0), P(w, d, hgt), P(0, d, roof), P(-w, d, hgt)], wood);
    quad([P(-w, d, 0), P(w, d, 0), P(w, d, 2.5), P(-w, d, 2.5)], mix("#efe8dc", HAZE, t)); // design-lint-ignore: game art (plaster)
    for (const [i, u] of [-2.6, 0, 2.6].entries()) quad([P(u - 0.55, d, 3.3), P(u + 0.55, d, 3.3), P(u + 0.55, d, 4.6), P(u - 0.55, d, 4.6)], mix((n + i) % 2 ? "#ffd98f" : "#4d6f9b", HAZE, t * 0.7)); // design-lint-ignore: game art (windows)
    quad([P(-w - 0.2, d + 0.9, 2.6), P(w + 0.2, d + 0.9, 2.6), P(w + 0.2, d + 0.9, 3.2), P(-w - 0.2, d + 0.9, 3.2)], dark);
    for (const u of [-e, e]) quad([P(0, d + 1.2, roof + 0.75), P(0, -d - 1, roof + 0.75), P(u * (w + 1.1), -d - 1, hgt + 0.05), P(u * (w + 1.1), d + 1.2, hgt + 0.05)], mix(u > 0 ? "#fbfdff" : "#cfddf4", HAZE, t * 0.8)); // design-lint-ignore: game art (snow)
    for (const u of [-1, 1]) quad([P(0, d + 1.2, roof + 0.75), P(u * (w + 1.1), d + 1.2, hgt + 0.05), P(u * (w + 1.1), d + 1.2, hgt - 0.4), P(0, d + 1.2, roof + 0.15)], mix("#ffffff", HAZE, t * 0.6)); // design-lint-ignore: game art (snow)
  }

  /* ---- the start gate he leaves */
  const S0 = race ? -MTN_START.raceBack : 0;
  if (z0 < 12) put((at(0, S0)?.z ?? 0) - 0.02, () => {
    const { x, tall, r, lamps, wand } = MTN_START;
    for (const e of [-1, 1]) {
      const p = at(e * x, S0), t = at(e * x, S0, tall), c = at(e * x, S0, tall + 0.05);
      if (!p || !t || !c) continue;
      line(p, project(cam, { x: e * x - 1.24 * tall, y: hill.y(S0 - 0.72 * tall), z: S0 - 0.72 * tall }), p.k * r * 2, "rgba(96,130,205,.3)"); // design-lint-ignore: game art (shadow)
      line(p, t, p.k * r * 2, "#17235c"); // design-lint-ignore: game art (the start gate)
      line(at(e * x, S0, tall - 0.05), c, p.k * r * 2.24, "#c79a24"); // design-lint-ignore: game art (the start gate)
      lamps.forEach((h, i) => {
        const q = at(e * x, S0, h);
        if (!q) return;
        for (const [k, ink] of i < 2 ? ([[0.095, "rgba(255,110,60,.35)"], [0.07, "#ff5a36"]] as const) : ([[0.07, "#0d1536"]] as const)) { // design-lint-ignore: game art (the start gate)
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.arc(q.x, q.y, q.k * k, 0, 7);
          ctx.fill();
        }
      });
    }
    line(at(-x, S0, wand), at(-0.3, S0, wand), Math.max(1.5, (at(0, 0)?.k ?? 0) * 0.044), "#e0342a"); // design-lint-ignore: game art (the start gate)
  });

  /* ---- the gates */
  const pw = DH_PANEL_W / DV_PX_PER_M;
  s.plan.gates.forEach((gate, i) => {
    const z = dvZ(gate.y);
    if (z < z0 - 9 || z > far) return;
    const [l, r] = downhillPoles(s.lv, gate).map((p) => dvX(p / 256)) as [number, number], after = rank(i), pale = mtnPale(Math.max(0, after)), next = after === 0 && !fin?.home, taken = after < 0, paint = (rows?.[i] ?? i) % 2 ? BLUE : RED, over = memory?.over(s0, i), foot = at((l + r) / 2, z);
    if (!foot) return;
    if (next) put(foot.z + 0.6, () => flat(l + 0.08, r - 0.08, z - 0.31, z + 0.31, `${paint}d6`));
    for (const [inner, e] of [[l, -1], [r, 1]] as const) put(foot.z, () => {
      const ink = mix(paint, PALE, pale + haze(foot.z, cam.far) * 0.4), X = [inner, inner + e * pw];
      // A pole his arm has knocked goes over down the hill and out, and comes up again.
      const tip = over?.side === e ? over.a : 0, lie = Math.sin(tip) * 0.62, at = (x: number, q: number, up = 0) => (tip ? project(cam, { x: x + e * 0.78 * Math.sin(tip) * up, y: hill.y(q) + up * (Math.cos(tip) - lie * hill.slope(q)), z: q + lie * up }) : stand(x, q, up));
      // The day's shadow: back up the hill to the left, as the 3D view's sun throws it.
      const fall = (x: number, up: number): V3 => ({ x: x - 1.24 * up, y: hill.y(z - 0.72 * up), z: z - 0.72 * up }), shade = "rgba(96,130,205,.3)"; // design-lint-ignore: game art (shadow)
      quad([fall(X[0]!, 1), fall(X[1]!, 1), fall(X[1]!, 1.7), fall(X[0]!, 1.7)], shade);
      for (const x of X) line(at(x, z), project(cam, fall(x, 1)), Math.max(1, foot.k * 0.09), shade);
      const wide = Math.max(1.5, foot.k * 2 * (DH_POLE_R / DV_PX_PER_M)), a = at(X[0]!, z, 1.7), c = at(X[1]!, z, 1.7), d = at(X[1]!, z, 1), q = at(X[0]!, z, 1);
      if (a && c && d && q) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        polyPath([a, c, d, q], ctx);
        ctx.fill();
        const mid = { x: (a.x + d.x) / 2, y: (a.y + d.y) / 2 }, H = Math.abs(q.y - a.y);
        if (H > 5) {
          ctx.strokeStyle = "rgba(255,255,255,.85)"; // design-lint-ignore: game art (panel)
          ctx.lineWidth = Math.max(0.7, H * 0.05);
          for (const v of [0.1, 0.9]) {
            ctx.beginPath();
            ctx.moveTo(a.x + (q.x - a.x) * v, a.y + (q.y - a.y) * v);
            ctx.lineTo(c.x + (d.x - c.x) * v, c.y + (d.y - c.y) * v);
            ctx.stroke();
          }
          bolt(ctx, mid.x, mid.y, H * 0.6, WHITE);
        }
      }
      for (const x of X) {
        const p = at(x, z), t = at(x, z, 1.85);
        line(p, t, wide, ink);
        if (!t || !(next || (taken && downhillGateLit(s, i)))) continue;
        const R = Math.max(2, foot.k * 0.11);
        ctx.fillStyle = taken ? "rgba(255,160,40,.3)" : "rgba(255,255,255,.45)"; // design-lint-ignore: game art (lamp)
        ctx.beginPath();
        ctx.arc(t.x, t.y, R * 1.9, 0, 7);
        ctx.fill();
        ctx.fillStyle = taken ? "#ffa034" : "#ffffff"; // design-lint-ignore: game art (lamp)
        ctx.beginPath();
        ctx.arc(t.x, t.y, R, 0, 7);
        ctx.fill();
      }
    });
  });

  /* ---- the timing arches, the line and the red arch */
  // The last one stands past the red arch and keeps its bolt: nothing is timed there.
  [...splits, end + MTN_TRUSS.past].forEach((z, i) => {
    const p = at(0, z), last = i === splits.length;
    if (!p || z > far + (last ? 60 : 0)) return;
    put(p.z, () => {
      const X = W + 0.9, k = p.k, B = last ? MTN_TRUSS.tall : mtnBeam(hill, z);
      for (const e of [-1, 1]) line(at(e * X, z), at(e * X, z, B), Math.max(1.2, k * 0.3), WHITE);
      for (const u of [0, 0.62]) line(at(-X, z, B + u), at(X, z, B + u), Math.max(1, k * 0.11), WHITE);
      for (let j = 0; j < 26; j++) line(at(-X + (j * 2 * X) / 26, z, B + (j % 2) * 0.62), at(-X + ((j + 1) * 2 * X) / 26, z, B + ((j + 1) % 2) * 0.62), Math.max(0.6, k * 0.05), WHITE);
      const say = last ? null : downhillSplitShown(s, i), big = last ? MTN_TRUSS.board : say ? 1.4 : 1.25, w = (say ? 6.7 : 1.15 * big) * k, m = last ? 0.6 : 1.1, a = at(0, z, B + m + big), c = at(0, z, B + m - big);
      if (!a || !c) return;
      ctx.fillStyle = NAVY;
      ctx.fillRect(a.x - w, a.y, w * 2, c.y - a.y);
      ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (snow)
      ctx.fillRect(a.x - w, a.y - 0.14 * k, w * 2, 0.2 * k);
      const mid = (a.y + c.y) / 2;
      if (!say) return bolt(ctx, a.x, mid, 1.6 * big * k, GOLD);
      ctx.font = `800 ${(2.1 * k).toFixed(1)}px Archivo, system-ui, sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const u = ctx.measureText(say.time).width, v = ctx.measureText(say.gap).width, gap = 0.5 * k, f = Math.min(1, (w * 1.86) / (u + v + gap));
      ctx.save();
      ctx.translate(a.x - ((u + v + gap) * f) / 2, mid + 0.05 * k);
      ctx.scale(f, f);
      ctx.fillStyle = WHITE;
      ctx.fillText(say.time, 0, 0);
      ctx.fillStyle = say.good ? "#4df0a0" : "#ffb0a6"; // design-lint-ignore: game art (the split's gap)
      ctx.fillText(say.gap, u + gap, 0);
      ctx.restore();
    });
  });
  const home = at(0, finishS);
  if (finishS < far) put((home?.z ?? 0) + 3, () => {
    const { half, n } = MTN_LINE, w = (2 * W) / n;
    flat(-W, W, finishS - half, finishS + half, WHITE);
    for (let i = 0; i < n; i++) flat(-W + i * w, -W + (i + 1) * w, finishS - (i % 2 ? half : 0), finishS + (i % 2 ? 0 : half), INK);
    flat(-W, W, finishS - half - 0.2, finishS - half - 0.1, RED);
  });
  // Bolt flags on tall poles before the arch.
  for (let i = 0; i < 3; i++) for (const e of [-1, 1]) {
    const z = end - 8 - i * 9, x = e * (W + 0.6), p = at(x, z), t = at(x, z, 5.6);
    if (!p || !t || z > far + 25) continue;
    put(p.z, () => {
      const k = p.k, c = [RED, BLUE, GOLD][(i + (e > 0 ? 1 : 0)) % 3]!, wave = still ? 0 : Math.sin(now / 260 + i * 1.7 + e) * 0.1 * k;
      line(p, t, Math.max(1, k * 0.1), WHITE);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y + 0.1 * k);
      ctx.quadraticCurveTo(t.x + 0.95 * k, t.y + 0.1 * k + wave * 2, t.x + 1.9 * k, t.y + 0.1 * k - wave);
      ctx.lineTo(t.x + 1.9 * k, t.y + 1.3 * k - wave);
      ctx.quadraticCurveTo(t.x + 0.95 * k, t.y + 1.3 * k + wave * 2, t.x, t.y + 1.3 * k);
      ctx.fill();
      bolt(ctx, t.x + 0.95 * k, t.y + 0.7 * k + wave, 0.9 * k, c === GOLD ? NAVY : WHITE);
    });
  }
  const arch = at(0, end);
  if (arch && end < far + 25) {
    beyond(arch.z + 60, () => steeple(-9.5, end + 60, hill.y(end + 60)));
    put(arch.z, () => {
      const k = arch.k, X = 9.6, bow = Array.from({ length: 9 }, (_, i) => (i / 8) * (Math.PI / 2)).map((q) => [X - 2.7 + Math.cos(q) * 2.7, 5.2 + Math.sin(q) * 2.7] as const);
      const way = [[-X, 0] as const, ...bow.map(([x, y]) => [-x, y] as const), ...bow.slice().reverse(), [X, 0] as const].map(([x, y]) => at(x, end, y));
      if (way.some((p) => !p)) return;
      const path = (w: number, ink: string, dy = 0) => {
        ctx.strokeStyle = ink;
        ctx.lineWidth = w;
        ctx.lineJoin = "round";
        ctx.beginPath();
        way.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y + dy) : ctx.moveTo(p!.x, p!.y + dy)));
        ctx.stroke();
      };
      const a = at(-7, end, 6.8), c = at(7, end, 5.5);
      if (a && c) {
        const n = 28, w = (c.x - a.x) / n, H = (c.y - a.y) / 3;
        ctx.fillStyle = WHITE;
        ctx.fillRect(a.x, a.y, c.x - a.x, c.y - a.y);
        ctx.fillStyle = INK;
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) ctx.fillRect(a.x + i * w, a.y + j * H, w, H);
      }
      path(1.45 * k, "#a31425"); // design-lint-ignore: game art (the arch's shade)
      path(1.05 * k, RED, -0.12 * k);
      line(at(-6, end, 8.7), at(6, end, 8.7), 0.3 * k, "#ffffff"); // design-lint-ignore: game art (snow)
      if (fin?.home && !fin.cause) {
        const on = smooth(0.1, 0.4, fin.t) * (1 - smooth(0.9, 2.2, fin.t)), y = way[9]!.y, R = 15 * k;
        if (on > 0.004) {
          const q = ctx.createRadialGradient(arch.x, y, 0, arch.x, y, R);
          q.addColorStop(0, `rgba(255,246,214,${(0.95 * on).toFixed(3)})`); // design-lint-ignore: game art (the arch lighting up)
          q.addColorStop(0.35, `rgba(255,214,120,${(0.5 * on).toFixed(3)})`); // design-lint-ignore: game art (the arch lighting up)
          q.addColorStop(1, "rgba(255,206,104,0)"); // design-lint-ignore: game art (the arch lighting up)
          ctx.fillStyle = q;
          ctx.fillRect(arch.x - R, y - R, R * 2, R * 2);
        }
      }
    });
  }
  function steeple(x: number, z: number, y: number): void {
    const foot = project(cam, { x, y, z });
    if (foot && drawLand(ctx, "church", foot, haze(foot.z, cam.far * 1.2) + 0.1)) return;
    const t = 0.18, wall = mix("#f3ede2", HAZE, t), K = 0.66, Q = (dx: number, up: number): V3 => ({ x: x + dx * K, y: y + up * K, z }); // design-lint-ignore: game art (church)
    quad([Q(-2, 0), Q(12, 0), Q(12, 8), Q(5, 12.5), Q(-2, 8)], mix("#e2dccf", HAZE, t)); // design-lint-ignore: game art (church)
    quad([Q(-3, 0), Q(3, 0), Q(3, 19), Q(-3, 19)], wall);
    quad([Q(-3.9, 18.6), Q(3.9, 18.6), Q(0, 34)], mix("#3f7f74", HAZE, t)); // design-lint-ignore: game art (church)
    const p = project(cam, Q(0, 15));
    if (!p) return;
    ctx.fillStyle = NAVY;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = p.k * 0.17;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.k * 1.15, 0, 7);
    ctx.fill();
    ctx.stroke();
  }

  /* ---- him, his cuts and his snow */
  const feet = at(dvX(s.px / 256), z0), x0 = dvX(s.px / 256);
  put(feet?.z ?? 1, () => {
    if (!feet) return;
    // The cuts his edges leave, curving back the way he came.
    const slip = s.vx / Math.max(256, s.vy), bend = (s.lean / DH_LEAN_MAX) * 0.02;
    if (memory) {
      if (!lean) raceTracks(ctx, at, memory, z0);
    }
    else for (const e of [-0.2, 0.2]) for (const [ink, w, o] of [["rgba(112,142,205,.6)", 0.09, 0], ["rgba(255,255,255,.9)", 0.045, 0.07]] as const) { // design-lint-ignore: game art (tracks)
      ctx.beginPath();
      for (let j = 0, on = false; j <= 9; j++) {
        const d = 0.6 + j * 0.75, p = d > z0 ? null : at(x0 + e + o - slip * d + bend * d * d * 2, z0 - d);
        if (!p) break;
        if (on) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
        on = true;
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, feet.k * w);
      ctx.stroke();
    }
    if (!fin && s.flat > 0) {
      const { off } = downhillBeat(s.flat), to = off <= 0 ? -off : DH_BEAT - off;
      for (const [r, o] of [[0.9, 0.42], [0.9 * (1 + 1.6 * Math.min(1, to / DH_BEAT)), off > 0 ? 0.6 * Math.max(0, 1 - off / 8) : 0.6]] as const) {
        ctx.strokeStyle = `rgba(63,102,180,${o.toFixed(3)})`; // design-lint-ignore: game art (the push beat, pressed into the snow)
        ctx.lineWidth = Math.max(1, feet.k * 0.07);
        ctx.beginPath();
        ctx.ellipse(feet.x, feet.y, r * feet.k, r * feet.k * 0.55, 0, 0, 7);
        ctx.stroke();
      }
    }
    const rest = fin?.home ? smooth(0.2, 1.1, fin.t) : 0;
    if (!(memory ? drawRaceSkier(ctx, cam, at, s, memory, z0, rest) : drawDaySkier(ctx, cam, s, rest, still))) skier(ctx, cam, s, still);
    if (fin?.home && !fin.cause) marks(x0, fin.t);
    if (fin?.cause === "penalty") {
      const up = smooth(0.1, 0.5, fin.t), p = at(x0 - 1.35, z0), t = at(x0 - 1.25, z0, 2.1 * up);
      line(p, t, Math.max(2, feet.k * 0.07), RED);
      if (t) {
        ctx.fillStyle = RED;
        ctx.fillRect(t.x - feet.k * 0.95, t.y, feet.k * 0.95, feet.k * 0.68 * up);
      }
    }
    if (memory && !fin && !still && !lean) raceSnow(ctx, at, s0);
    if (!still) spray(s, feet, x0, fin);
  });
  function spray(q: DownhillState, foot: Projected, x: number, end: typeof fin): void {
    const lean = q.lean / DH_LEAN_MAX, hard = Math.abs(lean), quick = Math.min(1, q.vy / 256 / 4.6), side = lean > 0 ? -1 : 1, burst = end ? Math.max(0, 1 - end.t / (end.home ? 2.6 : 1.5)) : 0;
    if (end?.home && !end.cause) fountains(foot, x, end.t);
    const n = end ? Math.round(90 * burst) : Math.round(8 * quick + 130 * hard * quick);
    ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (snow)
    for (let i = 0; i < n; i++) {
      const r = f01(i * 31 + (end ? 7 : q.tick * 7), 5), v = f01(i * 57 + (end ? 3 : q.tick * 13), 6), w = f01(i * 91 + 5, 7), age = end ? Math.min(1, end.t / 1.3) * (0.5 + 0.5 * r) : r, e = end ? (i % 2 ? 1 : -1) : hard > 0.1 ? side : i % 2 ? 1 : -1;
      const p = at(x + e * ((end ? 0.9 : 0.35) + age * (end ? 1.6 : 0.4 + 1.7 * hard) + v * 0.6), z0 - 0.35 - age * (end ? 0.2 : 1.7) - w * 0.7, 0.05 + age * (1 - age) * (end ? 6 * v + 1 : 0.4 + 1.9 * hard));
      if (!p) continue;
      ctx.globalAlpha = (1 - age) * 0.95;
      const R = Math.max(0.8, foot.k * (0.02 + v * (end ? 0.05 : 0.035)));
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  /** The win's two striped flags spring up beside him, a star of gold light at each head and its beam on the snow. */
  function marks(x: number, t: number): void {
    const up = smooth(0, 0.22, t), lit = smooth(0.15, 0.5, t) * (1 - smooth(1.5, 2.6, t));
    for (const e of [-1, 1]) {
      const p = at(x + e * MTN_MARK.x, finishS), q = at(x + e * (MTN_MARK.x - MTN_MARK.lean * MTN_MARK.tall), finishS, MTN_MARK.tall * up);
      if (!p || !q) continue;
      const k = p.k, w = (MTN_MARK.cloth[0] / MTN_MARK.stripes) * k, h = MTN_MARK.cloth[1] * k;
      if (lit > 0.004) {
        const g = ctx.createLinearGradient(q.x, q.y, q.x, p.y);
        g.addColorStop(0, `rgba(255,222,132,${(0.7 * lit).toFixed(3)})`); // design-lint-ignore: game art (the win's light)
        g.addColorStop(1, "rgba(255,238,180,0)"); // design-lint-ignore: game art (the win's light)
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(p.x - e * 2.4 * k, p.y);
        ctx.lineTo(p.x - e * 0.1 * k, p.y);
        ctx.fill();
      }
      line(p, q, Math.max(2, k * 0.1), RED);
      for (let i = 0; i < MTN_MARK.stripes; i++) {
        ctx.fillStyle = i % 2 ? WHITE : RED;
        ctx.fillRect(q.x + (e > 0 ? 0 : -MTN_MARK.stripes * w) + i * w, q.y + 0.04 * k, w + 0.3, h * up);
      }
      if (lit <= 0.004) continue;
      const r = 0.75 * k, g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, `rgba(255,236,170,${lit.toFixed(3)})`); // design-lint-ignore: game art (the win's light)
      g.addColorStop(1, "rgba(255,214,110,0)"); // design-lint-ignore: game art (the win's light)
      ctx.fillStyle = g;
      ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
    }
  }
  /** The win at the line: snow thrown up either side of him, in gold light that comes in low from the two flag poles. */
  function fountains(foot: Projected, x: number, t: number): void {
    const on = smooth(0.15, 0.5, t) * (1 - smooth(1.5, 2.6, t)), k = foot.k, w = b.x1 - b.x0, top = at(x, finishS, MTN_GOLD)?.y ?? foot.y;
    if (on > 0.004) for (const [u, v, r, a, f] of [[b.x0, top, 0.3 * w, 0.22, 1], [b.x1, top, 0.3 * w, 0.22, 1], [foot.x, foot.y + 0.35 * k, 0.6 * w, 0.42, 0.42]] as const) {
      ctx.save();
      ctx.translate(u, v);
      ctx.scale(1, f);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(255,222,132,${(a * on).toFixed(3)})`); // design-lint-ignore: game art (the win's light)
      g.addColorStop(1, "rgba(255,222,132,0)"); // design-lint-ignore: game art (the win's light)
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.restore();
    }
    ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (snow)
    for (let i = 0; i < 260; i++) {
      const r = f01(i * 13, 11), v = f01(i * 29, 12), w = f01(i * 47, 13), u = (t - 0.1 - r * 0.7) / 1.5, e = i % 2 ? 1 : -1;
      if (u <= 0 || u >= 1) continue;
      const p = at(x + e * (0.9 + v * 0.7 + u * (0.5 + 1.1 * w)), finishS + 0.2 + w * 2.2, 0.05 + 4 * u * (1 - u) * (0.7 + 1.5 * v));
      if (!p) continue;
      ctx.globalAlpha = Math.min(1, (1 - u) * 1.6) * 0.95;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.9, k * (0.018 + r * 0.03)), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // What stands on or outside the nets first: from between them nothing on the course is ever hidden by it.
  items.sort((p, q) => Number(q.out) - Number(p.out) || q.z - p.z);
  // The hill hides what is beyond its crests: `lid` is how high up the picture the snow has reached by each depth.
  const LID = 3, lid: number[] = [], foot: number[] = [];
  for (let d = 2; d < cam.far + 60; d += LID) {
    const p = project(cam, { x: cam.pos.x, y: hill.y(cam.pos.z + d), z: cam.pos.z + d }), y = p ? p.y : b.y1;
    foot.push(y);
    lid.push(Math.min(y, lid[lid.length - 1] ?? Infinity));
  }
  for (const it of items) {
    const i = Math.max(0, Math.min(lid.length - 1, Math.floor((it.z - 2) / LID))), top = lid[i]!;
    if (foot[i]! - top < 1.5) {
      it.draw();
      continue;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x0, b.y0, b.x1 - b.x0, Math.max(0, top - b.y0));
    ctx.clip();
    it.draw();
    ctx.restore();
  }
  if (fin?.cause && feet) {
    ctx.save();
    ctx.translate(b.x0, b.y0);
    shadeRound(ctx, b.x1 - b.x0, b.y1 - b.y0, feet.x - b.x0, feet.y - feet.k * 0.9 - b.y0, smooth(0.35, 1.7, fin.t));
    ctx.restore();
  }
}

function bolt(ctx: Ctx, x: number, y: number, h: number, ink: string): void {
  const k = h / 26;
  ctx.fillStyle = ink;
  ctx.beginPath();
  ([[2, -13], [-7, 1], [-0.5, 1], [-3, 13], [7, -3], [0.5, -3]] as const).forEach(([a, b], i) => (i ? ctx.lineTo(x + a * k, y + b * k) : ctx.moveTo(x + a * k, y + b * k)));
  ctx.fill();
}
function spruce(ctx: Ctx, p: Projected, tall: number, t: number, n: number): void {
  const h = tall * p.k, w = h * 0.2, dark = mix("#1c4a44", HAZE, t), snow = mix("#f4f9ff", HAZE, t * 0.7); // design-lint-ignore: game art (spruce)
  for (let i = 0; i < 5; i++) {
    const y = p.y - h * (0.08 + i * 0.17), r = w * (1 - i * 0.17), top = y - h * 0.27, sway = (f01(n * 5 + i, 8) - 0.5) * r * 0.3;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(p.x, top);
    ctx.lineTo(p.x + r + sway, y);
    ctx.lineTo(p.x - r + sway, y);
    ctx.fill();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(p.x, top);
    ctx.lineTo(p.x + r + sway, y);
    ctx.lineTo(p.x + r * 0.45, y - h * 0.02);
    ctx.lineTo(p.x + r * 0.2, y - h * 0.08);
    ctx.lineTo(p.x - r * 0.35, y - h * 0.07);
    ctx.fill();
  }
}
const JACKETS = ["#c8202f", "#1f57c2", "#e0a93a", "#eef2fa", "#1f8f86", "#3a3f63", "#e2662c"]; // design-lint-ignore: game art (jackets)
function fan(ctx: Ctx, p: Projected, n: number, now: number, cheer: number): void {
  const k = p.k, y = p.y - (cheer ? Math.max(0, Math.sin(now / 160 + n)) * 0.12 * k : 0), ink = JACKETS[artHash(n, 11) % 7]!;
  if (drawLand(ctx, `fan${(((artHash(n, 11) % 7) * 2 + (cheer && n % 3 === 0 ? 0 : 1)) % 14) as 0}`, p, haze(p.z, 260), 1, p.y - y)) return;
  ctx.fillStyle = "#22283c"; // design-lint-ignore: game art (trousers)
  ctx.fillRect(p.x - 0.18 * k, y - 0.7 * k, 0.36 * k, 0.7 * k);
  ctx.fillStyle = ink;
  ctx.fillRect(p.x - 0.26 * k, y - 1.35 * k, 0.52 * k, 0.75 * k);
  if (cheer && n % 3 === 0) {
    ctx.fillRect(p.x - 0.4 * k, y - 1.95 * k, 0.14 * k, 0.75 * k);
    ctx.fillRect(p.x + 0.26 * k, y - 1.95 * k, 0.14 * k, 0.75 * k);
  }
  ctx.fillStyle = ["#8a5a3c", "#e2b190", "#c98f68"][n % 3]!; // design-lint-ignore: game art (faces)
  ctx.fillRect(p.x - 0.14 * k, y - 1.62 * k, 0.28 * k, 0.28 * k);
  ctx.fillStyle = JACKETS[(artHash(n, 11) + 3) % 7]!;
  ctx.fillRect(p.x - 0.16 * k, y - 1.76 * k, 0.32 * k, 0.17 * k);
}

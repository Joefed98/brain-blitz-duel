/**
 * Apex's closed 3D circuits (the Sports redesign, Dec 2026; display only; a tool, not a check). The sim's circuits are
 * curvature lists that do not close when laid out flat (Sunset Park turns 188° in a lap, Harbour Run −56°, Ridge Loop
 * 137°) and cross themselves. Joe (review of #763, 18 Dec 2026): close the 3D circuit so it never crosses itself, the
 * sim's track unchanged. This tool finds, for every track a racingRev 5 deal can race on (each circuit at each level's
 * hairpins), a closed centre line that never comes near itself, and writes it to
 * src/lib/three/games/racing3dCircuits.data.ts.
 *
 * How. The lap's 1,290 segments keep their length (SEG_M); only their headings move. Starting from a circle, an
 * elastic relaxation (Adam on the headings) pulls each segment's turn towards the sim's own (a homotopy from the
 * circle's to the sim's over the first 60 % of the steps), weighted 4 in corners, hairpins and chicanes, 1 in sweepers
 * and 0.15 on straights (so the straights take most of the bend), while a penalty keeps the loop closed and any two
 * parts more than RACING_CLOSED_GAP segments apart at least the track's separation apart: twice the widest tyre wall's
 * back the track is raced with (Easy's on the plain circuits, Expert's on its tighter hairpins) plus 3 m. Both
 * windings are tried; the lower energy is kept. The turn of each segment is stored in 1/256ths of the sim's curvature
 * unit; racing3dLayout.ts integrates it and spreads the last few millimetres of closing error along the lap.
 * three-racing-check proves the result on every circuit and level (closed, no two parts within each other's walls, the
 * corners' turns kept).
 *
 *   bun scripts/racing-3d-circuits.ts            # writes the data file (about a minute a track)
 *   bun scripts/racing-3d-circuits.ts --check    # exits 1 if a dealt track has no entry
 */
import { writeFileSync } from "node:fs";
import { RACING_CIRCUITS, RACING_LAP_SEGS as N, RACING_WALL_X, racingCircuit, racingTightFor, type RacingLevelSettings } from "../src/lib/arcade/racing";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { RACING_CLOSED } from "../src/lib/three/games/racing3dCircuits.data";
import { ANG, LAT_M, RACING_CLOSED_GAP, SEG_M as L, WALL_T_M, racingTrackKey } from "../src/lib/three/games/racing3dLayout";

const OUT = "src/lib/three/games/racing3dCircuits.data.ts";
const ITERS = 30_000;

/** Every track a racingRev 5 deal races on, with the widest wall it is raced with. */
function dealtTracks(): { circuit: number; tight: number; wallM: number }[] {
  const levels: (RacingLevelSettings | null)[] = [null, ...(["easy", "hard", "expert"] as const).map((l) => gameLevelSettings<RacingLevelSettings>("racing", l))];
  const out = new Map<string, { circuit: number; tight: number; wallM: number }>();
  for (let circuit = 0; circuit < RACING_CIRCUITS.length; circuit++)
    for (const lv of levels) {
      const tight = racingTightFor(lv, circuit);
      const wallM = (lv?.wall ?? RACING_WALL_X) * LAT_M;
      const key = `${circuit}:${tight}`;
      const had = out.get(key);
      if (!had || had.wallM < wallM) out.set(key, { circuit, tight, wallM });
    }
  return [...out.values()];
}

function relax(circuit: number, tight: number, sep: number, w: 1 | -1): { kappa: Float64Array; e: number; min: number } {
  const tr = racingCircuit(circuit, tight);
  const kind = new Int8Array(N);
  for (const s of tr.sections) for (let q = 0; q < s.len; q++) kind[s.start + q] = s.kind;
  const tgt = new Float64Array(N);
  const W = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    tgt[i] = ((tr.curve[(i - 1 + N) % N]! + tr.curve[i]!) / 2) * ANG;
    const k = Math.max(kind[i]!, kind[(i - 1 + N) % N]!);
    W[i] = k === 0 ? 0.15 : k === 1 ? 1 : 4;
  }
  const TW = 2 * Math.PI * w;
  const phi = new Float64Array(N);
  for (let i = 0; i < N; i++) phi[i] = (TW * (i + 0.5)) / N;
  const px = new Float64Array(N + 1);
  const pz = new Float64Array(N + 1);
  const fx = new Float64Array(N + 1);
  const fz = new Float64Array(N + 1);
  const kap = (i: number) => (i === 0 ? phi[0]! - (phi[N - 1]! - TW) : phi[i]! - phi[i - 1]!);
  const gap = (i: number, j: number) => Math.min(Math.abs(i - j), N - Math.abs(i - j));
  const CELL = sep;
  const energy = (grad: Float64Array | null, alpha: number, stat: { min: number }) => {
    for (let i = 0; i < N; i++) {
      px[i + 1] = px[i]! + L * Math.sin(phi[i]!);
      pz[i + 1] = pz[i]! - L * Math.cos(phi[i]!);
    }
    let e = 0;
    if (grad) grad.fill(0);
    fx.fill(0);
    fz.fill(0);
    for (let i = 0; i < N; i++) {
      const d = (kap(i) - (alpha * tgt[i]! + ((1 - alpha) * TW) / N)) / 0.01;
      e += W[i]! * d * d;
      if (grad) {
        const g = (2 * W[i]! * d) / 0.01;
        grad[i] = grad[i]! + g;
        const p = (i - 1 + N) % N;
        grad[p] = grad[p]! - g;
      }
    }
    const cells = new Map<number, number[]>();
    for (let i = 0; i < N; i++) {
      const k = Math.floor(px[i]! / CELL) * 100003 + Math.floor(pz[i]! / CELL);
      let a = cells.get(k);
      if (!a) cells.set(k, (a = []));
      a.push(i);
    }
    for (let i = 0; i < N; i++) {
      const cx = Math.floor(px[i]! / CELL);
      const cz = Math.floor(pz[i]! / CELL);
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          const a = cells.get((cx + dx) * 100003 + cz + dz);
          if (!a) continue;
          for (const j of a) {
            if (j <= i || gap(i, j) < RACING_CLOSED_GAP) continue;
            const ddx = px[i]! - px[j]!;
            const ddz = pz[i]! - pz[j]!;
            const d = Math.hypot(ddx, ddz);
            if (d < stat.min) stat.min = d;
            if (d >= sep) continue;
            const v = sep - d;
            e += 10 * v * v;
            const g = (-20 * v) / Math.max(d, 1e-6);
            fx[i] = fx[i]! + g * ddx;
            fz[i] = fz[i]! + g * ddz;
            fx[j] = fx[j]! - g * ddx;
            fz[j] = fz[j]! - g * ddz;
          }
        }
    }
    e += 10 * (px[N]! ** 2 + pz[N]! ** 2);
    fx[N] = fx[N]! + 20 * px[N]!;
    fz[N] = fz[N]! + 20 * pz[N]!;
    if (grad) {
      let sx = 0;
      let sz = 0;
      for (let k = N; k >= 1; k--) {
        sx += fx[k]!;
        sz += fz[k]!;
        grad[k - 1] = grad[k - 1]! + L * (Math.cos(phi[k - 1]!) * sx + Math.sin(phi[k - 1]!) * sz);
      }
    }
    return e;
  };
  const grad = new Float64Array(N);
  const m = new Float64Array(N);
  const v = new Float64Array(N);
  let lr = 2e-3;
  for (let it = 1; it <= ITERS; it++) {
    energy(grad, Math.min(1, it / (ITERS * 0.6)), { min: Infinity });
    for (let i = 0; i < N; i++) {
      m[i] = 0.9 * m[i]! + 0.1 * grad[i]!;
      v[i] = 0.999 * v[i]! + 0.001 * grad[i]! ** 2;
      phi[i] = phi[i]! - (lr * (m[i]! / (1 - 0.9 ** it))) / (Math.sqrt(v[i]! / (1 - 0.999 ** it)) + 1e-8);
    }
    if (it > ITERS * 0.6) lr = Math.max(2e-5, lr * 0.9998);
  }
  const stat = { min: Infinity };
  const e = energy(null, 1, stat);
  const kappa = new Float64Array(N);
  for (let i = 0; i < N; i++) kappa[i] = kap(i);
  return { kappa, e, min: stat.min };
}

const tracks = dealtTracks();
if (process.argv.includes("--check")) {
  const missing = tracks.filter((t) => !RACING_CLOSED[racingTrackKey(racingCircuit(t.circuit, t.tight))]);
  for (const t of missing) console.log(`FAIL ${RACING_CIRCUITS[t.circuit]!.name} (hairpins +${t.tight}) has no closed 3D layout: run bun scripts/racing-3d-circuits.ts`);
  if (!missing.length) console.log(`PASS every dealt track (${tracks.length}) has a closed 3D layout`);
  process.exit(missing.length ? 1 : 0);
}
const lines: string[] = [];
for (const t of tracks) {
  const sep = 2 * (t.wallM + WALL_T_M) + 3;
  const runs = ([1, -1] as const).map((w) => ({ w, ...relax(t.circuit, t.tight, sep, w) }));
  const best = runs.sort((a, b) => a.e - b.e)[0]!;
  const q = new Int16Array(N);
  for (let i = 0; i < N; i++) q[i] = Math.round((best.kappa[i]! / ANG) * 256);
  const b64 = Buffer.from(q.buffer).toString("base64");
  const key = racingTrackKey(racingCircuit(t.circuit, t.tight));
  console.log(`${RACING_CIRCUITS[t.circuit]!.name} +${t.tight}: winding ${best.w}, separation ${sep.toFixed(1)} m, closest ${best.min.toFixed(2)} m, energy ${best.e.toFixed(0)}`);
  lines.push(`  // ${RACING_CIRCUITS[t.circuit]!.name}, hairpins +${t.tight}: separation ${sep.toFixed(1)} m (walls ${t.wallM.toFixed(2)} m), closest ${best.min.toFixed(2)} m.`);
  lines.push(`  ${JSON.stringify(key)}: { w: ${best.w}, k: ${JSON.stringify(b64)} },`);
}
writeFileSync(
  OUT,
  `/**
 * Apex's closed 3D circuits (display only; written by scripts/racing-3d-circuits.ts, never by hand): per track (keyed by
 * racingTrackKey), the lap's winding (+1 clockwise, a right-hand loop) and each segment's turn in 1/256ths of the sim's
 * curvature unit, as little-endian Int16 in base64. racing3dLayout.ts lays the 3D road along it.
 */
export const RACING_CLOSED: Readonly<Record<string, { w: 1 | -1; k: string }>> = {
${lines.join("\n")}
};
`,
);
console.log(`wrote ${OUT}`);

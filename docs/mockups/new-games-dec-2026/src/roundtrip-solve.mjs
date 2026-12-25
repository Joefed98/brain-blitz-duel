// Round Trip: proves the "best loop" on every map the gallery shows. Reads the <solver> block of src/pages/roundtrip.js and
// the kit's seeded rng, runs them unchanged, and for each level prints the towns, the closest pair, and the Held-Karp
// shortest loop. It checks Held-Karp against a brute-force search of every loop (no pruning) for the 8-town and 11-town maps, and
// against Held-Karp from every other start town for all four (a loop's length must not depend on where it starts).
//
//   node docs/mockups/new-games-dec-2026/src/roundtrip-solve.mjs [--all]   (--all also brute-forces the 14-town maps: 13! orders each, minutes)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const kit = readFileSync(join(SRC, "kit.js"), "utf8");
const page = readFileSync(join(SRC, "pages/roundtrip.js"), "utf8");
const rngSrc = kit.match(/function rng\(seed\) \{[\s\S]*?\n\}/)[0];
const block = page.match(/\/\/ <solver>[^\n]*\n([\s\S]*?)\/\/ <\/solver>/)[1];
const api = new Function(`${rngSrc}\n${block}\nreturn { MAP, LV, dealTowns, costMatrix, heldKarp, tourLen };`)();
const { LV, dealTowns, costMatrix, heldKarp, tourLen } = api;

// brute force: every one of the (n-1)! orders from town 0, no pruning
function bruteFull(C) {
  const n = C.length, rest = [...Array(n - 1).keys()].map((i) => i + 1);
  let best = Infinity, count = 0;
  const perm = (arr, k, acc, last) => {
    if (k === arr.length) { count++; const v = acc + C[last][0]; if (v < best) best = v; return; }
    for (let i = k; i < arr.length; i++) {
      [arr[k], arr[i]] = [arr[i], arr[k]];
      perm(arr, k + 1, acc + C[last][arr[k]], arr[k]);
      [arr[k], arr[i]] = [arr[i], arr[k]];
    }
  };
  perm(rest, 0, 0, 0);
  return { best, count };
}
function rotate(C, s) { const n = C.length, idx = [...Array(n).keys()].map((i) => (i + s) % n); return idx.map((a) => idx.map((b) => C[a][b])); }

let fail = 0;
const eq = (a, b) => Math.abs(a - b) < 1e-9;
for (const [key, L] of Object.entries(LV)) {
  const T = dealTowns(L), C = costMatrix(T, L);
  let mn = Infinity;
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) mn = Math.min(mn, Math.hypot(T[i].x - T[j].x, T[i].y - T[j].y));
  const t0 = performance.now();
  const hk = heldKarp(C);
  const ms = performance.now() - t0;
  const okTour = eq(tourLen(C, hk.tour), hk.len) && new Set(hk.tour).size === T.length;
  let starts = true;
  for (let s = 1; s < T.length; s++) if (!eq(heldKarp(rotate(C, s)).len, hk.len)) starts = false;
  let line = `${key.padEnd(6)} n=${String(T.length).padStart(2)} seed=${L.seed}${L.river ? ` river toll ${L.toll} km` : ""}  closest pair ${mn.toFixed(1)} km  best loop ${hk.len.toFixed(3)} km (shown ${Math.round(hk.len)})  Held-Karp ${ms.toFixed(0)} ms  tour ${hk.tour.join("-")}-0`;
  line += `\n         tour length re-added ${okTour ? "ok" : "MISMATCH"}; Held-Karp from all ${T.length} start towns ${starts ? "agree" : "DISAGREE"}`;
  if (!okTour || !starts) fail++;
  if (T.length <= (process.argv.includes("--all") ? 14 : 11)) {
    const t1 = performance.now();
    const b = bruteFull(C);
    line += `; brute force (all ${b.count} orders, ${((performance.now() - t1) / 1000).toFixed(1)} s) ${b.best.toFixed(3)} km ${eq(b.best, hk.len) ? "= Held-Karp" : "DIFFERS"}`;
    if (!eq(b.best, hk.len)) fail++;
  }
  console.log(line);
}
console.log(fail ? `FAIL: ${fail} mismatch(es)` : "PASS: every shown map's best loop is exact");
process.exit(fail ? 1 : 0);

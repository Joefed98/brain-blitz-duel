/* Finds a legal order from the position 11 pairs in to the last eight pairs (the states hold only the two ends) and adds it to states-mahjong.js as `order`. */
import { readFileSync, writeFileSync } from "node:fs";
const file = new URL("states-mahjong.js", import.meta.url), src = readFileSync(file, "utf8");
globalThis.window = globalThis; (0, eval)(src);
const S = STATES.mahjong, sl = S.slots, from = S.loss[3].face, to = S.win[0].face;
const free = (f, i) => {
  const a = sl[i];
  if (S.bridges.some((b, k) => b.includes(i) && S.keys[k].some((q) => f[q] >= 0))) return false;
  let l = false, r = false;
  for (let j = 0; j < sl.length; j++) {
    if (f[j] < 0 || j === i) continue;
    const b = sl[j], dx = b.x2 - a.x2, near = Math.abs(b.y2 - a.y2) < 2;
    if (b.z > a.z && Math.abs(dx) < 2 && near) return false;
    if (b.z === a.z && near) { if (dx === -2) l = true; if (dx === 2) r = true; }
  }
  return !(l && r);
};
for (const p of [S.start, S.mid, ...S.win, ...S.loss]) p.face.forEach((v, i) => { if (v >= 0 && +free(p.face, i) !== p.free[i]) throw new Error(`rule differs at ${i}`); });
const dead = new Set();
const go = (f, path) => {
  const left = f.map((v, i) => (v >= 0 && to[i] < 0 ? i : -1)).filter((i) => i >= 0);
  if (!left.length) return path;
  const key = left.join(); if (dead.has(key)) return null;
  const open = left.filter((i) => free(f, i));
  for (const i of open) for (const j of open) if (j > i && f[i] === f[j]) { const g = f.slice(); g[i] = g[j] = -1; const r = go(g, [...path, [i, j]]); if (r) return r; }
  dead.add(key); return null;
};
const order = go(from, []);
if (!order) throw new Error("no order");
S.order = order; S.orderFrom = S.loss[3].pairs;
writeFileSync(file, `${src.split("\n")[0]}\n(window.STATES ??= {}).mahjong = ${JSON.stringify(S)};\n`);
console.log(order.length, "pairs", JSON.stringify(order));

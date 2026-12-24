/**
 * vertigo-3d-check (24 Dec 2026; no browser): the race's 3D view (src/lib/three/games/vertigoStone3d.ts, vertigoRev 2 on)
 * against the rules it must keep.
 *
 *  1. Manifest: the data file's bounds, bytes and address are public/3d/vertigo/stone.glb's.
 *  2. The bounds rule (CLAUDE.md rule 3): on courses of every level the road's top ends where the ball rolls off, a tile fills
 *     the cell the sim judges, and the ball is as wide as the sim's.
 *  3. The switch: the stage asks for the view, vertigo3d.ts gives the race its own by a dynamic import, and the 2D painter
 *     and the sim never import three.js.
 *
 *   bun scripts/vertigo-3d-check.ts
 */
import { readFileSync } from "node:fs";
import { vertigoGameFor, vgDealOf, VG_GLASS, VG_TILES, VG_U, vgLevelOf, type VgState } from "../src/lib/arcade/vertigo";
import { VG_BALL } from "../src/lib/arcade/vertigoBall";
import { vgLayout, vgPieceLayout, vgScenePt } from "../src/lib/arcade/vertigoView";
import { layRoad } from "../src/lib/three/games/vertigoStone3d";
import { VERTIGOSTONE_3D_BOUNDS, VERTIGOSTONE_3D_BYTES, VERTIGOSTONE_3D_URL } from "../src/lib/three/games/vertigoStone3d.data";
import { boundsOff, readProps } from "./three-props";

let bad = 0;
const ok = (good: boolean, text: string) => {
  console.log(`${good ? "PASS" : "FAIL"} ${text}`);
  if (!good) bad++;
};

const { props, bytes, tag } = await readProps("public/3d/vertigo/stone.glb");
{
  const off = boundsOff(props, VERTIGOSTONE_3D_BOUNDS);
  ok(bytes === VERTIGOSTONE_3D_BYTES && VERTIGOSTONE_3D_URL.endsWith(tag) && off < 0.002, `1: the data file's bytes, address and ${props.size} bounds are the .glb's (${bytes} bytes, bounds off by ${off.toFixed(5)})`);
}

/** The model's width and length, as the view stretches a tile over its cell (one unit square, less its joint). */
const wide = (name: string, k: 0 | 2) => VERTIGOSTONE_3D_BOUNDS[name]!.max[k]! - VERTIGOSTONE_3D_BOUNDS[name]!.min[k]!;
{
  // At the ball a unit is about 100 px across on a phone, so 2 px is 0.02.
  let past = 0, short = 0, edges = 0;
  for (const level of ["easy", "normal", "hard", "expert"])
    for (const seed of [1, 7, 19, 42]) {
      const L = vgLayout(vgDealOf(vertigoGameFor(vgLevelOf(level), 3).init(seed) as VgState));
      L.course.pieces.forEach((p, i) => {
        if (p.kind === VG_TILES || p.kind === VG_GLASS) return;
        const { lawn } = layRoad(L, (q) => q === p), M = vgPieceLayout(L, i), hw = p.hw / VG_U, at = lawn.at;
        if (!at.length) return;
        // A lawn row is three points: both edges and the middle; the kerb's 0.02 stands outside it.
        const n = at.length / 9;
        for (let r = 0; r < n; r++) {
          const s = (p.s1 + ((p.s2 - p.s1) * r) / (n - 1)) / VG_U;
          for (const [k, u] of [[0, -hw + 0.02], [2, hw - 0.02]] as const) {
            const want = vgScenePt(M, s, u, -0.012), o = r * 9 + k * 3, d = Math.hypot(at[o]! - want[0], at[o + 1]! - want[1], at[o + 2]! - want[2]);
            past = Math.max(past, d);
            edges++;
          }
        }
      });
    }
  ok(edges > 5000 && past < 0.001, `2: ${edges} places along the road's edge stand where the sim's edge is (off by at most ${past.toFixed(5)} units, limit 0.02)`);
  const kerb = 0.071 - VERTIGOSTONE_3D_BOUNDS["kerb"]!.max[0]!;
  ok(Math.abs(kerb) < 0.02, `2: the kerb's outer face is the edge itself (off by ${kerb.toFixed(4)} units)`);
  for (const n of ["slab", "weak0", "weak1"]) for (const k of [0, 2] as const) short = Math.max(short, 1 - wide(n, k) * 0.985, wide(n, k) * 0.985 - 1);
  ok(short <= 0.06, `2: every tile fills its cell to within a joint of ${(short * 50).toFixed(1)}% a side`);
  const ball = VERTIGOSTONE_3D_BOUNDS["ball"]!.max[0]!;
  ok(Math.abs(ball - VG_BALL.r) < 0.02, `2: the ball's radius is ${ball.toFixed(4)} and the sim's half width ${VG_BALL.r.toFixed(4)}`);
}

{
  const read = (f: string) => readFileSync(f, "utf8");
  ok(/view3d="vertigo"/.test(read("src/puzzles/vertigo.tsx")) && /state\.rev >= VERTIGO_REV_RACE\)[\s\S]{0,300}import\("\.\/vertigoStone3d"\)/.test(read("src/lib/three/games/vertigo3d.ts")), "3: the stage asks for the view and the race's is its own dynamic import");
  const heavy = ["vertigo.ts", "vertigo.renderer.ts", "vertigoStone.renderer.ts", "vertigoFinish.renderer.ts"].filter((f) => /(from|import\() ?"(three|[^"]*lib\/three\/(?!projection))/.test(read(`src/lib/arcade/${f}`)));
  ok(heavy.length === 0, `3: the sim and the 2D painters never import three.js (the camera arithmetic is projection.ts, which has none)${heavy.length ? ` (${heavy.join(", ")})` : ""}`);
}
console.log(bad ? `FAIL vertigo-3d-check: ${bad} failed` : "PASS vertigo-3d-check");
process.exit(bad ? 1 : 0);

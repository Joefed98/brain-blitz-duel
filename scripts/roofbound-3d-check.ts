/**
 * roofbound-3d-check (24 Dec 2026; no browser): the cave's 3D view (src/lib/three/games/flipCave3d.ts, flipRev 16) against
 * the rules it must keep.
 *
 *  1. Manifest: the data file's bounds, bytes and address are public/3d/flip/cave.glb's.
 *  2. The bounds rule (CLAUDE.md rule 3): in courses of every level each bed's spikes, tips and all, stand between the first
 *     and the last tick the sim judges, and cover it with no row's gap a runner could read as a way through.
 *  3. The one Captain runs it: the view loads captain3d.ts, and holds every pose the 2D sheet has.
 *  4. The switch: the stage asks for the view, older corridors keep their 2D drawing, and the 2D painters and the sim never
 *     import three.js.
 *
 *   bun scripts/roofbound-3d-check.ts
 */
import { readFileSync } from "node:fs";
import { flipGameFor } from "../src/lib/arcade/flip";
import { CAVE_LEVELS, type CaveLevel, type CaveState } from "../src/lib/arcade/flipCave";
import { caveCourseShown, UNIT } from "../src/lib/arcade/flipCave.renderer";
import { POSES } from "../src/lib/arcade/flipCaveArt.renderer";
import { spikeRows, stands, threeView } from "../src/lib/three/games/flipCave3d";
import { FLIPCAVE_3D_BOUNDS, FLIPCAVE_3D_BYTES, FLIPCAVE_3D_URL } from "../src/lib/three/games/flipCave3d.data";
import { boundsOff, readProps } from "./three-props";

let bad = 0;
const ok = (good: boolean, text: string) => {
  console.log(`${good ? "PASS" : "FAIL"} ${text}`);
  if (!good) bad++;
};

const { props, bytes, tag } = await readProps("public/3d/flip/cave.glb");
{
  const off = boundsOff(props, FLIPCAVE_3D_BOUNDS);
  ok(bytes === FLIPCAVE_3D_BYTES && FLIPCAVE_3D_URL.endsWith(tag) && off < 0.002, `1: the data file's bytes, address and ${props.size} bounds are the .glb's (${bytes} bytes, bounds off by ${off.toFixed(5)})`);
}
{
  let past = 0, gap = 0, beds = 0;
  for (const level of Object.keys(CAVE_LEVELS) as CaveLevel[])
    for (const seed of [1, 7, 19, 42, 77]) {
      for (const h of caveCourseShown(flipGameFor(16, level).init(seed) as CaveState).haz) {
        if (h.k) continue; // open melt: one sheet, laid from its first tick to its last
        const long = (h.b - h.a) * UNIT, { rows, pitch, first } = spikeRows(long);
        beds++;
        for (let i = 0; i < 6; i++) {
          const b = FLIPCAVE_3D_BOUNDS[`row${i}`]!, deep = Math.max(-b.min[2]!, b.max[2]!);
          past = Math.max(past, deep - first, first + (rows - 1) * pitch + deep - long);
          gap = Math.max(gap, pitch - (b.max[2]! - b.min[2]!));
        }
      }
    }
  ok(beds > 500 && past < 0.001, `2: over ${beds} beds no spike is drawn past the ticks that hurt (at most ${Math.max(0, past).toFixed(4)} units)`);
  ok(gap < 0.1, `2: the rows meet: at most ${Math.max(0, gap).toFixed(3)} units between two (his boots are 0.3)`);
}
{
  const read = (f: string) => readFileSync(f, "utf8"), view = read("src/lib/three/games/flipCave3d.ts");
  const none = POSES.filter((p) => !stands(p));
  ok(/loadCaptain/.test(view) && none.length === 0, `3: the shared Captain, in each of the ${POSES.length} poses${none.length ? ` (missing ${none.join(", ")})` : ""}`);
  ok(/view3d="flip"/.test(read("src/puzzles/flip.tsx")) && threeView.supports(flipGameFor(16, "easy").init(1) as CaveState) && [13, 14, 15].every((r) => !threeView.supports(flipGameFor(r).init(1) as CaveState)), "4: the stage asks for the view, on flipRev 16 only");
  const heavy = ["flipCave.ts", "flipCave.renderer.ts", "flipCaveArt.renderer.ts", "flipFinish.renderer.ts"].filter((f) => /(from|import\() ?"(three|[^"]*lib\/three)/.test(read(`src/lib/arcade/${f}`)));
  ok(heavy.length === 0, `4: the sim and the 2D painters never import three.js${heavy.length ? ` (${heavy.join(", ")})` : ""}`);
}
console.log(bad ? `FAIL roofbound-3d-check: ${bad} failed` : "PASS roofbound-3d-check");
process.exit(bad ? 1 : 0);

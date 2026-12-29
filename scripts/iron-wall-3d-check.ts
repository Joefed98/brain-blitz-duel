/**
 * iron-wall-3d-check (24 Dec 2026; no browser): River Valley's 3D view (src/lib/three/games/bastionValley3d.ts, bastionRev 8)
 * against the rules it must keep.
 *
 *  1. Manifest: the data file's bounds, bytes and address are public/3d/bastion/bastion.glb's.
 *  2. The bounds rule (CLAUDE.md rule 3): every tank's hull and turret, live, knocked out and wrecked, at every angle and at
 *     sizes from the far road to the wall, is drawn inside the rectangle it stands on, and meets its sides.
 *  3. The switch: the stage asks for the view, bastion3d.ts gives River Valley its own by a dynamic import, older stamps keep
 *     theirs, and the 2D painter and the sim never import three.js.
 *
 *   bun scripts/iron-wall-3d-check.ts
 */
import { readFileSync } from "node:fs";
import { Mesh, Vector3 } from "three";
import { VALLEY_H } from "../src/lib/arcade/bastionValley";
import { Part } from "../src/lib/three/games/bastionValley3d";
import { BASTIONVALLEY_3D_BOUNDS, BASTIONVALLEY_3D_BYTES, BASTIONVALLEY_3D_URL } from "../src/lib/three/games/bastionValley3d.data";
import { boundsOff, readProps } from "./three-props";

let bad = 0;
const ok = (good: boolean, text: string) => {
  console.log(`${good ? "PASS" : "FAIL"} ${text}`);
  if (!good) bad++;
};

const { props, bytes, tag } = await readProps("public/3d/bastion/bastion.glb");
{
  const off = boundsOff(props, BASTIONVALLEY_3D_BOUNDS);
  ok(bytes === BASTIONVALLEY_3D_BYTES && BASTIONVALLEY_3D_URL.endsWith(tag) && off < 0.002, `1: the data file's bytes, address and ${props.size} bounds are the .glb's (${bytes} bytes, bounds off by ${off.toFixed(5)})`);
}

{
  const v = new Vector3();
  let out = 0, gap = 0, n = 0;
  for (let kind = 0; kind < 3; kind++)
    for (const [what, look] of [["hull", "live"], ["turret", "live"], ["turret", "gone"], ["wreck", "wreck"]] as const) {
      const part = new Part(props, kind, what, look, false);
      for (let side = -200; side <= 200; side += 10)
        for (const [w, h, k] of [[90, 52, 0.4], [90, 52, 1], [64, 30, 2.2]] as const) {
          const e = 140 - 0.13 * side, f = 300 + side * 0.1;
          part.place({ name: "", m: { a: k, b: 0, c: 0, d: k, e, f } as DOMMatrix, w, h, side, alpha: 1, flash: 0, burnt: 1 }, 1);
          part.group.updateMatrixWorld(true);
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          part.group.children[0]!.children.forEach((o, i) => {
            if (i % 2 === 0) return; // the dark line round it
            const P = (o as Mesh).geometry.getAttribute("position");
            for (let j = 0; j < P.count; j++) {
              v.fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld);
              const y = VALLEY_H - v.y;
              // What stands up off the deck is cut away in the shader at the rectangle's top.
              if (what === "hull" && y < f - 0.2) continue;
              x0 = Math.min(x0, v.x);
              x1 = Math.max(x1, v.x);
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y);
            }
          });
          n++;
          out = Math.max(out, e - x0, x1 - e - w * k, f - y0, y1 - f - h * k);
          gap = Math.max(gap, x0 - e, e + w * k - x1, f + h * k - y1);
        }
      part.dispose();
    }
  ok(out <= 0.5 && gap <= 2, `2: over ${n} places, no part is drawn past its rectangle by more than ${Math.max(0, out).toFixed(2)} px, and none stops more than ${gap.toFixed(2)} px short of its sides or foot (limit 2)`);
}

{
  const read = (f: string) => readFileSync(f, "utf8");
  ok(/view3d="bastion"/.test(read("src/puzzles/bastion.tsx")) && /isBastionValley\(state\.rev\)\) return \(await import\("\.\/bastionValley3d"\)\)/.test(read("src/lib/three/games/bastion3d.ts")), "3: the stage asks for the view and River Valley's is its own dynamic import");
  const light = ["bastionValley.ts", "bastionValley.renderer.ts", "bastionField.renderer.ts", "bastionFinish.renderer.ts"].filter((f) => /(from|import\() ?"(three|[^"]*lib\/three)/.test(read(`src/lib/arcade/${f}`)));
  ok(light.length === 0, `3: the sim and the 2D painters never import three.js${light.length ? ` (${light.join(", ")})` : ""}`);
}
console.log(bad ? `FAIL iron-wall-3d-check: ${bad} failed` : "PASS iron-wall-3d-check");
process.exit(bad ? 1 : 0);

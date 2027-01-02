/*
 * Builds look.js: the signed console's own drawing (src/lib/arcade/chargebankLook2.renderer.ts) as one plain script the prototype
 * page can load, with its private pieces opened up as window.LOOK. Reads the app's files, writes only look.js beside itself.
 * Run from the repo root: bun docs/prototypes/chargebank-dec31/build-look.ts
 */
import { resolve } from "node:path";
import type { BunPlugin } from "bun";

const root = resolve(import.meta.dir, "../../..");
const open = [
  "paintConsole", "paintFront", "frontParts", "lights", "runs", "sheet", "paintCells", "paintRing", "paintFault", "paintBar", "paintLamps",
  "paintDeadLamp", "paintChevrons", "paintCharge", "paintBank", "ringLight", "words", "lit", "litKept", "strike", "winFinish", "lossFinish",
  "dim", "paintBraid", "rays", "poly",
];
const stubs: Record<string, string> = {
  "@/lib/roundEnd/moment": "export const roundEndNow = () => null; export const roundEndProgress = () => 0;",
  "@/lib/roundEnd/types": "export const WIN_SCORE = 150;",
  "./finishPlaque.renderer": "export const finishPlaqueAge = () => 0;",
  "@/lib/fx/lowEnd": "export const arcadeCanvasRatio = () => globalThis.LOOK_RATIO ?? 2; export const arcadeReducedEffects = () => Boolean(globalThis.LOOK_LOW);",
  "./art.renderer": "export const reducedMotion = () => Boolean(globalThis.LOOK_STILL);",
};
const plugin: BunPlugin = {
  name: "prototype-look",
  setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      if (stubs[a.path] !== undefined) return { path: a.path, namespace: "stub" };
      if (a.path.startsWith("@/")) return { path: resolve(root, "src", `${a.path.slice(2)}.ts`) };
      return undefined;
    });
    b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: stubs[a.path]!, loader: "js" }));
    b.onLoad({ filter: /chargebankLook2\.renderer\.ts$/ }, async (a) => ({ contents: `${await Bun.file(a.path).text()}\nexport { ${open.join(", ")} };\n`, loader: "ts" }));
  },
};
const out = await Bun.build({ entrypoints: [resolve(import.meta.dir, "look.entry.ts")], plugins: [plugin], format: "iife", target: "browser", minify: false });
if (!out.success) throw new Error(out.logs.join("\n"));
const code = await out.outputs[0]!.text();
const banner = "/* Built by build-look.ts from the game's own signed drawing (src/lib/arcade/chargebankLook2.renderer.ts). Do not edit. */\n";
await Bun.write(resolve(import.meta.dir, "look.js"), banner + code);
console.log(`look.js ${(code.length / 1024).toFixed(0)} KB`);

/**
 * Bundles page.ts for the browser: `bun bundle.ts out.js`. The stadium, goal, ball and signed poses are the app's own files, read
 * as they are; this only opens their private parts to the prototype and makes the pitch wide enough for a passing game. Nothing in
 * `src/` is changed.
 */
import { readFileSync } from "node:fs";
const swap = (s: string, a: string, b: string): string => {
  if (!s.includes(a)) throw new Error(`the app's file has moved on: no "${a}"`);
  return s.replace(a, b);
};
const r = await Bun.build({
  entrypoints: [`${import.meta.dir}/${process.argv[3] ?? "page.ts"}`],
  target: "browser",
  define: { "import.meta.env.DEV": "true", "process.env.NODE_ENV": '"production"' },
  plugins: [{
    name: "signed-art",
    setup(b) {
      b.onLoad({ filter: /freekick10View\.ts$/ }, (a) => {
        let s = readFileSync(a.path, "utf8");
        s = swap(s, "DEEP = 66", "DEEP = 84");
        s = swap(s, "W = 512, H = 768, X = 44", "W = 1024, H = 1536, X = 64");
        s = swap(s, "line(-21, 0, 21, 0);", "line(-26, 0, 26, 0); line(-26, 0, -26, 52); line(26, 0, 26, 52); line(-26, 52, 26, 52);");
        s = swap(s, "um = 60", "um = 96");
        s = swap(s, "const N = 72", "const N = 116");
        s = swap(s, "const L = 17, R = 11", "const L = 20, R = 11");
        s = swap(s, "for (let u = -30; u < 30; u += 0.56)", "for (let u = -74; u < 74; u += 0.56)");
        s = swap(s, "for (let u = -30; u < 34; u += 8.5)", "for (let u = -72; u < 74; u += 8.5)");
        s = swap(s, "stair, rows * 8)", "stair, rows * 20)");
        s = s.replaceAll("((u + 200.25) % 8.5)", "((u + 200.25) % 8.5)");
        return { contents: `${s}\nexport { Goal, Stadium, pitch, ballMaterial, GW, GH, HW, FOG };`, loader: "ts" };
      });
      b.onLoad({ filter: /freekick10Pose\.ts$/ }, (a) => ({ contents: `${readFileSync(a.path, "utf8")}\nexport { READY, BACK, HIT, FOLLOW, WATCH, KEEP_READY, KEEP_LAND, ease };`, loader: "ts" }));
    },
  }],
});
if (!r.success) { console.error(r.logs.join("\n")); process.exit(1); }
await Bun.write(process.argv[2]!, await r.outputs[0]!.text());

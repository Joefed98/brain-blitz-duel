/**
 * bun build.ts : writes the page to ../play/ (index.html, game.js, one font). The stadium, goal, ball, men and poses are the app's own files,
 * read as they are and opened up as prototype/bundle.ts does; the model and the faces go inside game.js, so the page asks nobody for anything.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const here = import.meta.dir, root = `${here}/../../../../../..`, out = `${here}/../play`; mkdirSync(`${out}/fonts`, { recursive: true });
const swap = (s: string, a: string, b: string): string => { if (!s.includes(a)) throw new Error(`the app's file has moved on: no "${a}"`); return s.replace(a, b); };
const b64 = (p: string): string => readFileSync(`${root}/public${p}`).toString("base64");
// The pitch made wide enough to pass on: the same swaps as the clips.
const wide = readFileSync(`${here}/../prototype/bundle.ts`, "utf8").split("\n").filter((l) => /^\s+s = (swap|s\.replaceAll)/.test(l)).join("\n");
const widen = new Function("s", "swap", `${wide}\nreturn s;`) as (s: string, f: typeof swap) => string;
const r = await Bun.build({
  entrypoints: [`${here}/game.ts`], target: "browser", minify: true, define: { "import.meta.env.DEV": "true", "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "signed-art", setup(b) {
    b.onLoad({ filter: /freekick10View\.ts$/ }, (a) => ({ contents: `${swap(widen(readFileSync(a.path, "utf8"), swap), "new PlaneGeometry(200, 120)", "new PlaneGeometry(72, 96)")}\nexport { Goal, Stadium, pitch, ballMaterial, GW, GH, HW, FOG };`, loader: "ts" }));
    b.onLoad({ filter: /freekick10Pose\.ts$/ }, (a) => ({ contents: `${readFileSync(a.path, "utf8")}\nexport { READY, BACK, HIT, FOLLOW, WATCH, KEEP_READY, KEEP_LAND, ease };`, loader: "ts" }));
    b.onLoad({ filter: /three\/loader\.ts$/ }, (a) => ({ contents: `${swap(readFileSync(a.path, "utf8"), "loader.loadAsync(url)", "loader.parseAsync(Uint8Array.from(atob(GLB), (c) => c.charCodeAt(0)).buffer, '')")}\nconst GLB = "${b64("/3d/freekick/freekick.glb")}";`, loader: "ts" }));
    b.onLoad({ filter: /freekick3d\.data\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8").replace(/"(\/3d\/freekick\/face\d\.webp)\?v=\w+"/g, (_, p: string) => `"data:image/webp;base64,${b64(p)}"`), loader: "ts" }));
  } }],
});
if (!r.success) { console.error(r.logs.join("\n")); process.exit(1); }
writeFileSync(`${out}/game.js`, (await r.outputs[0]!.text()).replaceAll("</script", "<\\/script"));
const motif = readFileSync(`${root}/docs/design/game-motifs/svg/freekick.svg`, "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "").replaceAll("currentColor", "#5fc463");
writeFileSync(`${out}/index.html`, readFileSync(`${here}/index.src.html`, "utf8").replace("scale(.271)", 'scale(1.083)" fill="#5fc463').replace("MOTIF", motif));
copyFileSync(`${root}/public/fonts/archivo-var-latin.woff2`, `${out}/fonts/archivo-var-latin.woff2`);
console.log("written", (readFileSync(`${out}/game.js`).length / 1e6).toFixed(2), "MB");

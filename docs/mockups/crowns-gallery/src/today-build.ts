// Bundles today-entry.tsx (the real first-half stage) into ../assets/today.js and writes ../today.html with the tokens
// it reads, copied from src/design/tokens.css, and today's Logic puzzle background (game-frame.css's category gradient).
//
//   bun docs/mockups/crowns-gallery/src/today-build.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(import.meta.dir, "..");
const r = await Bun.build({ entrypoints: [join(import.meta.dir, "today-entry.tsx")], minify: true, target: "browser", define: { "process.env.NODE_ENV": '"production"' } });
if (!r.success) throw new Error(r.logs.join("\n"));
writeFileSync(join(OUT, "assets", "today.js"), await r.outputs[0]!.text());
const tokens = readFileSync(join(import.meta.dir, "../../../../src/design/tokens.css"), "utf8");
const want = /^\s*--jz-(player-\d+|bg|text|text-2|text-3|red|gold|white):/;
const vars = [...new Set(tokens.split("\n").filter((l) => want.test(l)).map((l) => l.trim()))];
// keep the first (dark theme) value of each token
const seen = new Set<string>();
const first = vars.filter((l) => { const k = l.split(":")[0]!; if (seen.has(k)) return false; seen.add(k); return true; });
writeFileSync(join(OUT, "today.html"), `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Crowns today (first half, unregistered stage)</title>
<link rel="icon" href="data:,">
<style>
@font-face { font-family: "Archivo"; src: url("assets/archivo-var-latin.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
:root { ${first.join(" ")} }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; }
body {
  --category-accent: #2ed3b7; --jz-navy: #142454;
  background:
    radial-gradient(120% 50% at 50% 0%, color-mix(in srgb, var(--category-accent) 16%, transparent), transparent 70%),
    linear-gradient(180deg, color-mix(in srgb, var(--category-accent) 34%, var(--jz-navy)) 0%, color-mix(in srgb, var(--category-accent) 20%, var(--jz-navy)) 45%, color-mix(in srgb, var(--category-accent) 10%, var(--jz-bg)) 100%);
  color: var(--jz-text); font-family: "Archivo", system-ui, sans-serif; padding: 12px;
}
</style>
</head>
<body>
<div id="app"></div>
<script src="assets/today.js"></script>
</body>
</html>
`);
console.log(`today.html, assets/today.js ${(r.outputs[0]!.size / 1024).toFixed(0)} KB, ${first.length} tokens`);

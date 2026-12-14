// Builds the gallery's pages: each src/pages/<name>.js is bundled with three.js and the kit (esbuild, minified, IIFE)
// and written with the shared CSS inline as ../<name>.html. Nothing in a page loads from the network; images and the
// font come from ./assets/.
//
//   THREE_NODE_PATH=<folder holding three/> node docs/mockups/slipstream-gallery/src/build.mjs [names…]
//   (three@0.170.0: `npm pack three@0.170.0` and unpack it as <folder>/three; esbuild comes from the repo's node_modules)
import { build } from "esbuild";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const css = readFileSync(join(SRC, "style.css"), "utf8");
const want = process.argv.slice(2);
const pages = readdirSync(join(SRC, "pages"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.slice(0, -3))
  .filter((n) => !want.length || want.includes(n));

for (const name of pages) {
  const src = readFileSync(join(SRC, "pages", name + ".js"), "utf8");
  const title = (src.match(/^\/\/ title: (.*)$/m) || [, name])[1];
  const bodyClass = (src.match(/^\/\/ body: (.*)$/m) || [, ""])[1];
  const r = await build({
    entryPoints: [join(SRC, "pages", name + ".js")],
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2020",
    write: false,
    nodePaths: [process.env.THREE_NODE_PATH || join(SRC, "node_modules")],
    legalComments: "none",
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<link rel="icon" href="data:,">
<style>${css}</style>
</head>
<body class="${bodyClass}">
<canvas id="scene"></canvas>
<script>${js}</script>
</body>
</html>
`;
  writeFileSync(join(OUT, name + ".html"), html);
  console.log(`${name}.html  ${(html.length / 1024).toFixed(0)} KB`);
}

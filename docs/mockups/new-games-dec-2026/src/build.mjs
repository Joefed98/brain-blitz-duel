// Builds the gallery's phone pages: each src/pages/<id>.js is joined to the shared kit (kit.css, kit.js) and written as
// ../<id>.html with everything inline. Nothing loads from the network; the fonts come from ../assets/.
//
//   node docs/mockups/new-games-dec-2026/src/build.mjs [ids…]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const css = readFileSync(join(SRC, "kit.css"), "utf8");
const kit = readFileSync(join(SRC, "kit.js"), "utf8");
const want = process.argv.slice(2);
const pages = readdirSync(join(SRC, "pages"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.slice(0, -3))
  .filter((n) => !want.length || want.includes(n));

for (const name of pages) {
  const src = readFileSync(join(SRC, "pages", name + ".js"), "utf8");
  const title = (src.match(/^\/\/ title: (.*)$/m) || [, name])[1];
  const js = `(() => {\n${kit}\n${src}\n})();`.replace(/<\/script/gi, "<\\/script");
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<link rel="icon" href="data:,">
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
  writeFileSync(join(OUT, name + ".html"), html);
  console.log(`${name}.html  ${(html.length / 1024).toFixed(0)} KB`);
}

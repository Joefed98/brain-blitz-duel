// Builds the Crowns gallery's pages (the Logic galleries' kit, PR 721): each pages/<name>.js is joined to the shared
// kit (kit.css, kit.js) and the four real boards (boards.json, from make-boards.ts) and written as ../<name>.html with
// everything inline. Nothing in a page loads from the network; the font and today's pictures come from ../assets/.
//
//   bun docs/mockups/crowns-gallery/src/make-boards.ts && node docs/mockups/crowns-gallery/src/build.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const css = readFileSync(join(SRC, "kit.css"), "utf8");
const kit = readFileSync(join(SRC, "kit.js"), "utf8");
const boards = readFileSync(join(SRC, "boards.json"), "utf8").trim();
const want = process.argv.slice(2);
const pages = readdirSync(join(SRC, "pages"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.slice(0, -3))
  .filter((n) => !want.length || want.includes(n));

for (const name of pages) {
  const src = readFileSync(join(SRC, "pages", name + ".js"), "utf8");
  const title = (src.match(/^\/\/ title: (.*)$/m) || [, name])[1];
  const bodyClass = (src.match(/^\/\/ body: (.*)$/m) || [, ""])[1];
  const js = `(() => {\nconst BOARDS = ${boards};\n${kit}\n${src}\n})();`.replace(/<\/script/gi, "<\\/script");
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
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
  writeFileSync(join(OUT, name + ".html"), html);
  console.log(`${name}.html  ${(html.length / 1024).toFixed(0)} KB`);
}

// Builds the gallery's phone pages: each src/pages/<name>.js is joined to the shared kit (kit.css, kit.js) and written
// as ../<name>.html with everything inline. Nothing in a page loads from the network; the font and today's audit
// pictures come from ./assets/.
//
//   node docs/mockups/number-galleries/src/build.mjs [names…]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const css = readFileSync(join(SRC, "kit.css"), "utf8");
const kit = readFileSync(join(SRC, "kit.js"), "utf8");
const kit2 = readFileSync(join(SRC, "round2", "kit2.css"), "utf8");
const want = process.argv.slice(2);
// round 1's pages are written to ../, round 2's (src/round2/pages, on the round-2 kit) to ../round-2/
const ROUNDS = [
  { dir: join(SRC, "pages"), out: OUT, css },
  { dir: join(SRC, "round2", "pages"), out: join(OUT, "round-2"), css: css.replace(/url\("assets\//g, 'url("../assets/') + "\n" + kit2 },
  { dir: join(SRC, "round3", "pages"), out: join(OUT, "round-3"), css: css.replace(/url\("assets\//g, 'url("../assets/') + "\n" + kit2 },
  { dir: join(SRC, "round4", "pages"), out: join(OUT, "round-4"), css: css.replace(/url\("assets\//g, 'url("../assets/') + "\n" + kit2 },
  { dir: join(SRC, "round5", "pages"), out: join(OUT, "round-5"), css: css.replace(/url\("assets\//g, 'url("../assets/') + "\n" + kit2 },
];
const jobs = ROUNDS.flatMap((R) =>
  readdirSync(R.dir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => ({ R, name: f.slice(0, -3) }))
    .filter(({ R, name }) => !want.length || want.includes(`${R.out === OUT ? "" : "r" + R.out.slice(-1) + ":"}${name}`)),
);

for (const { R, name } of jobs) {
  const css = R.css;
  const src = readFileSync(join(R.dir, name + ".js"), "utf8");
  const title = (src.match(/^\/\/ title: (.*)$/m) || [, name])[1];
  const bodyClass = (src.match(/^\/\/ body: (.*)$/m) || [, ""])[1];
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
<body class="${bodyClass}">
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
  writeFileSync(join(R.out, name + ".html"), html);
  console.log(`${R.out === OUT ? "" : "round-" + R.out.slice(-1) + "/"}${name}.html  ${(html.length / 1024).toFixed(0)} KB`);
}

/**
 * Puts the Return to Sender prototype page together: page.html with the rules, the drawing, the game's own pictures, sounds and
 * font inside it, as one file.   bun build.ts [out.html]   (default: index.html beside this file, which git ignores)
 * It only reads from public/. Nothing in the app reads from here.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dir;
const root = join(here, "../../../..");
const b64 = (p: string) => readFileSync(join(root, p)).toString("base64");
const pic = (n: string) => `data:image/webp;base64,${b64(`public/action/sender/${n}.webp`)}`;
const sounds = ["arc_retro_blip", "arc_retro_note", "arc_pickup", "arc_thruster", "arc_lose_life", "arc_retro_explode", "arc_retro_hit", "arc_wood_knock", "arc_retro_coin", "arc_retro_pickup", "gem.starBurst", "moment.reveal.shimmer"];
const art = {
  pictures: Object.fromEntries(["sky", "dusk", "kit", "fire"].map((n) => [n, pic(n)])),
  box: pic("box"),
  sounds: Object.fromEntries(sounds.map((n) => [n, b64(`public/sounds/${n}.mp3`)])),
};
const font = `@font-face { font-family: Archivo; font-weight: 100 900; font-stretch: 62% 125%; font-display: swap; src: url(data:font/woff2;base64,${b64("public/fonts/archivo-var-latin.woff2")}) format("woff2"); }`;
const motif = readFileSync(join(root, "docs/design/game-motifs/svg/sender.svg"), "utf8").trim().replace("<svg", '<svg class="motif" aria-hidden="true"');
const script = (f: string) => `<script>\n${readFileSync(join(here, f), "utf8")}</script>`;
const html = readFileSync(join(here, "page.html"), "utf8")
  .replace("/*FONT*/", () => font)
  .replace("<!--MOTIF-->", () => motif)
  .replace("<!--ART-->", () => `<script>globalThis.ART = ${JSON.stringify(art)};</script>`)
  .replace("<!--SCRIPTS-->", () => ["sim.js", "draw.js", "page.js"].map(script).join("\n"));
const out = process.argv[2] ?? join(here, "index.html");
writeFileSync(out, html);
console.log(out, `${Math.round(html.length / 1024)} KB`);

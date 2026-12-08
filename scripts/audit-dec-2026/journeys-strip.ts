/** Journeys audit (Dec 2026), report only: joins screenshots into one labelled strip (WebP). Not a check.
 *   bun scripts/audit-dec-2026/journeys-strip.ts <out-name> "<label>=<shot>" … */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
const DIR = "screenshots/audit-dec-2026/journeys-and-bugs";
const [out, ...parts] = process.argv.slice(2);
const H = 640, PAD = 16, LABEL = 46;
const imgs = await Promise.all(parts.map(async (p) => {
  const at = p.lastIndexOf("="); const label = p.slice(0, at), file = p.slice(at + 1);
  const img = await loadImage(`${DIR}/${file}.webp`);
  return { label, img, w: Math.round((img.width * H) / img.height) };
}));
const W = imgs.reduce((s, i) => s + i.w + PAD, PAD);
const c = createCanvas(W, H + LABEL + PAD * 2);
const g = c.getContext("2d");
g.fillStyle = "#101018"; g.fillRect(0, 0, c.width, c.height);
let x = PAD;
for (const [n, i] of imgs.entries()) {
  g.drawImage(i.img, x, PAD + LABEL, i.w, H);
  g.fillStyle = "#F2C75C"; g.font = "bold 18px sans-serif";
  g.fillText(`${n + 1}. ${i.label}`.slice(0, Math.floor(i.w / 9)), x, PAD + 26);
  x += i.w + PAD;
}
writeFileSync(`${DIR}/${out}.webp`, await c.encode("webp", 70));
console.log(`${DIR}/${out}.webp ${c.width}x${c.height}`);

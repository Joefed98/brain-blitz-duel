/** Joins a folder's frames into one sheet: bun scripts/swerve-race/sheet.ts <dir> <out.jpg> [columns=6] [width=260] [every=1] */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [dir, out, cols = "6", wide = "260", every = "1"] = process.argv.slice(2) as [
  string,
  string,
  string?,
  string?,
  string?,
];
const files = readdirSync(dir)
    .filter((f) => f.endsWith(".jpg"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .filter((_, i) => i % Number(every) === 0),
  pics = await Promise.all(files.map((f) => loadImage(join(dir, f))));
const n = Number(cols),
  w = Number(wide),
  h = Math.round((w * pics[0]!.height) / pics[0]!.width),
  c = createCanvas(n * (w + 6), Math.ceil(pics.length / n) * (h + 6)),
  g = c.getContext("2d");
g.fillStyle = "#0a0f1e";
g.fillRect(0, 0, c.width, c.height);
pics.forEach((p, i) => g.drawImage(p, (i % n) * (w + 6), Math.floor(i / n) * (h + 6), w, h));
writeFileSync(out, await c.encode("jpeg", 86));

/** A quick contact sheet of frames: look.ts <out> <files…> */
import { createCanvas, loadImage } from "@napi-rs/canvas"; import { writeFileSync } from "node:fs";
const [out, ...f] = process.argv.slice(2) as [string, ...string[]], ims = await Promise.all(f.map((x) => loadImage(x))), w = 300, h = Math.round((w * ims[0]!.height) / ims[0]!.width), n = Math.min(6, f.length), c = createCanvas(n * w, Math.ceil(f.length / n) * h), x = c.getContext("2d");
ims.forEach((m, i) => x.drawImage(m, (i % n) * w, Math.floor(i / n) * h, w, h)); writeFileSync(out, await c.encode("jpeg", 85));

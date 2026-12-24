/** Small-size readings for the options: WCAG contrast of the bolt (whole, and its foot) on the ground round it, and tip-to-foot fall. */
import { readFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { OPTIONS } from "./build";
const load = async (p: string) => {
  const img = await loadImage(readFileSync(p));
  const ctx = createCanvas(img.width, img.height).getContext("2d");
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height).data;
};
const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
for (const n of [29, 16]) {
  const ref = await load(`${import.meta.dir}/icons/today/${n}.png`);
  for (const o of OPTIONS) {
    const d = await load(`${import.meta.dir}/icons/${o.id}/${n}.png`);
    const lum = (i: number) =>
      0.2126 * f(d[i * 4]!) + 0.7152 * f(d[i * 4 + 1]!) + 0.0722 * f(d[i * 4 + 2]!);
    // The same pixels in every option: today's bolt, and the ground clear of its halo.
    const bolt: number[] = [],
      ground: number[] = [];
    for (let i = 0; i < n * n; i++) {
      if (ref[i * 4 + 2]! > 70) bolt.push(i);
      else if (ref[i * 4]! < 14) ground.push(i);
    }
    const y = (i: number) => Math.floor(i / n) / n;
    const c = (a: number[], b: number[]) => (mean(a.map(lum)) + 0.05) / (mean(b.map(lum)) + 0.05);
    const foot = bolt.filter((i) => y(i) > 0.66),
      top = bolt.filter((i) => y(i) < 0.4);
    console.log(
      n,
      o.id.padEnd(6),
      "bolt",
      c(bolt, ground).toFixed(1),
      "foot",
      c(
        foot,
        ground.filter((i) => y(i) > 0.66),
      ).toFixed(1),
      "tip:foot",
      c(top, foot).toFixed(2),
    );
  }
}

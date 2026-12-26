import { createCanvas, Path2D } from "@napi-rs/canvas";
import { resolve } from "node:path";

Object.assign(globalThis, { Path2D });
const out = resolve(process.argv[2]!);
const base = resolve("src/lib/arcade");
for (const state of ["Before", "After"]) {
  const m = await import(state === "Before" ? out + "/old2d.ts" : base + "/captain2d.renderer.ts");
  const c = createCanvas(700, 360), ctx = c.getContext("2d");
  for (const [i, pose] of ["front", "run", "climb", "victor"].entries()) {
    const d = (await import(base + "/captain2d/" + pose + ".data.ts"))[pose];
    m.drawCaptain2D(ctx, d, 90 + i * 174, 236, { height: 180 });
    m.drawCaptain2D(ctx, d, 90 + i * 174, 332, { height: 60 });
  }
  await Bun.write(out + "/" + state + ".png", c.toBuffer("image/png"));
}

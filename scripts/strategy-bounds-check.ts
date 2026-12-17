// Rasterise the shipped painters in Chromium. Test transparent pixels outside the
// sim envelope as well as coverage up to each edge. No crop to the target box.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const base = "src/lib/arcade/";
const result = await Bun.build({
  entrypoints: [
    "inkBridge.renderer",
    "bubble.renderer",
    "matchup.renderer",
    "strategyArt",
    "inkSky.renderer",
  ].map((id) => base + id + ".ts"),
  target: "browser",
  splitting: true,
});
if (!result.success) throw result.logs;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
try {
  const page = await browser.newPage();
  await page.route("**/*", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const js = result.outputs.find((o) => o.path.endsWith(path));
    if (js)
      return route.fulfill({
        body: Buffer.from(await js.arrayBuffer()),
        contentType: "text/javascript",
      });
    if (/^\/strategy\/[a-z0-9-]+\.webp$/.test(path))
      return route.fulfill({ path: "public" + path });
    return route.fulfill({ body: "<!doctype html>", contentType: "text/html" });
  });
  await page.goto("http://localhost/");
  const data = await page.evaluate(async () => {
    const load = (name: string) => import("/" + name + ".js");
    const [ink, reef, gem, art, sky] = await Promise.all(
      [
        "inkBridge.renderer",
        "bubble.renderer",
        "matchup.renderer",
        "strategyArt",
        "inkSky.renderer",
      ].map(load),
    );
    art.preloadStrategyArt(["matchup", "bubble", "inkbridge"]);
    for (
      let n = 0;
      n < 200 &&
      !["matchup-chest", "bubble-red", "bubble-orange", "inkbridge-coin"].every((key) =>
        art.strategyImage(key),
      );
      n++
    )
      await new Promise((r) => setTimeout(r, 20));
    if (
      !art.strategyImage("inkbridge-coin") ||
      !art.strategyImage("matchup-chest") ||
      !art.strategyImage("bubble-orange")
    )
      throw Error("art unavailable");
    const report = [] as { piece: string; box: number[]; pixels: number[]; max: number }[];
    const sheet = document.createElement("canvas");
    sheet.width = 1200;
    sheet.height = 1020;
    const g = sheet.getContext("2d")!;
    g.fillStyle = "#101829";
    g.fillRect(0, 0, 1200, 1020);
    g.fillStyle = "#fff";
    g.font = "bold 24px sans-serif";
    g.fillText("Collision envelopes    /    Chromium    /    4×", 30, 38);
    const scale = 4;
    function measure(
      piece: string,
      w: number,
      h: number,
      draw: (ctx: CanvasRenderingContext2D) => void,
      cell = false,
      signedDistance?: (x: number, y: number) => number,
    ) {
      const surface = document.createElement("canvas");
      surface.width = (w + 16) * scale;
      surface.height = (h + 16) * scale;
      const c = surface.getContext("2d")!;
      c.scale(scale, scale);
      c.translate(8, 8);
      draw(c);
      const { width, height } = surface,
        p = c.getImageData(0, 0, width, height).data;
      let shapeError = 0;
      let l = width,
        t = height,
        r = 0,
        b = 0;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const solid = p[(y * width + x) * 4 + 3]! >= 128;
          if (signedDistance) {
            const distance = signedDistance((x + 0.5) / scale - 8, (y + 0.5) / scale - 8);
            shapeError = Math.max(shapeError, solid ? distance : -distance);
          }
          if (!solid) continue;
          l = Math.min(x, l);
          t = Math.min(y, t);
          r = Math.max(x + 1, r);
          b = Math.max(y + 1, b);
        }
      const pixels = [l, t, r, b].map((a) => a / scale - 8),
        box = [0, 0, w, h];
      const max = Math.max(
        ...pixels.map((a, i) => (cell ? (i < 2 ? -a : a - box[i]!) : Math.abs(a - box[i]!))),
        shapeError,
      );
      const i = report.length,
        x = (i % 4) * 300 + 150 - width / 2,
        y = Math.floor(i / 4) * 240 + 160 - height / 2;
      g.drawImage(surface, x, y);
      g.strokeStyle = "#67fcd0";
      g.lineWidth = 1.5;
      g.strokeRect(x + 32, y + 32, w * 4, h * 4);
      g.font = "bold 17px sans-serif";
      g.fillText(piece + "   " + w + " × " + h, (i % 4) * 300 + 30, Math.floor(i / 4) * 240 + 281);
      report.push({ piece, box, pixels, max });
    }
    for (let i = 0; i < 4; i++)
      measure("Bird " + (i + 1), 52, 32, (c) =>
        ink.drawBirds(c, { x0: 0, x1: 52, y: 0 }, 32, i * 10),
      );
    const circle = (r: number) => (x: number, y: number) => Math.hypot(x - r, y - r) - r;
    for (const value of [1, 2, 3, 4, 5, 10])
      measure("Bubble " + value, 34, 34, (c) => reef.paintBubble(value)(c, 34), false, circle(17));
    measure("Coin", 36, 36, (c) => ink.drawCoin(c, 18, 18, 18), false, circle(18));
    measure("Chest cell", 50, 50, (c) => gem.drawMatchupGem(c, 20, 25, 25, 17.5), true);
    for (const [i, points] of [
      [
        [6, 6],
        [58, 6],
      ],
      [
        [6, 6],
        [58, 38],
      ],
      [
        [6, 6],
        [27, 38],
        [58, 6],
      ],
    ].entries()) {
      const segs = points
        .slice(1)
        .map(([x1, y1], j) => ({ x0: points[j]![0], y0: points[j]![1], x1, y1 }));
      measure(
        "Ribbon " + (i + 1),
        64,
        i ? 44 : 12,
        (c) => ink.paintBridge(c, { rev: 18, strokeStarts: [0], segs }),
        false,
        (x, y) =>
          Math.min(
            ...segs.map(({ x0, y0, x1, y1 }) => {
              const dx = x1! - x0!,
                dy = y1! - y0!;
              const u = Math.max(
                0,
                Math.min(1, ((x - x0!) * dx + (y - y0!) * dy) / (dx * dx + dy * dy)),
              );
              return Math.hypot(x - x0! - u * dx, y - y0! - u * dy) - 6;
            }),
          ),
      );
    }
    measure("Gem cell", 50, 50, (c) => gem.drawMatchupGem(c, 1, 25, 25, 17.5), true);
    // Intersect the painted rim at the exact height used for rim collision.
    for (const mouth of [58, 64, 110]) {
      const surface = document.createElement("canvas");
      surface.width = 160 * scale;
      surface.height = 160 * scale;
      const ctx = surface.getContext("2d")!;
      ctx.scale(scale, scale);
      sky.skyPot(ctx, 80, 40, mouth);
      const row = ctx.getImageData(0, 40 * scale, surface.width, 1).data;
      const solid = Array.from({ length: surface.width }, (_, i) => i).filter(
        (i) => row[i * 4 + 3]! >= 128,
      );
      const box = [80 - mouth / 2 - 4, 80 + mouth / 2 + 4],
        pixels = [solid[0]! / scale, (solid.at(-1)! + 1) / scale];
      report.push({
        piece: "Rim " + mouth,
        box,
        pixels,
        max: Math.max(...pixels.map((p, i) => Math.abs(p - box[i]!))),
      });
    }
    return { report, image: sheet.toDataURL() };
  });
  console.table(data.report);
  mkdirSync(".shots/strategy", { recursive: true });
  writeFileSync(".shots/strategy/bounds.png", Buffer.from(data.image.split(",")[1]!, "base64"));
  if (data.report.some((r) => !Number.isFinite(r.max) || r.max > 2))
    throw Error("2 px bounds exceeded");
} finally {
  await browser.close();
}

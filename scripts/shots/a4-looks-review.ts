/**
 * Stage 12 A4's review sheet for Joe's second look at the Apex paints and the Neon Table (6 Dec 2026): each look
 * before (today's art) and after (the studio render), as a close-up and at its in-game size: the game's own renderer
 * drawing the live frame at a phone's 2× pixels, one CSS pixel of the 390-wide play screen to two of the sheet. A
 * review tool, not a check. Each pass runs in its own process so no renderer cache carries over.
 *
 *   bun scripts/shots/a4-looks-review.ts [--out=screenshots/stage12-a4-dec-2026/looks-review-before-after.png]
 */
import { createCanvas, loadImage, Path2D as NapiPath2D, type SKRSContext2D } from "@napi-rs/canvas";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { setSkinReducedMotion } from "../../src/lib/arcade/skins/motion.renderer";
import { setRedrawPreview } from "../../src/lib/arcade/skins/redrawPreview";
import { setSceneImageForShots } from "../../src/lib/arcade/skins/sceneImages";
import { setSportsSpriteForShots } from "../../src/lib/arcade/sportsSprites";

// The renderers draw with Path2D, which Bun has not got: the canvas package's, as scripts/skins/frames.ts does.
(globalThis as unknown as { Path2D: unknown }).Path2D = NapiPath2D;
// The paint tint and the table's layer cache use OffscreenCanvas where there is one (as frames.ts stands it in).
(globalThis as unknown as { OffscreenCanvas: unknown }).OffscreenCanvas = class {
  constructor(w: number, h: number) {
    return createCanvas(Math.max(1, w), Math.max(1, h));
  }
};

const ROOT = join(import.meta.dir, "../..");
const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? join(ROOT, "screenshots/stage12-a4-dec-2026/looks-review-before-after.png");
const TMP = join(ROOT, ".shots/a4-looks-review");
const C = (ctx: SKRSContext2D) => ctx as unknown as CanvasRenderingContext2D;
const PAINTS = [
  ["game-skin.apex.racing-stripes", "stripes", "Racing Stripes"],
  ["game-skin.apex.molten-gold", "gold", "Molten Gold"],
  ["game-skin.apex.neon-paint", "neon", "Neon Paint"],
] as const;

async function pass(tag: "before" | "after"): Promise<void> {
  setSkinReducedMotion(true);
  const racing = join(ROOT, "public/sports/racing");
  for (const f of readdirSync(racing).filter((n) => n.endsWith(".webp"))) setSportsSpriteForShots("racing", f.slice(0, -5), await loadImage(join(racing, f)));
  if (tag === "after") {
    setRedrawPreview("all");
    const dir = join(ROOT, "public/cosmetics/redrawn");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".webp"))) setSceneImageForShots(f.slice(0, -5), await loadImage(join(dir, f)));
  }
  mkdirSync(TMP, { recursive: true });
  const RR = await import("../../src/lib/arcade/racing.renderer");
  const RC = await import("../../src/lib/arcade/racingCar.renderer");
  const G = await import("../../src/lib/arcade/racing");
  for (const [id, paint] of PAINTS) {
    // The close-up: the car from behind, straight and turning, large.
    const cu = createCanvas(440, 420);
    const c = cu.getContext("2d");
    c.fillStyle = "#2A2A30";
    c.fillRect(0, 0, 440, 420);
    RC.drawRacingCarSprite(C(c), { cx: 220, contactY: 200, width: 380, yawDeg: 0, braking: false, paint: paint as never });
    RC.drawRacingCarSprite(C(c), { cx: 220, contactY: 405, width: 380, yawDeg: 3.3, braking: true, paint: paint as never });
    writeFileSync(join(TMP, `${id}--close-${tag}.png`), cu.toBuffer("image/png"));
    // In game: racingRev 4, seed 6 at tick 900 (the skins fixture's frame), drawn at 2×, the car's half of the screen.
    const game = G.racingGameFor(G.RACING_REV_4);
    let s = game.init(6) as Parameters<typeof RR.drawRacingPlay>[1];
    for (let t = 0; t < 900; t++) s = game.step(s, (t >= 340 ? { t: s.tick + 1, k: 7, a: Math.round(40 * Math.sin(t / 90)), b: 0, c: 0, d: 0 } : null) as never) as typeof s;
    const W = G.RACING_WORLD_W;
    const H = G.RACING_WORLD_H;
    const full = createCanvas(W * 2, H * 2);
    const f = full.getContext("2d");
    f.scale(2, 2);
    RR.drawRacingPlay(C(f), s, { width: W, height: H }, { skin: id, world: null });
    writeFileSync(join(TMP, `${id}--game-${tag}.png`), full.toBuffer("image/png"));
  }
  // The Neon Table: poolRev 4, seed 3 at tick 0, the whole table at 2×.
  const PR = await import("../../src/lib/arcade/pool.renderer");
  const P = await import("../../src/lib/arcade/pool");
  const s = P.poolGameFor(P.POOL_REV_V4).init(3) as Parameters<typeof PR.drawPool>[1];
  const tbl = createCanvas(P.POOL_W * 2, P.POOL_H * 2);
  const t = tbl.getContext("2d");
  t.scale(2, 2);
  PR.drawPool(C(t), s, { dx: 0.6, dy: -0.8, power: 0.4, spinX: 20, spinY: -30 } as never, false, { skin: null, world: "world-theme.cue-ball.neon-table" });
  writeFileSync(join(TMP, `world-theme.cue-ball.neon-table--game-${tag}.png`), tbl.toBuffer("image/png"));
}

const tagArg = process.argv.find((a) => a.startsWith("--pass="))?.slice(7) as "before" | "after" | undefined;
if (tagArg) await pass(tagArg);
else {
  for (const tag of ["before", "after"]) {
    const r = spawnSync("bun", [import.meta.path, `--pass=${tag}`], { stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  mkdirSync(join(OUT, ".."), { recursive: true });
  execFileSync("python3", ["-I", join(import.meta.dir, "a4-looks-review.py"), TMP, OUT], { stdio: "inherit" });
}

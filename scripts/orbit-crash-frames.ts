/**
 * Diagnostic frames (stage 12 N2): the frame before a belt crash on today's Orbit deal, as drawn (`-plain.png`) and with where
 * the sim's belt really is outlined in red. bun scripts/orbit-crash-frames.ts <out dir>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
let clockMs = 10_000;
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => clockMs } });
const g = globalThis as Record<string, unknown>;
g.document = { createElement: () => createCanvas(1, 1), fonts: { load: async () => [], check: () => true }, documentElement: { dataset: {}, classList: { contains: () => false } }, hidden: false, addEventListener() {} };
g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), devicePixelRatio: 1, location: { pathname: "/", search: "", href: "http://localhost/" }, addEventListener() {}, removeEventListener() {} };
g.matchMedia = (g.window as { matchMedia: unknown }).matchMedia;
GlobalFonts.registerFromPath("public/fonts/archivo-var-latin.woff2", "Archivo");
const O = await import("../src/lib/arcade/orbit");
const art = await import("../src/lib/arcade/orbit.renderer");
const cam = await import("../src/lib/arcade/orbitCamera");
const { GAME_BY_TYPE } = await import("./arcade-skill-bands/games");
const { Human } = await import("./arcade-skill-bands/human");
const { bot } = await import("./arcade-skill-bands/bots/orbit");
const { dealAt } = await import("./level-tune");
const out = process.argv[2]!;
mkdirSync(out, { recursive: true });
const FP = 256;
const spec = GAME_BY_TYPE.get("orbit")!;
let made = 0;
for (const level of ["hard", "normal", "expert", "easy"] as const) {
  for (let n = 0; n < 6 && made < 4; n++) {
    const puzzle = dealAt("orbit", level, n) as never as Record<string, unknown>;
    const seed = Number(puzzle.seed);
    for (const sk of ["average", "good", "great"] as const) {
      if (made >= 4) break;
      const game = spec.gameForPuzzle!(puzzle as never);
      const res = bot({ game, seed, rev: Number(puzzle.orbitRev), human: new Human("orbit", seed, sk, null), fixes: true });
      const byTick = new Map((res.events ?? []).map((e: { t: number }) => [e.t, e]));
      cam.orbitCameraResetCache();
      const states: any[] = [];
      let s: any = game.init(seed);
      states.push(s);
      let hitAt = -1;
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        cam.orbitCamera(s);
        const p = s;
        s = game.step(s, (byTick.get(t) as never) ?? null);
        states.push(s);
        if (p.flying > 0 && p.planets.some((pl: any) => O.orbitFlightBeltK(pl, p.x, p.y, p.x + p.vx, p.y + p.vy, t) >= 0)) { hitAt = states.length - 2; break; }
      }
      if (hitAt < 0) continue;
      const W = 450, H = art.orbitDrawHFor(Number(puzzle.orbitRev));
      const c = createCanvas(W, H);
      const ctx = c.getContext("2d") as never as CanvasRenderingContext2D;
      for (let i = Math.max(0, hitAt - 60); i <= hitAt; i++) { clockMs += 1000 / 60; art.orbitRev3ArtGame.draw(ctx, states[i], { width: W, height: H }); }
      writeFileSync(`${out}/belt-crash-${level}-${n}-${sk}-plain.png`, c.toBuffer("image/png"));
      // Where the belts really are, in the drawn frame (the same transform the planets use).
      const st = states[hitAt];
      const camNow = cam.orbitCamera(st);
      const vw = cam.orbitViewW(st), drawH = H, ahead = drawH - cam.orbitViewH(st);
      const sx = Math.min(W / vw, H / drawH), ox = (W - vw * sx) / 2, oy = (H - drawH * sx) / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(255,40,40,0.95)";
      ctx.lineWidth = 2;
      for (const pl of st.planets) {
        const start = O.orbitBeltStart(pl, st.tick);
        if (start < 0) continue;
        ctx.beginPath();
        for (let k = 0; k <= 32; k++) {
          const o = O.orbitBeltOffset(pl, (start + Math.trunc((O.ORBIT_BELT_SPAN * k) / 32)) & 65535);
          const x = ox + ((pl.x + o.u) / FP - camNow.x) * sx, y = oy + ((pl.y + o.v) / FP - camNow.y + ahead) * sx;
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      writeFileSync(`${out}/belt-crash-${level}-${n}-${sk}.png`, c.toBuffer("image/png"));
      console.log(level, n, sk, "tick", st.tick, "camera x", camNow.x.toFixed(0));
      made++;
    }
  }
}

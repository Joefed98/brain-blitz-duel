/**
 * The bigger Captain (24 Dec 2026): Grappler swingRev 22 and Moon Climb ricoRev 10
 * (docs/arcade-standard/swing.md "swingRev 22", docs/arcade-standard/ricochet.md "ricoRev 10").
 *
 *   1. swingRev 21 and ricoRev 9 replay and score the logs recorded before the change exactly as then, state for state.
 *   2. Rooms deal the new stamps from their proved deals; with the eras pinned, the old ones from theirs.
 *   3. Grappler: the same touches give the same race on both stamps, tick for tick; every gap he can fly is as wide as it was.
 *      Moon Climb: only the box's width, and how far apart the shurikens stand, are new.
 *   4. A dealt seed gives exactly 200 through the server's grade (three seeds a level; `--full` every dealt one).
 *   5. He is drawn inside the box that collides, and 2 px, in every pose of a planned run at both sizes, and fills it.
 *
 *   bun scripts/action-hero-check.ts [--full] [--part=k/n]
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { createCanvas, Path2D } from "@napi-rs/canvas";

import type { CaptainDrawing } from "../src/lib/arcade/captain2d.renderer";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { MOON_REV_HERO, moonHeroGames, moonRaceBody, moonRaceInit, moonRaceStep, moonRaceTower, type MoonRaceState } from "../src/lib/arcade/moonRace";
import { MODE_CLING, MODE_FLIGHT, MOON_HERO_BODY, NINJA_BODY } from "../src/lib/arcade/ricochetNinja";
import { SR, SWING_HERO, SWING_REV_HERO, swingRaceInit, swingRaceStep, type SwingRaceState } from "../src/lib/arcade/swingRace";
import { generateRicochet, generateSwing, pinRicoPreHero, pinSwingPreHero } from "../src/lib/duel/arcade.server";
import { MOON_V10_DEAL } from "../src/lib/duel/moonDealV10.server";
import { MOON_V9_DEAL } from "../src/lib/duel/moonDealV9.server";
import { SWING_V21_DEAL } from "../src/lib/duel/swingDealV21.server";
import { SWING_V22_DEAL } from "../src/lib/duel/swingDealV22.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { heroRun, heroWorlds, readHeroLegacy } from "./action-hero-legacy-lib";
import { moonHeroProved } from "./moon-hero-deal";
import { moonRacePlan } from "./moon-race-oracle";
import { swingHeroProved } from "./swing-hero-deal";
import { swingRacePlan } from "./swing-race-oracle";
import { swingRaceProof } from "./swing-race-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
const ok = (v: boolean, what: string): void => {
  checks += 1;
  if (!v) failures.push(what);
};
const FP = 256;

/* 1. The old stamps. */
{
  const old = readHeroLegacy();
  old.runs.forEach((r, i) => {
    if (i % PARTS !== PART - 1) return;
    const now = heroRun(r.game, r.level, r.seed, r.events);
    ok(now.score === r.score && now.flagged === r.flagged && now.hash === r.hash, `legacy: ${r.game} ${r.level} seed ${r.seed}, run ${i}: ${r.score} then, ${now.score} now`);
  });
  if (PART === 1) {
    ok(old.runs.length === 192, "legacy: 192 runs recorded");
    ok(JSON.stringify(heroWorlds()) === JSON.stringify(old.worlds), "legacy: the old stamps' courses and towers are as they were");
  }
}

/* 2. What rooms deal. */
if (PART === 1) {
  for (const level of ACTION_LEVELS) {
    const of = (rev: number, deal: readonly number[], p: { seed: number }, r: number | undefined) => r === rev && deal.includes(p.seed);
    const lv = level === "normal" ? undefined : level;
    const now = withDealOptions({ pins: ["actionPreFeel"] }, () => [generateSwing(lv as never), generateRicochet(lv as never)] as const);
    ok(of(SWING_REV_HERO, SWING_V22_DEAL[level], now[0], now[0].swingRev), `deal: with actionPreFeel pinned, Grappler ${level} is dealt swingRev 22 from its deal`);
    ok(of(MOON_REV_HERO, MOON_V10_DEAL[level], now[1], now[1].ricoRev), `deal: with actionPreFeel pinned, Moon Climb ${level} is dealt ricoRev 10 from its deal`);
    const was = [pinSwingPreHero(true), pinRicoPreHero(true)];
    const then = [generateSwing(lv as never), generateRicochet(lv as never)] as const;
    pinSwingPreHero(was[0]!);
    pinRicoPreHero(was[1]!);
    ok(of(21, SWING_V21_DEAL[level], then[0], then[0].swingRev), `deal: pinned, Grappler ${level} is dealt swingRev 21`);
    ok(of(9, MOON_V9_DEAL[level], then[1], then[1].ricoRev), `deal: pinned, Moon Climb ${level} is dealt ricoRev 9`);
    ok(SWING_V22_DEAL[level].every((s) => SWING_V21_DEAL[level].includes(s)) && SWING_V22_DEAL[level].length === SWING_V21_DEAL[level].length, `deal: Grappler ${level} keeps every course swingRev 21 dealt`);
    ok(MOON_V10_DEAL[level].length >= 100, `deal: Moon Climb ${level} has ${MOON_V10_DEAL[level].length} towers`);
  }
}

/* 3. The same game. */
if (PART === 1) {
  const up = SWING_HERO.body - SR.body;
  ok(up === 8 * FP, "swing: the body is 44 px across, 16 more than swingRev 21's");
  for (const level of ACTION_LEVELS) {
    for (const seed of SWING_V22_DEAL[level].slice(0, 4)) {
      const events = swingRacePlan(swingRaceInit(seed, level)).events;
      const at = new Map(events.map((e) => [e.t, e]));
      let a = swingRaceInit(seed, level) as SwingRaceState;
      let b = swingRaceInit(seed, level, SWING_REV_HERO) as SwingRaceState;
      ok(b.race.blocks.every((q, i) => q.x0 === a.race.blocks[i]!.x0 + up && q.x1 === a.race.blocks[i]!.x1 - up && q.x1 - q.x0 >= 8 * FP), `swing: ${level} ${seed}: a rock gives way by exactly what he grew`);
      ok(b.ledges!.every((q, i) => q.x === a.ledges![i]!.x && q.top === a.ledges![i]!.top && q.half === a.ledges![i]!.half), `swing: ${level} ${seed}: the platforms are where they were`);
      let same = true;
      while (!a.ended && same) {
        const e = at.get(a.tick + 1) ?? null;
        a = swingRaceStep(a, e);
        b = swingRaceStep(b, e);
        same = a.x === b.x && a.y === b.y + up && a.vx === b.vx && a.vy === b.vy && a.rope === b.rope && a.ended === b.ended && a.race.best === b.race.best && a.race.falls === b.race.falls;
      }
      ok(same && b.ended === a.ended && a.race.finishTick === b.race.finishTick, `swing: ${level} ${seed}: the same touches are the same race, 8 px higher, to the last tick`);
    }
    // Spoilt logs too: the falls and the pterodactyl's catches come at the same ticks.
    for (const r of readHeroLegacy().runs.filter((q) => q.game === "swing" && q.level === level)) {
      const now = swingRaceProof(r.seed, level, r.events.map(([t, k, a, b, c, d]) => ({ t, k, a, b, c, d }) as ArcadeInputEvent), SWING_REV_HERO);
      ok(now.score === r.score, `swing: ${level} ${r.seed}: a spoilt log scores ${r.score} on both stamps (${now.score})`);
    }
  }
  ok(MOON_HERO_BODY.hw === 22 && MOON_HERO_BODY.hh === NINJA_BODY.hh && MOON_HERO_BODY.start === NINJA_BODY.start, "moon: the box is 44 by 52 px, as tall as ricoRev 9's and 18 wider");
  for (const level of ACTION_LEVELS) {
    let [was, now] = [0, 0];
    for (const seed of MOON_V10_DEAL[level].slice(0, 100)) {
      const [a, b] = [moonRaceTower(seed, level), moonRaceTower(seed, level, MOON_REV_HERO)];
      ok(JSON.stringify(a.katanas) === JSON.stringify(b.katanas), `moon: ${level} ${seed}: the blades are where they were`);
      const ys = b.shurikens.map((s) => s.y0).sort((p, q) => p - q);
      ok(ys.length >= 1 && ys.every((y, i) => i === 0 || y - ys[i - 1]! >= 110), `moon: ${level} ${seed}: its shurikens stand clear of one another`);
      was += a.shurikens.length;
      now += b.shurikens.length;
    }
    ok(now < was, `moon: ${level}: a wider body meets fewer shurikens on a tower (${now} on a hundred, ${was} before)`);
  }
}

/* 4. Exactly 200, through the server. */
for (const level of ACTION_LEVELS) {
  const some = (deal: readonly number[]) => (FULL ? deal : deal.slice(0, 3)).filter((_, i) => i % PARTS === PART - 1);
  for (const seed of some(SWING_V22_DEAL[level])) ok(swingHeroProved(seed, level), `200: Grappler ${level} ${seed}`);
  for (const seed of some(MOON_V10_DEAL[level])) ok(moonHeroProved(seed, level), `200: Moon Climb ${level} ${seed}`);
}

/* 5. The picture: his drawing without the cape, which alone flies past his box. */
if (PART === 1) {
  Object.assign(globalThis, { Path2D });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  const { mcPose, mcX, MC_Z } = await import("../src/lib/arcade/ricochet9Look.renderer");
  const { SW_X: SWX, swPose, swStage, swX, swY } = await import("../src/lib/arcade/swing21Look.renderer");
  const CAPE = new Set(["#FFB225", "#FFCE57", "#EE9C1C", "#C06D0E", "#DB8412", "#FFBE42", "#6E3C06"]);
  const edges = new Map<CaptainDrawing, [number, number][]>();
  /** The drawing's own pixels that are him: the outermost of each row. */
  const edge = (d: CaptainDrawing): [number, number][] => {
    let e = edges.get(d);
    if (!e) {
      const c = createCanvas(700, 700);
      const g = c.getContext("2d");
      g.translate(350, 600);
      g.scale(0.5, 0.5);
      // The first layer is the outline round him and the cape together.
      d.layers.slice(1).forEach(([col, p]) => { if (!CAPE.has(col)) { g.fillStyle = "#000"; g.fill(new Path2D(p) as never, "evenodd"); } });
      // The paths are at twice the drawing's own pixels.
      const px = g.getImageData(0, 0, 700, 700).data;
      e = [];
      for (let y = 0; y < 700; y += 2) {
        let l = -1, r = -1;
        for (let x = 0; x < 700; x++) if (px[(y * 700 + x) * 4 + 3]! > 127) { if (l < 0) l = x; r = x; }
        if (l >= 0) e.push([l - 350, y - 600], [r + 1 - 350, y - 600]);
      }
      edges.set(d, e);
    }
    return e;
  };
  const seen = (p: { d: CaptainDrawing; hold: readonly [number, number]; tall: number; turn: number; flip: boolean; crouch?: number }, x: number, y: number) => {
    const k = p.tall / 400, [c, s] = [Math.cos(p.turn), Math.sin(p.turn)];
    let [l, r, t, b] = [1e9, -1e9, 1e9, -1e9];
    for (const [ex, ey] of edge(p.d)) {
      const u = (p.flip ? -1 : 1) * k * (ex - p.hold[0]), v = k * (p.crouch ?? 1) * (ey - p.hold[1]);
      const [qx, qy] = [x + u * c - v * s, y + u * s + v * c];
      [l, r, t, b] = [Math.min(l, qx), Math.max(r, qx), Math.min(t, qy), Math.max(b, qy)];
    }
    return { l, r, t, b };
  };
  const report: string[] = [];
  for (const [W, H] of [[375, 615], [390, 792]] as const) {
    const size = { width: W, height: H };
    const worst: Record<string, number> = {};
    const small: Record<string, number> = {};
    const tall: Record<string, number> = {};
    for (const level of ACTION_LEVELS) {
      const c = createCanvas(W, H).getContext("2d") as never;
      const seed = SWING_V22_DEAL[level][1]!;
      const plan = new Map(swingRacePlan(swingRaceInit(seed, level, SWING_REV_HERO)).events.map((e) => [e.t, e]));
      let s = swingRaceInit(seed, level, SWING_REV_HERO) as SwingRaceState;
      while (!s.ended) {
        s = swingRaceStep(s, plan.get(s.tick + 1) ?? null);
        if (s.tick % 3 || s.ended) continue;
        swStage(c, size, s, s.camX / FP, (_, f) => {
          const p = swPose(f, s);
          const q = seen(p, p.x, p.y);
          const [bx, by] = [(SWING_HERO.body / FP) * SWX, ((SWING_HERO.body / FP) * f.C) / SR.worldH];
          const [x, y] = [swX(f, s.x), swY(f, s.y)];
          const over = Math.max(x - bx - q.l, q.r - x - bx, y - by - q.t, q.b - y - by) * f.k;
          const name = `Grappler ${p.d.name}`;
          worst[name] = Math.max(worst[name] ?? -9, over);
          small[name] = Math.min(small[name] ?? 9, Math.max((q.r - q.l) / (2 * bx), (q.b - q.t) / (2 * by)));
          tall[name] = p.tall * f.k;
        });
      }
      const tower = MOON_V10_DEAL[level][1]!;
      const climb = new Map(moonRacePlan(tower, level, 40, 12, MOON_REV_HERO).events.map((e) => [e.t, e]));
      let m = moonRaceInit(tower, level, MOON_REV_HERO) as MoonRaceState;
      const game = moonHeroGames[level];
      while (!m.ended) {
        m = moonRaceStep(m, climb.get(m.tick + 1) ?? null) as MoonRaceState;
        // On a lantern or stunned nothing can hit him.
        if (m.tick % 3 || m.ended || (m.mode !== MODE_CLING && m.mode !== MODE_FLIGHT)) continue;
        const p = mcPose(m);
        const z = W / 390;
        const q = seen(p, p.x, -p.h * MC_Z);
        const { body, lower } = moonRaceBody(m);
        const [x, y, bx, by] = [mcX(m.x), -(m.y / FP - lower) * MC_Z, body.hw * MC_Z, body.hh * MC_Z];
          const over = Math.max(x - bx - q.l, q.r - x - bx, y - by - q.t, q.b - y - by) * z;
        const name = `Moon Climb ${p.d.name}`;
        worst[name] = Math.max(worst[name] ?? -9, over);
        small[name] = Math.min(small[name] ?? 9, Math.min((q.r - q.l) / (2 * bx), (q.b - q.t) / (2 * by)));
        tall[name] = p.tall * z;
      }
      ok(game.score(m as never) === 200, `picture: ${level}: the run drawn is a whole one`);
    }
    for (const name of Object.keys(worst).sort()) {
      report.push(`${W}x${H + 52} ${name}: ${tall[name]!.toFixed(1)} px tall, ${worst[name]!.toFixed(2)} px past his box at most, fills ${Math.round(small[name]! * 100)} %`);
      ok(worst[name]! <= 2, `picture: ${W}: ${name} is within 2 px of the box (${worst[name]!.toFixed(2)})`);
      ok(small[name]! >= 0.8, `picture: ${W}: ${name} fills the box (${small[name]!.toFixed(2)})`);
    }
  }
  if (process.argv.includes("--sizes")) console.log(report.join("\n"));
}

for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
console.log(`action-hero-check: ${failures.length ? "FAIL" : "ok"} (${checks - failures.length} of ${checks}${FULL ? ", full" : ""}${PARTS > 1 ? `, part ${PART}/${PARTS}` : ""})`);
process.exit(failures.length ? 1 : 0);

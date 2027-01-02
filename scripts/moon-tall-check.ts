/**
 * Moon Climb on ricoRev 12 (2 Jan 2027; docs/arcade-standard/ricochet.md "ricoRev 12"): the 90 second climb with the Captain,
 * the throwing stars, the sky lantern and the ledge at their signed sizes. moon-race-check holds the rules the race keeps.
 *
 *   1. Rooms deal rev 12 from its proved deal on a 93 s round; with arcadePreDifficulty pinned, rev 11 as before. The level
 *      settings, the level picture and the help say what the tower is.
 *   2. Every dealt tower has each surface, a ledge, a lantern and a shuriken, and its stored run scores exactly 200 through the
 *      server's grade, hits nothing and never leaves less than 4 ticks between inputs (a sample; all of them with --full).
 *   3. The tower fills in on the way up: fewer px between blades in its top third than in its bottom third, more stars, and more
 *      of both at each harder level.
 *   4. The clock: the summit on the last tick of 90 s is a finish for 150, the target is 200, a pixel short is under 150.
 *   5. He is drawn within 2 px of the box that collides in every pose at both sizes, and fills it; the blade, the star, the
 *      lantern and the ledge are drawn at the size that collides.
 *   6. The older stamps keep their sizes, their clock and their rules.
 *
 *   bun scripts/moon-tall-check.ts [--full] [--part=k/n] [--sizes]
 */
import { createCanvas, Path2D } from "@napi-rs/canvas";

import type { CaptainDrawing } from "../src/lib/arcade/captain2d.renderer";
import { MOON_RACE_LEVELS, MOON_REV_FLIP, MOON_REV_TALL, MOON_TALL_LEVELS, MOON_TALL_STD_SPEC, MOON_TALL_TICKS, moonRaceBody, moonRaceGameFor, moonRaceInit, moonRaceScore, moonRaceStep, moonRaceTicks, moonRaceTower, moonRules, MR, type MoonRaceState } from "../src/lib/arcade/moonRace";
import { MODE_CLING, MODE_FLIGHT, MOON_HERO_BODY, MOON_TALL_BODY, moonSizesOf, NINJA_BODY, NINJA_INPUT_TAP, NINJA_RUN_TICKS, ninjaBodyFor } from "../src/lib/arcade/ricochetNinja";
import { generateRicochet } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { MOON11_DEALS } from "../src/lib/duel/moonDeal11.server";
import { MOON12_DEALS } from "../src/lib/duel/moonDeal12.server";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { RICOCHET_NORMAL } from "../src/lib/levels/pictures/retro-action/ricochet";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { personFor } from "./arcade-difficulty/lib";
import { moonRaceBot } from "./arcade-skill-bands/bots/moonRace";
import { readFeelWitness, unpackEvents } from "./feel-deal-lib";
import { moonRaceProof, moonRaceWhole } from "./moon-race-deal";
import { MOON12_WITNESS } from "./moon-tall-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
const ok = (v: boolean, what: string): void => {
  checks += 1;
  if (!v) failures.push(what);
};
const REV = MOON_REV_TALL;

/* 2. The proved deal. */
const witness = readFeelWitness(MOON12_WITNESS);
for (const level of ACTION_LEVELS) {
  ok(MOON12_DEALS[level].length === 120 && new Set(MOON12_DEALS[level]).size === 120, `deal: ${level}: 120 different seeds`);
  ok(JSON.stringify(witness[level].map((w) => w.seed)) === JSON.stringify(MOON12_DEALS[level]), `deal: ${level}: every dealt seed has its stored run`);
  witness[level].forEach((w, i) => {
    if (i % PARTS !== PART - 1 || (!FULL && i % 12)) return;
    const events = unpackEvents(w.log);
    const g = moonRaceProof(w.seed, level, events, REV);
    ok(moonRaceWhole(w.seed, level, REV), `deal: ${level} ${w.seed}: every surface, a ledge, a lantern and a shuriken`);
    ok(g.score === 200 && !g.flagged && g.state.hits === 0, `deal: ${level} ${w.seed}: the stored run is 200 through the server (${g.score})`);
    ok(events.every((e, k) => k === 0 || e.t - events[k - 1]!.t >= 4), `deal: ${level} ${w.seed}: a thumb's pace`);
  });
}

if (PART === 1) {
  /* 1. Rooms, levels, words. */
  for (const level of ACTION_LEVELS) {
    const lv = level === "normal" ? undefined : level;
    const now = generateRicochet(lv);
    ok(now.ricoRev === 12 && MOON12_DEALS[level].includes(now.seed) && now.timeLimitMs === 93_000, `rooms: ${level} deals ricoRev 12 from its proved deal on a 93 s round`);
    const was = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generateRicochet(lv));
    ok(was.ricoRev === 11 && MOON11_DEALS[level].includes(was.seed) && was.timeLimitMs === undefined, `rooms: ${level} with arcadePreDifficulty pinned deals ricoRev 11 as before`);
    const cfg = MOON_TALL_LEVELS[level];
    const shown = gameLevelSettings<Record<string, number>>("ricochet", level) ?? RICOCHET_NORMAL;
    ok(shown["summitM"] === cfg.summit / 40 && shown["bladeGapPx"] === cfg.bladeTop![0] && shown["lanterns"] === cfg.chain && Math.abs(shown["ice"]! - cfg.mix[1] / (cfg.mix[1] + cfg.mix[2] + cfg.mix[3])) < 0.01, `levels: ${level}: the level's settings are the tower's`);
    ok(JSON.stringify(PUZZLE_INSTRUCTIONS.ricochet).includes(`${cfg.summit / 40} m`), `help: says ${level}'s ${cfg.summit / 40} m`);
  }

  /* 3. The tower fills in on the way up, and at each harder level. */
  const towers = (level: (typeof ACTION_LEVELS)[number]) => MOON12_DEALS[level].slice(0, 40).map((seed) => moonRaceTower(seed, level, REV));
  const count = (level: (typeof ACTION_LEVELS)[number], lo: number, hi: number, of: "katanas" | "shurikens") => {
    const S = MOON_TALL_LEVELS[level].summit;
    return towers(level).reduce((n, t) => n + (of === "katanas" ? t.katanas.map((k) => k.y) : t.shurikens.map((q) => q.y0)).filter((y) => y >= S * lo && y < S * hi).length, 0) / (S * (hi - lo));
  };
  for (const [i, level] of ACTION_LEVELS.entries()) {
    for (const of of ["katanas", "shurikens"] as const) {
      ok(count(level, 0.67, 0.97, of) > count(level, 0.05, 0.35, of), `tower: ${level}: more ${of} a metre near the top than near the floor`);
      if (i) ok(count(level, 0, 1, of) > count(ACTION_LEVELS[i - 1]!, 0, 1, of), `tower: ${level}: more ${of} a metre than ${ACTION_LEVELS[i - 1]}`);
    }
  }

  /* 4. The clock and the score. */
  ok(MOON_TALL_TICKS === 5400 && moonRaceTicks(12) === 5400, "clock: 90 seconds");
  ok(MOON_TALL_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 150,pace 50", "score: Climb 150 and Speed 50");
  for (const level of ACTION_LEVELS) {
    const cfg = MOON_TALL_LEVELS[level];
    const s = { ...moonRaceInit(1, level, REV), acted: 1, ended: 1, tick: MOON_TALL_TICKS } as MoonRaceState;
    const won = (tick: number) => moonRaceScore({ ...s, best: s.race.top, ended: 2, tick });
    ok(won(cfg.target) === 200 && won(MOON_TALL_TICKS) === 150 && won(cfg.target + 60) < 200, `score: ${level}: 200 at ${Math.round(cfg.target / 6) / 10} s, 150 on the buzzer`);
    ok(moonRaceScore({ ...s, best: s.race.top - 256 }) === 149, `score: ${level}: 149 a pixel short`);
    const near = moonRaceStep({ ...s, ended: 0, tick: MOON_TALL_TICKS - 1, mode: MODE_FLIGHT, y: s.race.top - 256, best: s.race.top - 256, vy: 2000, prog: 1, ft: 30, toX: s.fromX }, null);
    ok(near.ended === 2 && near.tick === MOON_TALL_TICKS, `clock: ${level}: the summit on the last tick is a finish`);
  }

  /* 4b. The second jump is as strong as the crouch he leapt from: two hasty taps gain little, and ricoRev 11's always kicks. */
  const second = (rev: number, crouch: number): number => {
    const s0 = moonRaceInit(1, "normal", rev);
    const press = (s: MoonRaceState, b: number) => moonRaceStep(s, { t: s.tick + 1, k: NINJA_INPUT_TAP, a: 0, b, c: 0, d: 0 });
    let s = press({ ...s0, acted: 1, race: { ...s0.race, crouch } }, 1);
    s = press(s, -1);
    for (let i = 0; i < 8; i++) s = moonRaceStep(s, null);
    return press(s, 1).vy - moonRaceStep(s, null).vy;
  };
  const gains = [0, 120, 240].map((c) => second(REV, c));
  ok(gains[0]! < gains[1]! && gains[1]! < gains[2]! && gains[0]! * 4 < gains[2]!, `jump: the second jump adds ${gains.join(", ")} after no crouch, half and a full one`);
  ok(second(MOON_REV_FLIP, 0) >= 460, "jump: ricoRev 11's still kicks him up after any leap");

  /* 6. The older stamps. */
  ok(moonRaceTicks(MOON_REV_FLIP) === NINJA_RUN_TICKS && moonRaceGameFor("normal", MOON_REV_FLIP).runTicks === 3600, "older: ricoRev 9 to 11 keep 60 seconds");
  ok(moonRules(MOON_REV_FLIP) === MR && ninjaBodyFor(MOON_REV_FLIP) === MOON_HERO_BODY && ninjaBodyFor(9) === NINJA_BODY, "older: their rules and bodies");
  ok(JSON.stringify(moonSizesOf(MOON_REV_FLIP)) === JSON.stringify(moonSizesOf(9)) && moonRaceInit(1, "normal", MOON_REV_FLIP).race.top === MOON_HERO_BODY.start + MOON_RACE_LEVELS.normal.summit * 256, "older: their hazards and summits");

  /* 5. The picture: his drawing without the cape, which alone flies past his box. */
  Object.assign(globalThis, { Path2D });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  const { mcPose, mcX, MC_Z } = await import("../src/lib/arcade/ricochet9Look.renderer");
  const CAPE = new Set(["#FFB225", "#FFCE57", "#EE9C1C", "#C06D0E", "#DB8412", "#FFBE42", "#6E3C06"]);
  const edges = new Map<CaptainDrawing, [number, number][]>();
  /** The drawing's own pixels that are him: the outermost of each row (the first layer is the outline round him and the cape). */
  const edge = (d: CaptainDrawing): [number, number][] => {
    let e = edges.get(d);
    if (!e) {
      const g = createCanvas(700, 700).getContext("2d");
      g.translate(350, 600);
      g.scale(0.5, 0.5);
      d.layers.slice(1).forEach(([col, p]) => { if (!CAPE.has(col)) { g.fillStyle = "#000"; g.fill(new Path2D(p) as never, "evenodd"); } });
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
  const seen = (p: ReturnType<typeof mcPose>, x: number, y: number) => {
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
  for (const W of [375, 390]) {
    const z = W / 390;
    const worst: Record<string, number> = {}, small: Record<string, number> = {}, high: Record<string, number> = {};
    for (const level of ACTION_LEVELS) {
      const game = moonRaceGameFor(level, REV);
      const seed = MOON12_DEALS[level][1]!;
      const run = new Map(moonRaceBot({ game, seed, human: personFor("ricochet", seed, "good"), rev: REV } as never).events.map((e) => [e.t, e]));
      let m = game.init(seed);
      while (!m.ended && m.tick < 2400) {
        m = moonRaceStep(m, run.get(m.tick + 1) ?? null);
        // On a lantern or stunned nothing can hit him.
        if (m.tick % 3 || m.ended || (m.mode !== MODE_CLING && m.mode !== MODE_FLIGHT)) continue;
        const p = mcPose(m);
        const q = seen(p, p.x, -p.h * MC_Z);
        const { body, lower } = moonRaceBody(m);
        const [x, y, bx, by] = [mcX(m.x), -(m.y / 256 - lower) * MC_Z, body.hw * MC_Z, body.hh * MC_Z];
        const name = p.d.name;
        worst[name] = Math.max(worst[name] ?? -9, Math.max(x - bx - q.l, q.r - x - bx, y - by - q.t, q.b - y - by) * z);
        small[name] = Math.min(small[name] ?? 9, (q.r - q.l + q.b - q.t) / (2 * bx + 2 * by));
        high[name] = Math.max(high[name] ?? 0, (q.b - q.t) * z);
      }
    }
    for (const name of Object.keys(worst).sort()) {
      report.push(`${W}: ${name}: ${high[name]!.toFixed(1)} px high at most, ${worst[name]!.toFixed(2)} px past his box at most, fills ${Math.round(small[name]! * 100)} %`);
      ok(worst[name]! <= 2, `picture: ${W}: ${name} is within 2 px of the box (${worst[name]!.toFixed(2)})`);
      ok(small[name]! >= 0.8, `picture: ${W}: ${name} fills the box (${small[name]!.toFixed(2)})`);
    }
  }
  ok(MOON_TALL_BODY.hh > NINJA_BODY.hh * 1.3, "picture: two fifths taller than before");
  if (process.argv.includes("--sizes")) console.log(report.join("\n"));
}

for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
console.log(`moon-tall-check: ${failures.length ? "FAIL" : "ok"} (${checks - failures.length} of ${checks}${FULL ? ", full" : ""}${PARTS > 1 ? `, part ${PART}/${PARTS}` : ""})`);
process.exit(failures.length ? 1 : 0);

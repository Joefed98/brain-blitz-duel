/**
 * Bring It Down (bringdownRev 1, 27 Dec 2026; docs/arcade-standard/bringdown.md): its rules, its deal and its picture.
 *
 *  1. The rules on real blocks: a charge topples a standing tower along the swipe; what it falls across rocks; a rocking
 *     tower swiped on goes without a charge, further with its lean; steel goes only with its lean; one left too long settles;
 *     no charge can be planted while anything rocks or falls; a home hit is counted once; the last tower comes down by itself.
 *  2. The levels: each asks more (towers, homes, steel, lean-only roads, a shorter rock, a tighter lean), and
 *     lib/levels/gameLevels.ts says the same as the sim.
 *  3. Every dealt seed at every level scores exactly 200 through the server's own replay, un-flagged (800 deals): every block
 *     goes with one charge, no home is hit, inside the speed par. The deal is a function of the room seed and the level.
 *  7. No lazy way through (Codex's review, 27 Dec 2026), on all 800 deals: from the block a level's gaps start, the middle of
 *     a block has one gap no plain fall crosses in any direction, and no one charge takes the block without a boosted fall; a
 *     Hard or Expert fork gives two live branches that both have to be worked; and the last rocking tower, left alone, never
 *     lands on a home whichever way it leans. The player who just swipes at the nearest tower scores well under the good one.
 *  4. The city: five blocks of the level's size, roofs on the screen, towers and homes clear of each other, and the line the
 *     block was laid out on really joins every tower (a lean-only road is out of reach without the lean, a fork is one fall that
 *     rocks two).
 *  5. Determinism: whole numbers only in the state, the same log gives the same run, no clock, Math.random or float call in the
 *     sim, and a puzzle without the stamp is not Bring It Down's.
 *  6. The bounds rule: a standing tower's foot and roof, and a fallen tower's far end, are drawn within 2 px of the sim's.
 *
 *   bun scripts/bringdown-check.ts [--part=k/n]   (parts share out section 3's seeds; part 1 runs the rest too; ~30 s whole)
 */
import { readFileSync } from "node:fs";

import {
  BD_BLOCKS, BD_CAM, BD_DOWN, BD_FALL, BD_HALF, BD_INPUT, BD_MID_X, BD_MID_Y, BD_POP, BD_ROCK, BD_UP, bdDir, bdHits, bdReach, bringdownBlock, bringdownCity, bringdownGameFor, bringdownInit,
  BRINGDOWN_LEVELS, bringdownStep, bringdownTotal, bringdownWith, type BdDir, type BringdownState,
} from "../src/lib/arcade/bringdown";
import { bringdownFit, drawBringdownWorld } from "../src/lib/arcade/bringdown.renderer";
import { bringdownDealOf } from "../src/lib/duel/bringdown";
import { BRINGDOWN_DEAL, generateBringdown } from "../src/lib/duel/bringdownDeal.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { bringdownOracle, bringdownPlay } from "./bringdown-player";
import { blockFaults } from "./bringdown-solve";
import { drawRecorder } from "./draw-recorder";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let passed = 0;
const failures: string[] = [];
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failures.push(msg);
    console.log(`  FAIL ${msg}`);
  }
}
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

if (part === 1) {
  /* ---- 1. the rules ---- */
  const wait = (s: BringdownState, ticks: number) => {
    for (let i = 0; i < ticks && !s.ended; i++) s = bringdownStep(s, null);
    return s;
  };
  /** A swipe of 40 px along `u` from tower `k`'s foot, over four ticks. */
  const swipe = (s: BringdownState, k: number, u: BdDir) => {
    const t = bringdownBlock(s).towers[k]!;
    const at = (d: number, down: number) => ({ t: s.tick + 1, k: BD_INPUT, a: t.x + Math.trunc((u.x * d) / 16384), b: t.y + Math.trunc((u.y * d) / 16384), c: down, d: 0 });
    for (const [d, down] of [[0, 1], [14, 1], [40, 1], [40, 0]] as const) s = bringdownStep(s, at(d, down));
    return s;
  };
  const toward = (s: BringdownState, a: number, b: number) => {
    const T = bringdownBlock(s).towers;
    return bdDir(T[b]!.x - T[a]!.x, T[b]!.y - T[a]!.y);
  };
  for (const level of LEVELS) {
    const lv = BRINGDOWN_LEVELS[level];
    const s0 = bringdownInit(BRINGDOWN_DEAL[level][0]!, level);
    const [a, b] = [bringdownBlock(s0).path[0]!, bringdownBlock(s0).path[1]!];
    const s1 = swipe(s0, a, toward(s0, a, b));
    ok(s1.charges === lv.charges - 1 && s1.used === 1 && s1.towers[a]!.st === BD_FALL && s1.chain === 1, `${level}: a swipe on a standing tower plants a charge and topples it`);
    const other = s1.towers.findIndex((t, k) => t.st === BD_UP && k !== b);
    ok(swipe(s1, other, bdDir(1, 0)).charges === s1.charges, `${level}: no second charge while a tower falls`);
    const s2 = wait(s1, 40);
    ok(s2.towers[b]!.st === BD_ROCK && s2.towers[a]!.st === BD_DOWN, `${level}: the tower it falls across rocks`);
    const steel = { ...bringdownBlock(s2).towers[b]! }.steel;
    const c = bringdownBlock(s0).path[2]!;
    const u = toward(s2, b, c);
    if (!steel) {
      const s3 = swipe(s2, b, u);
      const o = s3.towers[b]!;
      ok(o.st === BD_FALL && s3.charges === s2.charges && s3.chain === 2, `${level}: a rocking tower swiped on goes without a charge`);
      ok(o.len === (o.far ? bdReach(bringdownBlock(s0).towers[b]!.h) : bringdownBlock(s0).towers[b]!.h), `${level}: it reaches its own height, or its lean's`);
    }
    // With the lean it reaches further: wait for the lean to come round to the swipe.
    let lean = s2;
    for (let i = 0; i < lv.turn * 2 && !bringdownWith(level, b, lean.towers[b]!, lean.tick + 3, u); i++) lean = bringdownStep(lean, null);
    if (lean.towers[b]!.st === BD_ROCK && bringdownWith(level, b, lean.towers[b]!, lean.tick + 3, u)) {
      const far = swipe(lean, b, u).towers[b]!;
      ok(far.st === BD_FALL && far.far === 1 && far.len === bdReach(bringdownBlock(s0).towers[b]!.h), `${level}: swiped with its lean it reaches further`);
    } else ok(false, `${level}: the lean comes round to the swipe`);
    const s4 = wait(s2, lv.rock + 6);
    ok(s4.towers[b]!.st === BD_UP && s4.towers[b]!.cracked === 1 && s4.chain === 0, `${level}: left too long it settles, and the chain is over`);
    ok(wait(s0, 4500).ended === 3 && bringdownGameFor(level).score(wait(s0, 4500)) === 0, `${level}: no touch runs to the clock and scores nothing`);
  }
  // Steel: against the lean it only rings; with it, it goes.
  {
    let tried = 0;
    for (const seed of BRINGDOWN_DEAL.expert.slice(0, 40)) {
      const s0 = bringdownInit(seed, "expert");
      const B = bringdownBlock(s0);
      const k = B.towers.findIndex((t) => t.steel);
      if (k < 0 || tried >= 5) continue;
      const rock: BringdownState = { ...s0, tick: 100, acted: 1, charges: 1, used: 1, spent: 1, towers: s0.towers.map((t, j) => (j === k ? { ...t, st: BD_ROCK, at: 90, ra: 0 } : t)) };
      const against = [0, 1, 2, 3].map((q) => bdDir([1, 0, -1, 0][q]!, [0, 1, 0, -1][q]!)).find((u) => !bringdownWith("expert", k, rock.towers[k]!, 103, u))!;
      const rung = swipe(rock, k, against);
      ok(rung.towers[k]!.st === BD_ROCK && rung.pops.some((p) => p.k === BD_POP.clang), `expert seed ${seed}: steel swiped against its lean only rings`);
      tried++;
    }
    ok(tried === 5, "steel towers were tried");
  }
  // A home under a falling tower is hit once.
  {
    let hit = 0;
    for (const seed of BRINGDOWN_DEAL.hard) {
      const s0: BringdownState = { ...bringdownInit(seed, "hard"), block: 1 };
      const B = bringdownBlock(s0);
      const s1: BringdownState = { ...s0, towers: B.towers.map(() => ({ st: BD_UP, at: 0, ra: 0, ux: 0, uy: 0, len: 0, far: 0, cracked: 0 })), homesHit: B.homes.map(() => 0) };
      for (let k = 0; k < B.towers.length && hit < 5; k++)
        for (let i = 0; i < B.homes.length; i++) {
          const u = bdDir(B.homes[i]!.x - B.towers[k]!.x, B.homes[i]!.y - B.towers[k]!.y);
          if (!bdHits(B.towers[k]!, u, B.towers[k]!.h, B.homes[i]!)) continue;
          const s2 = wait(swipe(s1, k, u), 40);
          ok(s2.homesHit[i] === 1 && s2.homes === sum(s2.homesHit), `hard seed ${seed}: a home under a falling tower is hit, once`);
          hit++;
          break;
        }
      if (hit >= 5) break;
    }
    ok(hit === 5, "homes were hit");
  }

  /* ---- 2. the levels ---- */
  const L = LEVELS.map((l) => BRINGDOWN_LEVELS[l]);
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1]!, L[i]!];
    ok(sum(b.blocks) > sum(a.blocks) && b.rock < a.rock && b.lean > a.lean && b.turn < a.turn && b.charges <= a.charges && sum(b.homes) + sum(b.steel) + sum(b.gaps) > sum(a.homes) + sum(a.steel) + sum(a.gaps), `${LEVELS[i]} asks more than ${LEVELS[i - 1]}: towers, rock, lean, charges and what stands in the way`);
  }
  const said = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: Record<string, number> }> }>)["bringdown"]!.levels;
  for (const [level, { settings: s }] of Object.entries(said)) {
    const v = BRINGDOWN_LEVELS[level as Level];
    ok(s["towers"] === sum(v.blocks) && s["homes"] === sum(v.homes) && s["steel"] === sum(v.steel) && s["gaps"] === sum(v.gaps) && (s["forks"] ?? 0) === sum(v.forks) && s["charges"] === v.charges && s["rock"] === v.rock && s["turn"] === v.turn, `gameLevels ${level} is the sim's`);
  }

  /* ---- 7. the lazy hand, and a last tower left alone ---- */
  const mean = (level: Level, player: "neighbour" | "good" | "great", n: number) => sum(BRINGDOWN_DEAL[level].slice(0, n).map((seed) => bringdownGameFor(level).score(bringdownPlay(seed, level, player).state))) / n;
  for (const level of LEVELS) {
    const [lazy, good, great] = [mean(level, "neighbour", 16), mean(level, "good", 16), mean(level, "great", 16)];
    ok(lazy < good && great - lazy >= (level === "easy" ? 15 : 50), `${level}: swiping at whatever is nearest averages ${lazy.toFixed(0)}, a good player ${good.toFixed(0)}, a great one ${great.toFixed(0)}`);
    console.log(`  ${level}: the nearest tower every time ${lazy.toFixed(0)}, good ${good.toFixed(0)}, great ${great.toFixed(0)}`);
  }
  // In the sim itself: one tower of a block still rocks, every other is down, and nobody touches it.
  for (const level of LEVELS) {
    let hits = 0;
    let falls = 0;
    for (const seed of BRINGDOWN_DEAL[level].slice(0, 25))
      for (let block = 0; block < BD_BLOCKS; block++) {
        const s0: BringdownState = { ...bringdownInit(seed, level), block };
        const B = bringdownBlock(s0);
        for (let k = 0; k < B.towers.length; k++) {
          const down = { st: BD_DOWN, at: 0, ra: 0, ux: 16384, uy: 0, len: 60, far: 0, cracked: 0 };
          const s = wait({ ...s0, tick: 100, acted: 1, used: 1, spent: 1, towers: B.towers.map((_, j) => (j === k ? { ...down, st: BD_ROCK, at: 90, ra: (seed * 7 + k * 131) % 1024 } : down)), homesHit: B.homes.map(() => 0) }, 160);
          falls++;
          hits += s.homes;
        }
      }
    ok(falls > 400 && hits === 0, `${level}: ${falls} last towers left alone, ${hits} homes hit`);
  }

  /* ---- 5. determinism ---- */
  const source = readFileSync("src/lib/arcade/bringdown.ts", "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  ok(!/Math\.(random|sin|cos|sqrt|hypot|atan2|pow|exp)|Date\b|performance\b/.test(source), "the sim calls no clock, no Math.random and no float function");
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isSafeInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  for (const level of LEVELS) {
    const seed = BRINGDOWN_DEAL[level][5]!;
    const { events, state } = bringdownPlay(seed, level, "good");
    const game = bringdownGameFor(level);
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    let ints = true;
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      ints &&= whole(s);
    }
    ok(ints, `${level}: every number in the run is a whole one`);
    ok(JSON.stringify(s) === JSON.stringify(state), `${level}: the same log is the same run`);
  }
  ok(bringdownDealOf({ type: "bringdown", seed: 7 }) === null && bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: 3 }) === null && [1, 2].every((rev) => bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: rev }) !== null), "only its own stamps are read");

  /* ---- 6. the bounds rule ---- */
  const near = (points: readonly { x: number; y: number }[], x: number, y: number) => points.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.y - y)), Infinity);
  for (const level of LEVELS) {
    let foot = 0;
    let roof = 0;
    let end = 0;
    let stood = 0;
    let fell = 0;
    const seed = BRINGDOWN_DEAL[level][0]!;
    const byTick = new Map(bringdownPlay(seed, level, "great").events.map((e) => [e.t, e]));
    let s = bringdownInit(seed, level);
    while (!s.ended) {
      s = bringdownStep(s, byTick.get(s.tick + 1) ?? null);
      const settled = !s.pops.some((p) => p.k === BD_POP.block && s.tick - p.t < 30) && !s.pops.some((p) => p.k === BD_POP.land && s.tick - p.t < 12);
      if (s.tick % 53 || s.ended || s.wait || s.tick < 40 || !settled) continue;
      const rec = drawRecorder();
      drawBringdownWorld(rec.ctx, s, bringdownFit(390, 700), 1, null);
      bringdownBlock(s).towers.forEach((t, k) => {
        const o = s.towers[k]!;
        if (o.st === BD_UP) {
          stood++;
          // The two of its four foot corners the camera sees best, and all four of its roof's (a stepped tower's are in a little).
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
          foot = Math.max(foot, corners.map(([a, b]) => near(rec.points, t.x + a * BD_HALF, t.y + b * BD_HALF)).sort((a, b) => a - b)[1]!);
          const q = BD_CAM / (BD_CAM - t.h);
          const at = (w: number) => Math.max(...corners.map(([a, b]) => near(rec.points, BD_MID_X + (t.x + a * w - BD_MID_X) * q, BD_MID_Y + (t.y + b * w - BD_MID_Y) * q)));
          roof = Math.max(roof, Math.min(at(BD_HALF), at(BD_HALF * 0.74)));
        } else if (o.st === BD_DOWN) {
          fell++;
          // Its last length's far edge, against the reach the sim gave it.
          const along = rec.boxes.filter((b) => b.colour.startsWith("#")).map((b) => {
            const d = b.corners.map((c) => ({ on: ((c.x - t.x) * o.ux + (c.y - t.y) * o.uy) / 16384, off: Math.abs((c.y - t.y) * o.ux - (c.x - t.x) * o.uy) / 16384 }));
            return Math.max(...d.map((c) => c.off)) < 24 ? (d[1]!.on + d[2]!.on) / 2 : Infinity;
          });
          end = Math.max(end, Math.min(...along.map((v) => Math.abs(v - o.len))));
        }
      });
    }
    ok(stood > 20 && foot <= 2 && roof <= 2, `${level}: ${stood} standing towers drawn within 2 px of the sim's (foot ${foot.toFixed(2)}, roof ${roof.toFixed(2)})`);
    ok(fell > 20 && end <= 2, `${level}: ${fell} fallen towers drawn to within 2 px of their reach (worst ${end.toFixed(2)})`);
  }
}

/* ---- 3 and 4. the deal ---- */
let proved = 0;
let faulty = 0;
for (const level of LEVELS) {
  const lv = BRINGDOWN_LEVELS[level];
  const seeds = BRINGDOWN_DEAL[level];
  if (part === 1) {
    ok(seeds.length === 200 && new Set(seeds).size === 200, `${level}: 200 different seeds`);
    ok([0, 1, 199, 200, 987654].every((room) => generateBringdown(room, level).seed === seeds[room % 200] && JSON.stringify(generateBringdown(room, level)) === JSON.stringify(generateBringdown(room, level))), `${level}: the deal is the room seed's`);
  }
  let bad = "";
  seeds.forEach((seed, i) => {
    if (i % parts !== part - 1) return;
    const city = bringdownCity(seed, level);
    if (city.length !== BD_BLOCKS || sum(city.map((b) => b.towers.length)) !== bringdownTotal(level)) bad ||= `${seed}: its size`;
    city.forEach((b, bi) => {
      // In the order it was laid out, each tower is met by one before it (a fork's branches both from the fork), and only the gap's far side needs a boost.
      const met = (k: number, before: readonly number[], len: (h: number) => number) =>
        before.some((q) => bdHits(b.towers[q]!, bdDir(b.towers[k]!.x - b.towers[q]!.x, b.towers[k]!.y - b.towers[q]!.y), len(b.towers[q]!.h), b.towers[k]!));
      if (b.path.length !== b.towers.length || new Set(b.path).size !== b.path.length) bad ||= `${seed}: block ${bi} its line leaves a tower out`;
      if (!b.path.slice(1).every((k, q) => met(k, b.path.slice(0, q + 1), bdReach))) bad ||= `${seed}: block ${bi} its line is broken`;
      const far = b.path.slice(1).filter((k, q) => !met(k, b.path.slice(0, q + 1), (h) => h)).length;
      if (b.homes.length !== lv.homes[bi] || b.towers.filter((t) => t.steel).length > lv.steel[bi]! || far !== lv.gaps[bi]) bad ||= `${seed}: block ${bi} has ${b.homes.length} homes, ${b.towers.filter((t) => t.steel).length} steel, ${far} lean-only`;
      for (const t of [...b.towers, ...b.homes]) {
        const q = BD_CAM / (BD_CAM - t.h);
        const x = BD_MID_X + (t.x - BD_MID_X) * q;
        if (x < 0 || x > 390) bad ||= `${seed}: block ${bi} a roof off the screen`;
      }
      b.towers.forEach((t, k) => [...b.towers.slice(k + 1), ...b.homes].forEach((q) => { if ((t.x - q.x) ** 2 + (t.y - q.y) ** 2 < 56 * 56) bad ||= `${seed}: block ${bi} two too close`; }));
    });
    const faults = city.flatMap((b, bi) => blockFaults(b, lv, bi).map((f) => `block ${bi} ${f}`));
    faulty += faults.length;
    ok(faults.length === 0, `${level} seed ${seed}: ${faults.join(", ") || "its gaps, forks and last towers hold"}`);
    const run = bringdownOracle(seed, level);
    const s = run?.result.state;
    if (run?.result.score === 200 && !run.result.flagged && s?.ended === 1 && s.ones === BD_BLOCKS && s.homes === 0) proved++;
    else ok(false, `${level} seed ${seed}: no 200 through the server's replay`);
  });
  ok(bad === "", `${level}: every city is laid out as the level says (${bad || "all of them"})`);
}
passed += proved;
console.log(`${failures.length ? "FAIL" : "PASS"} bringdown-check: ${passed} passed, ${failures.length} failed; ${proved} dealt seeds proved at 200 through the server's replay, ${faulty} lazy ways through${parts > 1 ? ` (part ${part}/${parts})` : ""}`);
process.exit(failures.length ? 1 : 0);

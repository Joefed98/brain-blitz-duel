/**
 * Rainbow Bridge inkRev 22 (the pluck, 1 Jan 2027; docs/arcade-standard/inkbridge.md "inkRev 22"):
 *
 *  1. Every dealt seed (120 a level) scores exactly 200 through the server replay, from its stored run, all whole numbers.
 *  2. Ink is firm: no straight bridge throws a coin nobody plucked, and the first drop pots from any line near the proved one.
 *  3. The pluck: full strength on the landing, less the further off; its points and the ink's, and no drop meant for it rolls in cheaply.
 *  4. The hand (inkPluckHand.ts): the line is where the finger was, and letting go is the very next event.
 *  5. Made-up players of three strengths land where Joe asked on Normal, and a beginner pots four or five.
 *  6. Rooms deal it; the settings, help, box and live bands read it; the older eras and every older stamp deal, replay and score as they
 *     did (scripts/fixtures/ink-pluck-legacy.json.gz, recorded on the code before it).
 *
 *   bun scripts/ink-pluck-check.ts [--part=k/n]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { INK_INPUT_LIFT, INK_INPUT_RELEASE, INK_REV_PLUCK, inkBridgeGameFor } from "../src/lib/arcade/inkBridge";
import {
  INK_INPUT_GRAB, INK_INPUT_LET, INK_INPUT_PEN, INK_INPUT_PULL, INK_PLUCK, INK_PLUCK_DROPS, INK_PLUCK_LEVELS, INK_V22_STD, inkPluckParts, pluckCredit, pluckInkCredit, pluckLine, pluckShare,
  pluckSpoutCoin, pluckThrow, pluckWay, PULL_ONE, U,
} from "../src/lib/arcade/inkPluck";
import { inkPluckCourse, PLUCK_ASKS } from "../src/lib/arcade/inkPluckDeal";
import { InkPluckHand, pluckReach } from "../src/lib/arcade/inkPluckHand";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { INK_PLUCK_DEAL } from "../src/lib/duel/inkPluckDeal.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { withSeededRandom } from "../src/lib/duel/random";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import type { Level } from "../src/lib/levels/levels";
import { legacyRun } from "./action-feel-legacy-lib";
import { FEEL_DEAL_SIZE, readFeelWitness, unpackEvents } from "./feel-deal-lib";
import { cheapestRound } from "./ink-pluck-cheap";
import { INK_PLUCK_LEAST, INK_PLUCK_TRIES, INK_PLUCK_WITNESS, inkPluckThroughServer } from "./ink-pluck-deal";
import { INK_OLD_REVS, inkOldDeals, type InkOld } from "./ink-pluck-legacy-lib";
import { playInkPluck, type InkWho } from "./ink-pluck-players";

const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
const failures: string[] = [];
let checks = 0;
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;

/* ================================ 1. Every dealt round reaches 200 ================================ */

const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
function deal(levels: readonly Level[]): void {
  const rows = readFeelWitness(INK_PLUCK_WITNESS);
  for (const level of levels) {
    const seeds = INK_PLUCK_DEAL[level];
    ok(seeds.length === FEEL_DEAL_SIZE && new Set(seeds).size === FEEL_DEAL_SIZE && rows[level].every((w, i) => w.seed === seeds[i]), `${level}: ${FEEL_DEAL_SIZE} different seeds, each with its run`);
    let full = 0, answers = 0;
    for (const [i, w] of rows[level].entries()) {
      const { result, state, claimed } = inkPluckThroughServer(w.seed, level, unpackEvents(w.log));
      const parts = inkPluckParts(state).map((p) => p.points);
      if (result.score === 200 && claimed === 200 && !result.flagged && parts.join() === "60,54,55,31") full++;
      else ok(false, `${level} seed ${w.seed}: ${result.score} (${parts.join(" ")})${result.flagged ? " flagged" : ""}`);
      if (i < 6) ok(whole(state), `${level} seed ${w.seed}: a run ends in whole numbers`);
      const course = inkPluckCourse(w.seed, level);
      // The pot narrows from drop to drop; the last one's is as wide as the two bridges ask (six kinds, in one order).
      if (course.map((d) => d.ask).join() === PLUCK_ASKS.join() && course.every((d) => d.ref!.length === (d.ask === "two" ? 2 : 1))) answers++;
    }
    console.log(`  ${level}: ${full} of ${seeds.length} dealt rounds score 200 through the server`);
    ok(full === seeds.length, `${level}: every dealt round scores 200 through the server`);
    ok(answers === seeds.length, `${level}: six drops, in the order they climb`);
  }
  ok(INK_V22_STD.parts.reduce((n, p) => n + p.max, 0) === 200, "the parts sum to exactly 200");
}

/* ================================ 2. Firm ink ================================ */

const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function firm(): void {
  const r = dice(22);
  let landed = 0, most = 0;
  for (const level of LEVELS)
    for (const seed of INK_PLUCK_DEAL[level].slice(0, 20)) {
      const d = inkPluckCourse(seed, level)[0]!;
      // Any straight bridge under the spout, short or right across the screen, dropped on and never touched.
      for (let n = 0; n < 12; n++) {
        const len = 40 + r() * 260, a = (r() - 0.5) * 2, x = d.spoutX + (r() - 0.5) * len * 0.8, y = 230 + r() * 330;
        const ends = [x - (Math.cos(a) * len) / 2, y - (Math.sin(a) * len) / 2, x + (Math.cos(a) * len) / 2, y + (Math.sin(a) * len) / 2].map(Math.round) as [number, number, number, number];
        // (A finger draws on the screen.)
        const br = ends[0] >= 0 && ends[2] <= 390 ? pluckLine(...ends) : null;
        if (!br) continue;
        const path = pluckWay(pluckSpoutCoin(d), { ...d, bucketY: 900, blocks: [] }, [br], 0, 400).path;
        let low = -1e9, up = 0;
        for (const { y: at } of path) {
          low = Math.max(low, at);
          up = Math.max(up, low - at);
        }
        landed++;
        most = Math.max(most, up);
      }
    }
  console.log(`  ${landed} straight bridges, none plucked: the coin never came back up more than ${(most / U).toFixed(2)} px`);
  ok(landed > 600 && most === 0, `a bridge nobody plucks never lifts the coin (${(most / U).toFixed(2)} px)`);
  // Drop 1, drawn by a loose hand: both ends of the proved line anywhere within 10 px.
  for (const level of LEVELS) {
    let pots = 0, tries = 0;
    for (const seed of INK_PLUCK_DEAL[level]) {
      const d = inkPluckCourse(seed, level)[0]!, l = d.ref![0]!;
      for (let n = 0; n < 8; n++) {
        const off = () => Math.round((r() - 0.5) * 20);
        const br = pluckLine(l[0]! + off(), l[1]! + off(), l[2]! + off(), l[3]! + off());
        tries++;
        if (br && pluckWay(pluckSpoutCoin(d), d, [br], 0, 600).end === "pot") pots++;
      }
    }
    const share = Math.round((100 * pots) / tries);
    console.log(`  ${level}: the first drop pots from ${share} % of lines drawn up to 10 px out`);
    ok(share >= 90, `${level}: the first drop is easy (${share} % of loose lines pot)`);
  }
}

/* ================================ 3. The pluck, the ink and the ways round ================================ */

function pluck(): void {
  for (const level of LEVELS) {
    const rules = INK_PLUCK_LEVELS[level];
    for (let off = -rules.win; off <= rules.win; off++) ok(pluckShare(rules.win, off) === 1024, `${level}: let go ${off} ticks off, the whole throw`);
    for (const way of [-1, 1]) for (let off = rules.win; off < 60; off++) ok(pluckShare(rules.win, way * (off + 1)) <= pluckShare(rules.win, way * off), `${level}: further off never throws harder (${way * off})`);
    ok(pluckShare(rules.win, -60) === 0 && pluckShare(rules.win, 60) === INK_PLUCK.lateFloor, `${level}: far too early is nothing, far too late a nudge`);
    ok(pluckCredit(rules, 0) === 1000 && pluckCredit(rules, rules.perfect) === 1000 && pluckCredit(rules, -40) === 0 && pluckCredit(rules, 40) === 0, `${level}: a pluck on the landing pays in full, a wild one nothing`);
    ok(pluckInkCredit(rules, 100, 100) === 1000 && pluckInkCredit(rules, 101, 100) < 1000 && pluckInkCredit(rules, rules.inkZero, 100) === 0, `${level}: ink pays in full at its target and falls to nothing at ${rules.inkZero} %`);
    ok(rules.potW.length === INK_PLUCK_DROPS && rules.potW.slice(0, 5).every((w, i, all) => i === 0 || w <= all[i - 1]!), `${level}: the pots only narrow over the first five drops`);
    if (level !== "easy") {
      const easier = INK_PLUCK_LEVELS[LEVELS[LEVELS.indexOf(level) - 1]!];
      ok(rules.win < easier.win && rules.inkPct < easier.inkPct && rules.see < easier.see && rules.potW.every((w, i) => w <= easier.potW[i]!), `${level}: every setting is as hard as the level before it or harder`);
    }
    // The builder left out every seed with a cheap way round; a few of each level are searched again here.
    for (const seed of INK_PLUCK_DEAL[level].slice(0, 5)) {
      const ways = inkPluckCourse(seed, level).slice(1).map((d) => cheapestRound(d, INK_PLUCK_TRIES));
      ok(ways.every((w) => w.roll >= INK_PLUCK_LEAST && w.one === Infinity), `${level} seed ${seed}: no drop meant for the pluck rolls in for near its target`);
    }
  }
  const br = pluckLine(100, 400, 250, 400)!;
  const speed = (pull: number) => -pluckThrow(br, pull, 0, 1024).vy;
  for (let pull = 64; pull <= PULL_ONE; pull += 64) ok(speed(pull) >= speed(pull - 64), `a further pull throws harder (${pull})`);
  ok(speed(0) < U && pluckThrow(br, PULL_ONE, 300, 1024).vx * pluckThrow(br, PULL_ONE, -300, 1024).vx < 0, "no pull, no throw; the lean aims it either way");
}

/* ================================ 4. The hand ================================ */

function hand(): void {
  const g = inkBridgeGameFor(INK_REV_PLUCK, "normal"), seed = INK_PLUCK_DEAL.normal[0]!;
  const [x0, y0, x1, y1] = g.init(seed).list[0]!.ref![0] as unknown as [number, number, number, number];
  const h = new InkPluckHand();
  let s = g.init(seed);
  const log: { k: number; t: number }[] = [];
  const tick = () => {
    const e = h.next(s.dropping ? "drop" : s.pluck!.cheer > 0 || s.ended ? "wait" : "draw");
    if (e) log.push({ k: e.k, t: s.tick + 1 });
    s = g.step(s, e ? { t: s.tick + 1, d: 0, ...e } : null);
  };
  for (let i = 0; i < 20; i++) tick();
  // A fast finger: three places a tick, each between whole px.
  ok(h.pointer("down", x0 + 0.24, y0 + 0.26, 0, 730)?.k === INK_INPUT_PEN, "a touch on the sky starts a line");
  let worst = 0;
  for (let i = 1; i <= 30; i++) {
    const at = [x0 + 0.24 + ((x1 - x0) * i) / 30, y0 + 0.26 + ((y1 - y0) * i) / 30] as const;
    h.pointer("move", at[0], at[1], i * 5, 730);
    if (i % 3) continue;
    tick();
    tick();
    const raw = s.pluck!.raw;
    worst = Math.max(worst, Math.hypot(raw[raw.length - 2]! / U - at[0], raw[raw.length - 1]! / U - at[1]));
  }
  ok(worst < 0.2, `the line's end is under the finger on the next tick (${worst.toFixed(3)} px off)`);
  h.pointer("up", x1 + 0.24, y1 + 0.26, 160, 730);
  for (let i = 0; i < 4; i++) tick();
  const br = s.pluck!.bridges[0]!;
  ok(s.pluck!.bridges.length === 1 && Math.abs(br.chord / U - Math.hypot(x1 - x0, y1 - y0)) < 1, "lifting sets the line down, as long as it was drawn");
  ok(log.some((e) => e.k === INK_INPUT_LIFT), "the lift is in the log");
  h.press(INK_INPUT_RELEASE);
  tick();
  ok(s.dropping, "Drop drops the coin");
  for (let i = 0; i < 10; i++) tick();
  // The pull, its steady last moment and the lift's own slip.
  ok(h.pointer("down", 300, 500, 1000, 730)?.k === INK_INPUT_GRAB, "a touch while the coin falls takes hold, wherever it is");
  tick();
  const reach = pluckReach(500, 730);
  for (let i = 1; i <= 8; i++) {
    h.pointer("move", 300, 500 + (reach * 0.1 * i) / 8, 1000 + i * 16, 730);
    tick();
  }
  ok(Math.abs(s.pluck!.hold!.pull - 102) <= 2, `a tenth of the reach is a tenth of a pull (${s.pluck!.hold!.pull} of 1024)`);
  ok(br.most < 512, "the first drop’s short bridge has less than half a pull in it");
  h.pointer("move", 300, 500 + reach * 0.1, 1200, 730);
  tick();
  h.pointer("move", 302, 500 + reach * 0.1 - 6, 1236, 730);
  h.pointer("up", 302, 500 + reach * 0.1 - 7, 1240, 730);
  const before = log.length, now = s.tick;
  tick();
  ok(log.length === before + 1 && log.at(-1)!.k === INK_INPUT_LET && log.at(-1)!.t === now + 1, "letting go is the very next event");
  ok(s.pluck!.hold === null || s.pluck!.hold === undefined, "and the bridge is let go on that tick");
  ok(Math.abs((s.pluck!.let?.pull ?? 0) - 102) <= 2, `the slip of a lifting thumb is no aim (${s.pluck!.let?.pull})`);
  ok(pluckReach(700, 730) === 70 && pluckReach(200, 730) === 130, "a touch low on the screen needs a shorter pull, never under 70 px");
  h.pointer("down", 200, 400, 2000, 730);
  h.pointer("move", 200, 480, 2016, 730);
  h.cancel();
  const left = [h.next("drop"), h.next("drop"), h.next("drop"), h.next("drop")].filter(Boolean);
  ok(left.at(-1)?.k === INK_INPUT_LET && left.at(-1)?.a === 0 && left.some((e) => e!.k === INK_INPUT_PULL || e!.k === INK_INPUT_GRAB), "a touch taken away lets the bridge down unplucked");
}

/* ================================ 5. Three players ================================ */

const ROUNDS = 24;
function players(levels: readonly Level[]): void {
  for (const level of levels) {
    const at = {} as Record<InkWho, number>;
    for (const who of ["beginner", "good", "master"] as const) {
      const runs = INK_PLUCK_DEAL[level].slice(0, ROUNDS).map((seed, n) => playInkPluck(seed, level, who, n + 1));
      at[who] = median(runs.map((p) => p.score));
      const coins = runs.reduce((n, p) => n + p.coins, 0) / runs.length;
      console.log(`  ${level} ${who}: ${at[who]} (${coins.toFixed(1)} coins) over ${ROUNDS} dealt rounds`);
      if (who === "beginner" && level !== "expert" && level !== "hard") ok(coins >= 4 && coins <= 5.4, `${level}: a beginner usually pots four or five (${coins.toFixed(1)})`);
      // Joe's bands for Normal (1 Jan 2027).
      if (level === "normal") {
        const [lo, hi] = { beginner: [80, 110], good: [140, 165], master: [185, 200] }[who] as [number, number];
        // Half the deal's rounds would move a median a point or two; ink-pluck-players.ts plays all of them.
        ok(at[who] >= lo - 3 && at[who] <= hi + 3, `normal: a ${who} lands at ${lo} to ${hi} (${at[who]})`);
      }
    }
    ok(at.good - at.beginner >= 25 && at.master - at.good >= 12, `${level}: a wide gap between the three (${at.beginner}, ${at.good}, ${at.master})`);
  }
}

/* ================================ 6. What rooms deal, and every older round ================================ */

function live(): void {
  for (const level of LEVELS) {
    const opts = level === "normal" ? undefined : { level };
    for (let n = 0; n < 12; n++) {
      const p = withSeededRandom(500 + n, () => generatePuzzle("inkbridge", opts as never)) as unknown as { seed: number; inkRev: number; timeLimitMs: number };
      ok(p.inkRev === INK_REV_PLUCK && INK_PLUCK_DEAL[level].includes(p.seed) && p.timeLimitMs === 78_000, `${level}: rooms deal inkRev 22 on a proved seed, 75 s and its slack`);
    }
    if (level !== "normal") ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[level as "easy"]?.settings) === JSON.stringify(INK_PLUCK_LEVELS[level]), `${level}: gameLevels.ts mirrors INK_PLUCK_LEVELS`);
  }
  ok(LIVE_BANDS.inkbridge?.rev === INK_REV_PLUCK && LIVE_BANDS.inkbridge.std === INK_V22_STD, "LIVE_BANDS lists inkRev 22 and its parts");
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.inkbridge);
  ok(INK_V22_STD.parts.every((p) => help.includes(p.label)) && /Let go/.test(help) && !/anchor|bounce/i.test(help), "the help tells the pluck's rules and every part, and nothing of flexible ink");
}
function legacy(share: number, of: number): void {
  const was = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/ink-pluck-legacy.json.gz")).toString()) as InkOld;
  if (share === 0) {
    const deals = inkOldDeals(["inkPrePluck"]);
    for (const [k, v] of Object.entries(was.deals)) ok(deals[k] === v, `${k}: deals the rounds it dealt before inkRev 22`);
    ok(Object.keys(deals).length === Object.keys(was.deals).length, "every older era is compared");
    ok(INK_OLD_REVS.every((rev) => was.runs.some((r) => r.rev === rev)), "a run on every older stamp");
  }
  let n = 0;
  for (const r of was.runs) {
    if (r.rev % of !== share) continue;
    const now = legacyRun("inkbridge", r.rev, r.level, r.seed, r.kind, decodeInputEvents(r.raw.split("|")[2]!));
    n++;
    ok(now.raw === r.raw && now.score === r.score && now.flagged === r.flagged && now.end === r.end, `inkRev ${r.rev} ${r.level} seed ${r.seed} (${r.kind}): the same run, score ${r.score} and final state (now ${now.score})`);
  }
  console.log(`  ${n} runs on older stamps replay as recorded`);
}

const JOBS: (() => void)[] = [
  () => deal(["easy", "normal"]),
  () => deal(["hard", "expert"]),
  () => (firm(), pluck(), hand()),
  () => players(["easy", "normal", "hard", "expert"]),
  () => (live(), legacy(0, 3)),
  () => legacy(1, 3),
  () => legacy(2, 3),
];
const PART = /^--part=(\d+)\/(\d+)$/.exec(process.argv[2] ?? "");
for (const [i, job] of JOBS.entries()) {
  if (PART && i % Number(PART[2]) !== Number(PART[1]) - 1) continue;
  const t = performance.now();
  job();
  console.log(`  (job ${i + 1}: ${((performance.now() - t) / 1000).toFixed(1)} s)`);
}
if (failures.length) {
  for (const f of failures.slice(0, 40)) console.error(`FAIL ${f}`);
  console.error(`ink-pluck-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS ink-pluck-check: ${checks} checks`);

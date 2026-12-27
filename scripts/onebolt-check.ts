/**
 * One Bolt (boltRev 1, 27 Dec 2026; docs/arcade-standard/onebolt.md).
 *
 *  1. Every dealt seed is proved to exactly 200 through the phone's encode and the server replay: a sample of each
 *     level's 120, all of them with CHECKS_FULL=1 (`bun scripts/dec27-deal.ts onebolt --check` rebuilds the lists).
 *  2. The same log replays to the same state; an unknown stamp, a broken log and an empty one never score.
 *  3. The sim holds whole numbers only, and the bolt never leaves the hall.
 *  4. The halls: the level's robots, nothing touching, every dome with a glass side the bolt can reach.
 *  5. The levels raise the skill: what each adds, and the scripted players' order on every level.
 *  6. The rules: a steered bolt bounces off glass, a strike cracks it, steel never gives; hitting a robot recharges.
 */
import { icos, isin } from "../src/lib/arcade/trig";
import {
  OB_BOLT_R, OB_BOTTOM, OB_CHARGE, OB_DOME_R, OB_EV, OB_LEFT, OB_POST_R, OB_RIGHT, OB_START_X, OB_START_Y, OB_TOP, OB_BOT_R, OB_UP, ONEBOLT_LEVELS, obBotX, oneboltAdvance, oneboltGameFor, oneboltHalls, oneboltInit, oneboltStep, type ObBot, type ObState,
} from "../src/lib/arcade/onebolt";
import { ONEBOLT_DEALS, oneboltDealSeed } from "../src/lib/duel/oneboltDeal.server";
import { replayOneboltRun } from "../src/lib/duel/onebolt";
import { playAs, proveRun } from "./onebolt-lib";

/** The sim's units in a pixel. */
const P = 256;
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const FULL = process.env["CHECKS_FULL"] === "1";
const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.trunc(xs.length / 2)]!;

/* 1 and 2 */
for (const level of LEVELS) {
  const list = ONEBOLT_DEALS[level];
  ok(list.length === 120 && new Set(list).size === 120, `${level}: 120 different seeds`);
  ok(list.includes(oneboltDealSeed(123456789, level)) && oneboltDealSeed(7, level) === oneboltDealSeed(7, level), `${level}: a room deals a proved seed, the same for everyone`);
  let proved = 0;
  const step = FULL ? 1 : 15;
  for (let i = 0; i < list.length; i += step) {
    const run = proveRun(list[i]!, level);
    ok(run?.result.flagged === false && run.result.score === 200, `${level} seed ${list[i]}: 200 through the server replay (got ${run?.result.score})`);
    proved++;
    if (i || !run) continue;
    const again = replayOneboltRun(list[i]!, run.raw, level);
    ok(JSON.stringify(again.state) === JSON.stringify(run.result.state), `${level}: the same log replays to the same state`);
    ok(replayOneboltRun(list[i]!, run.raw.slice(0, Math.trunc(run.raw.length / 2)), level).score < 200, `${level}: half a log never scores 200`);
    ok(replayOneboltRun(list[1]!, run.raw, level).score < 200, `${level}: another deal's log never scores 200`);
  }
  console.log(`  ${level}: ${proved} of ${list.length} dealt seeds proved to 200`);
}
ok(replayOneboltRun(ONEBOLT_DEALS.normal[0]!, "", "normal").score === 0, "an empty answer scores 0");

/* 3. Whole numbers, inside the hall. */
const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
for (const level of LEVELS) {
  const log: Parameters<typeof oneboltAdvance>[1][] = [];
  playAs("good", 41, level, 3, log as never);
  const at = new Map(log.map((e) => [e!.t, e]));
  let s = oneboltGameFor(level).init(41);
  let inside = true;
  let ints = true;
  while (!s.ended) {
    s = oneboltStep(s, at.get(s.tick) ?? null);
    if (s.x < (OB_LEFT + OB_BOLT_R - 1) * P || s.x > (OB_RIGHT - OB_BOLT_R + 1) * P || s.y < (OB_TOP + OB_BOLT_R - 1) * P || s.y > (OB_BOTTOM - OB_BOLT_R + 1) * P) inside = false;
    if (s.tick % 20 === 0 && !whole(s)) ints = false;
  }
  ok(inside, `${level}: the bolt never leaves the hall`);
  ok(ints, `${level}: the state holds whole numbers only`);
}

/* 4. The halls. */
for (const level of LEVELS) {
  const lv = ONEBOLT_LEVELS[level];
  for (const seed of ONEBOLT_DEALS[level].slice(0, FULL ? 120 : 40)) {
    const halls = oneboltHalls(seed, level);
    ok(halls.map((h) => h.bots.length).join() === lv.halls.join(), `${level} ${seed}: the level's robots in every hall`);
    ok(halls.every((h) => h.bots.filter((b) => b.dome).length <= lv.domes && h.posts.length <= lv.posts), `${level} ${seed}: no more domes or posts than the level has`);
    ok(halls.at(-1)!.bots.some((b) => b.dome) , `${level} ${seed}: the last hall has a dome`);
    ok(halls.every((h) => h.bots.every((b) => !b.dome || (b.steel >= 0) === lv.steel)), `${level} ${seed}: domes are half steel on Hard and Expert only`);
    let apart = true;
    let fits = true;
    for (const h of halls) {
      // Every patrol checked over a whole beat, sampled.
      for (let t = 0; t < 900; t += 30) {
        const rounds = [...h.bots.map((b) => ({ x: obBotX(b, t) / P, y: b.y, r: b.dome ? OB_DOME_R : OB_BOT_R })), ...h.posts.map((p) => ({ x: p.x, y: p.y, r: OB_POST_R }))];
        for (let i = 0; i < rounds.length; i++) {
          const a = rounds[i]!;
          if (a.x - a.r < OB_LEFT || a.x + a.r > OB_RIGHT || a.y - a.r < OB_TOP || a.y + a.r > OB_BOTTOM) fits = false;
          for (let j = 0; j < i; j++) if (Math.hypot(a.x - rounds[j]!.x, a.y - rounds[j]!.y) < a.r + rounds[j]!.r) apart = false;
        }
      }
    }
    ok(apart, `${level} ${seed}: nothing in a hall ever overlaps`);
    ok(fits, `${level} ${seed}: everything stays inside the walls`);
  }
}

/* 5. The levels. */
const L = LEVELS.map((l) => ONEBOLT_LEVELS[l]);
const sums = L.map((l) => l.halls.reduce((a, b) => a + b, 0));
ok(sums.every((n, i) => !i || n > sums[i - 1]!), `more robots each level (${sums.join(", ")})`);
ok(L[1]!.speed === L[2]!.speed && L[2]!.speed === L[3]!.speed && L[1]!.turn === L[3]!.turn, "Normal, Hard and Expert fly the bolt at the same speed and turn: the levels add skills, not pace");
ok(L.map((l) => l.aim).every((a, i) => !i || a < L[i - 1]!.aim || a === 0), "the aim line shortens, then goes");
ok(!L[1]!.steel && L[2]!.steel && L[2]!.steelTurn === 0 && L[3]!.steelTurn > 0, "steel on Hard, turning steel on Expert");
// Easy may be mastered by a good player (both at 200); the harder levels keep room above one.
for (const level of LEVELS) {
  const n = FULL ? 40 : 16;
  const m = (hands: "masher" | "beginner" | "good" | "great") => median(ONEBOLT_DEALS[level].slice(0, n).map((seed, i) => oneboltGameFor(level).score(playAs(hands, seed, level, i + 1))));
  const [masher, beginner, good, great] = [m("masher"), m("beginner"), m("good"), m("great")];
  ok(masher <= 20 && masher < beginner && beginner < good && (level === "easy" ? good <= great : good < great), `${level}: masher ${masher}, beginner ${beginner}, good ${good}, great ${great} in that order, a masher at most 20`);
  console.log(`  ${level}: scripted medians masher ${masher}, beginner ${beginner}, good ${good}, great ${great}`);
}

/* 6. The rules, on one built hall: a robot straight ahead, 200 px up. */
const flyAt = (bot: Partial<ObBot>, strike: boolean): ObState => {
  const s = oneboltInit(1, "normal");
  const base = oneboltHalls(1, "normal")[0]!.bots[0]!;
  const target = { ...base, x: OB_START_X, y: OB_START_Y - 200, amp: 0, ...bot };
  s.halls = [{ bots: [target, { ...target, x: 40, y: 60, dome: false }], posts: [] }];
  oneboltAdvance(s, { t: 0, k: 1, a: OB_UP / 64, b: 1 });
  if (strike) oneboltAdvance(s, { t: 1, k: 1, a: 0, b: 0 });
  for (let i = 0; i < 200 && !s.ev.some((e) => ([OB_EV.zap, OB_EV.crack, OB_EV.glass, OB_EV.steel] as number[]).includes(e.k)); i++) oneboltAdvance(s, null);
  return s;
};
const first = (s: ObState) => s.ev.find((e) => ([OB_EV.zap, OB_EV.crack, OB_EV.glass, OB_EV.steel] as number[]).includes(e.k))?.k;
const plain = flyAt({ dome: false }, false);
ok(first(plain) === OB_EV.zap && plain.charge > OB_CHARGE - 2000, "a steered bolt wires a bare robot, and the hit recharges it");
const glass = flyAt({ dome: true, steel: -1, turn: 0 }, false);
ok(first(glass) === OB_EV.glass && glass.wired.length === 0, "a steered bolt bounces off a glass dome");
ok(first(flyAt({ dome: true, steel: -1, turn: 0 }, true)) === OB_EV.crack, "a strike cracks a glass dome");
ok(first(flyAt({ dome: true, steel: 16384, turn: 0 }, true)) === OB_EV.steel, "a strike never cracks the steel half (steel facing the bolt)");
ok(first(flyAt({ dome: true, steel: 49152, turn: 0 }, true)) === OB_EV.crack, "the same dome turned round cracks from its glass half");
ok(icos(0) === 16384 && isin(16384) === 16384, "the angles' unit");

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`  - ${f}`);
  console.log(`FAIL onebolt-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS onebolt-check: ${checks} checks`);

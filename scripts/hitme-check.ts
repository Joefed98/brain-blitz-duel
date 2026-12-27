/**
 * Hit Me (hitRev 1, 27 Dec 2026; docs/arcade-standard/hitme.md).
 *
 *  1. Every dealt seed is proved to exactly 200 through the phone's encode and the server replay: a sample of each
 *     level's 120, all of them with CHECKS_FULL=1 (`bun scripts/dec27-deal.ts hitme --check` rebuilds the lists).
 *  2. The same log replays to the same state; a broken, borrowed or empty log never scores 200.
 *  3. The sim holds whole numbers only.
 *  4. The deals: whole 52-card packs, no two ships ever overlapping in a lane, every ship landed before the buzzer.
 *  5. The levels raise the skill: what each adds, and the scripted players' order on every level.
 *  6. The rules: hand totals, what each total fires, 21 through everything, shields, busts and jams.
 *  7. The lazy play Codex's review found (fire everything at 12; dump cards into quiet lanes) never scores well.
 *  8. The controls: a flick's lane from the way it points, a tap is not a flick.
 */
import {
  HITME_LEVELS, HM_EV, HM_JAM, HM_LANES, HM_LINE, HM_PACKS, HM_RUN_TICKS, HM_SWING_FROM, HM_TOP, hitmeAdvance, hitmeDeal, hitmeGameFor, hitmeInit, hitmeStdParts, hitmeStep, hmLaneAt, hmPower, hmTotal, type HmShip, type HmState,
} from "../src/lib/arcade/hitme";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
import { HITME_DEALS, hitmeDealSeed } from "../src/lib/duel/hitmeDeal.server";
import { replayHitmeRun } from "../src/lib/duel/hitme";
import { hitmeFlickLane } from "../src/puzzles/hitme";
import { LAZY, playAs, proveRun } from "./hitme-lib";

/** The sim's units in a pixel. */
const P = 256;
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};

// Practice only (Joe, 27 Dec 2026).
ok(isPlayable("hitme") && !isDealt("hitme") && !isRanked("hitme"), "Hit Me is in Practice, and never dealt in rooms, the Daily, tournaments or Ranked");
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const FULL = process.env["CHECKS_FULL"] === "1";
const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.trunc(xs.length / 2)]!;

/* 1 and 2 */
for (const level of LEVELS) {
  const list = HITME_DEALS[level];
  ok(list.length === 120 && new Set(list).size === 120, `${level}: 120 different seeds`);
  ok(list.includes(hitmeDealSeed(123456789, level)), `${level}: a room deals a proved seed`);
  let proved = 0;
  for (let i = 0; i < list.length; i += FULL ? 1 : 12) {
    const run = proveRun(list[i]!, level);
    ok(!run.result.flagged && run.result.score === 200, `${level} seed ${list[i]}: 200 through the server replay (got ${run.result.score})`);
    proved++;
    if (i) continue;
    ok(JSON.stringify(replayHitmeRun(list[i]!, run.raw, level).state) === JSON.stringify(run.result.state), `${level}: the same log replays to the same state`);
    ok(replayHitmeRun(list[i]!, run.raw.slice(0, Math.trunc(run.raw.length / 2)), level).score < 200, `${level}: half a log never scores 200`);
    ok(replayHitmeRun(list[1]!, run.raw, level).score < 200, `${level}: another deal's log never scores 200`);
  }
  console.log(`  ${level}: ${proved} of ${list.length} dealt seeds proved to 200`);
}
ok(replayHitmeRun(HITME_DEALS.normal[0]!, "", "normal").score === 0, "an empty answer scores 0");

/* 3. Whole numbers. */
const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
for (const level of LEVELS) {
  const log: NonNullable<Parameters<typeof hitmeAdvance>[1]>[] = [];
  playAs("good", 41, level, 3, log);
  const at = new Map(log.map((e) => [e.t, e]));
  let s = hitmeGameFor(level).init(41);
  let ints = true;
  while (!s.ended) {
    s = hitmeStep(s, at.get(s.tick) ?? null);
    if (s.tick % 20 === 0 && !whole(s)) ints = false;
  }
  ok(ints, `${level}: the state holds whole numbers only`);
}

/* 4. The deals. */
for (const level of LEVELS) {
  const lv = HITME_LEVELS[level];
  for (const seed of HITME_DEALS[level].slice(0, FULL ? 120 : 40)) {
    const d = hitmeDeal(seed, level);
    const packs = Array.from({ length: d.cards.length / 52 }, (_, k) => d.cards.slice(k * 52, k * 52 + 52));
    ok(d.cards.length === HM_PACKS * 52 && packs.every((p) => new Set(p).size === 52), `${level} ${seed}: whole packs, every card once in each`);
    ok(d.ships.length === lv.ships && d.ships.every((s) => s.lane >= 0 && s.lane < HM_LANES && Math.abs(s.to - s.lane) <= (lv.swing ? 1 : 0)), `${level} ${seed}: the level's ships, in its lanes`);
    ok(d.ships.every((s) => lv.shield > 0 || !s.shield), `${level} ${seed}: shields on Hard and Expert only`);
    // Left alone, a whole round: does any pair in a lane touch, and does the last land before the buzzer?
    const s = { ...hitmeInit(seed, level), lives: 999 } as HmState;
    let apart = true;
    while (!s.ended && s.tick < HM_RUN_TICKS + 10) {
      hitmeAdvance(s, null);
      if (s.tick % 5) continue;
      for (let lane = 0; lane < HM_LANES; lane++) {
        const ys = d.ships.flatMap((ship, i) => (s.hp[i]! > 0 && ship.at <= s.tick + s.skip && hmLaneAt(ship, s.y[i]! / P) === lane ? [s.y[i]! / P] : [])).sort((a, b) => a - b);
        for (let i = 1; i < ys.length; i++) if (ys[i]! - ys[i - 1]! < 48) apart = false;
      }
    }
    ok(apart, `${level} ${seed}: no two ships overlap in a lane`);
    ok(s.ended === 1 && s.endTick < HM_RUN_TICKS, `${level} ${seed}: every ship is down the sky before the buzzer`);
  }
}

/* 5. The levels. */
const L = LEVELS.map((l) => HITME_LEVELS[l]);
ok(L.every((l, i) => !i || (l.ships > L[i - 1]!.ships && l.goal > L[i - 1]!.goal)), "more ships, and more of them for the 21s, each level");
ok(L[0]!.ahead > L[1]!.ahead && L[0]!.warn && !L[1]!.warn, "Easy sees two cards on and warns of a bust; the others see one and don't");
ok(!L[1]!.shield && L[2]!.shield > 0 && !L[2]!.swing && L[3]!.swing > 0, "shields on Hard, swinging ships on Expert");
for (const level of LEVELS) {
  const n = FULL ? 40 : 16;
  const m = (hands: "masher" | "beginner" | "good" | "great") => median(HITME_DEALS[level].slice(0, n).map((seed, i) => hitmeGameFor(level).score(playAs(hands, seed, level, i + 1))));
  const [masher, beginner, good, great] = [m("masher"), m("beginner"), m("good"), m("great")];
  ok(masher < beginner && beginner < good && good < great, `${level}: masher ${masher}, beginner ${beginner}, good ${good}, great ${great} in that order`);
  console.log(`  ${level}: scripted medians masher ${masher}, beginner ${beginner}, good ${good}, great ${great}`);
}

/* 6. The rules. Cards by rank: the app's own card numbers, found by what they count for. */
const pack = hitmeDeal(1, "normal").cards.slice(0, 52);
const worth = (n: number) => pack.find((c) => hmTotal([c]) === n)!;
const ace = worth(11);
ok(hmTotal([ace, worth(10)]) === 21 && hmTotal([ace, ace]) === 12 && hmTotal([ace, worth(9), worth(5)]) === 15 && hmTotal([worth(10), worth(10), worth(2)]) === 22, "totals: an ace is 11 until that would go over, then 1");
ok([11, 12, 16, 17, 19, 20, 21].map(hmPower).join() === "0,1,1,2,2,3,3", "12 to 16 fires one hit, 17 to 19 two, 20 three, 11 nothing");
const ship = (lane: number, hp: number, shield = false): HmShip => ({ lane, to: lane, hp, shield, at: 0, v: 1 });
/** A sky set by hand: ships from the nearest down, the cards to come. */
const sky = (ships: HmShip[], cards: number[]): HmState => {
  const s = hitmeInit(1, "normal");
  return { ...s, ships, cards, y: ships.map((_, i) => (HM_LINE - 80 - i * 90) * P), hp: ships.map((x) => x.hp), sh: ships.map((x) => (x.shield ? 1 : 0)) };
};
const play = (s: HmState, moves: [lane: number, fire?: 1][]) => {
  for (const [lane, b] of moves) {
    hitmeAdvance(s, { t: s.tick, k: 1, a: lane, b: b ?? 0 });
    for (let i = 0; i < 9; i++) hitmeAdvance(s, null);
  }
  return s;
};
const ten = worth(10);
{
  const s = play(sky([ship(0, 3, true), ship(0, 3), ship(0, 2)], [ten, worth(5), worth(6), ten]), [[0], [0], [0]]);
  ok(s.killed === 3 && s.by21 === 3 && s.goals === 1 && s.naturals === 0, "a 21 goes through every ship in its lane, shields and all, and each of them counts");
}
{
  // Five through one 21 against one through one: five times the credit.
  const points = (n: number) => {
    const s = play(sky(Array.from({ length: n + 1 }, (_, i) => ship(i < n ? 0 : 1, 1)), [ten, worth(5), worth(6), ten]), [[0], [0], [0]]);
    return { by21: s.by21, points: hitmeStdParts(s)!.find((p) => p.key === "goals")!.points };
  };
  const [one, five] = [points(1), points(5)];
  ok(one.by21 === 1 && five.by21 === 5 && five.points >= one.points * 5, `a 21 through five ships pays five times one through one (${five.points} and ${one.points})`);
}
{
  // The shoe runs out: no card is dealt, a loaded gun can still fire, then the ships left come down at once.
  const s = play(sky([ship(0, 1), ship(1, 1), ship(2, 1)], [ten, worth(5)]), [[0], [0]]);
  const at = s.at;
  play(s, [[1]]);
  ok(s.at === at && at === 2 && s.hands[1]!.length === 0 && s.ended === 0, "past the last card nothing is dealt, and the round goes on while a loaded gun can fire");
  play(s, [[0, 1]]);
  ok(s.killed === 1 && s.landed === 2 && s.lives === 1 && s.ended === 1, "with the last gun fired the ships left land at once, and a life left still clears the sky");
  const lost = play(sky([ship(0, 1), ship(1, 1), ship(2, 1), ship(3, 1)], [worth(5)]), [[0]]);
  ok(lost.ended === 2 && lost.landed === 3 && lost.tick < 20, "with no card and no gun left, three ships more end the round there and then");
}
{
  const s = play(sky([ship(0, 3, true)], [ten, ten, ten]), [[0], [0], [0, 1]]);
  ok(s.killed === 0 && s.sh[0] === 1 && s.early === 1, "a 20 never breaks a shield");
}
{
  const s = play(sky([ship(0, 3), ship(0, 1)], [ten, worth(7), ten]), [[0], [0], [0, 1]]);
  ok(s.killed === 0 && s.hp[0] === 1, "a 17 does two hits to the nearest ship");
}
{
  const s = play(sky([ship(1, 1), ship(2, 1), ship(3, 1, true), ship(0, 1)], [ace, ten, ten]), [[0], [0]]);
  ok(s.naturals === 1 && s.killed === 3 && s.by21 === 3 && s.sh[2] === 0, "a two-card 21 fires every gun: one hit in each other lane, and it takes a shield off");
}
{
  const s = play(sky([ship(0, 1)], [ten, ten, ten, ten]), [[0], [0], [0]]);
  ok(s.busts === 1 && s.jam[0]! > HM_JAM - 20 && s.hands[0]!.length === 0, "over 21 jams the gun and loses the hand");
  const before = s.at;
  play(s, [[0]]);
  ok(s.at === before && s.ev.some((e) => e.k === HM_EV.refuse), "a jammed gun takes no card, and the card is kept");
}
{
  const s = play(sky([ship(0, 1)], [worth(5), worth(6), ten]), [[0], [0], [0, 1]]);
  ok(s.killed === 0 && s.hands[0]!.length === 2, "eleven cannot fire, and the hand is kept");
}
{
  const swing: HmShip = { ...ship(1, 1), to: 2 };
  ok(hmLaneAt(swing, HM_TOP) === 1 && hmLaneAt(swing, HM_SWING_FROM - 1) === 1 && hmLaneAt(swing, HM_LINE) === 2, "a swinging ship starts in one lane and lands in the next");
}

/* 7. Lazy play: under the good hand by a clear way on every level, and never near a win's 150. */
for (const level of LEVELS) {
  const seeds = HITME_DEALS[level].slice(0, FULL ? 120 : 30);
  const good = median(seeds.map((seed, i) => hitmeGameFor(level).score(playAs("good", seed, level, i + 1))));
  for (const [name, lazy] of Object.entries(LAZY)) {
    const runs = seeds.map((seed) => lazy(seed, level));
    const m = median(runs.map((s) => hitmeGameFor(level).score(s)));
    ok(m <= 135 && m <= good - 40, `${level}: a player who ${name} scores a median of ${m}, at most 135 and 40 under a good hand's ${good}`);
    ok(runs.every((s) => s.at <= s.cards.length), `${level}: nobody is dealt a card past the last one (${name})`);
    console.log(`  ${level}: ${name}: median ${m}, best ${Math.max(...runs.map((s) => hitmeGameFor(level).score(s)))}`);
  }
}

/* 8. The controls. */
const from = { x: 195, y: 640 };
const lanes = [40, 145, 245, 350].map((x) => hitmeFlickLane(from, { x, y: 500 }));
ok(lanes.join() === "0,1,2,3", `a flick at each gun goes to that gun (${lanes.join()})`);

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`  - ${f}`);
  console.log(`FAIL hitme-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS hitme-check: ${checks} checks`);

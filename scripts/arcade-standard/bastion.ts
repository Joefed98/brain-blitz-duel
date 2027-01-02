/**
 * arcade-standard-check's entry for `bastion` (Iron Wall, the tank-defence shooter, Action; born on the standard at
 * bastionRev 2, bastionRev 3 added the drones; dealt at bastionRev 4 since the levels, 15 Nov 2026;
 * docs/arcade-standard/bastion.md). Perfect runs are the oracle's (scripts/bastion-oracle.ts) through the server's replay
 * on tuning and fresh seeds at Normal, the level rooms deal (bastion-levels-check proves every level on 260 seeds); the
 * core is hit points destroyed on a straight line, full at the level's own total (Normal's 57); the original (unstamped)
 * Bastion's state has no standard parts.
 *
 * Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Expert): the entry follows the dealt stamp,
 * bastionRev 4 at Normal (rev 3, now Expert, is the stamp before; its rules stay proved in bastion-check).
 * Changed with Joe's approval, 26 Nov 2026 (D5's ladder): the entry follows bastionRev 5 at Normal, bastionRev 4's Normal
 * game with Weak spots full at 28 hits (rev 4 is the stamp before; every level's lines are BT5_LEVELS, proved in
 * bastion-ladder-check).
 * 22 Dec 2026 (the agreed gameplay changes): the entry follows bastionRev 8, River Valley; bastionRev 7's proofs stay in
 * `extra`.
 */
import { BASTION_REV_ARMOUR, BASTION_REV_PARTS } from "../../src/lib/arcade/bastionValley";
import { BASTION_STD_SPEC_V10 } from "../../src/lib/arcade/bastionValley";
import { feelPerfect } from "../feel-standard";
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  bastionStdParts,
  bastionTankCheckpoint,
  bastionTankGameFor,
  bastionTotalHp,
  BASTION_LADDER_LEVELS, // Changed with Joe's approval, 26 Nov 2026
  BASTION_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026
  BASTION_REV_LEVELS,
  BASTION_REV_BIG, // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  BASTION_STD_SPEC_V7, // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  BASTION_STD_SPEC_V5, // Changed with Joe's approval, 26 Nov 2026
  BT2_CHECKPOINT_INTERVAL,
  BT2_INPUT_AIM,
  BT2_INPUT_RANGES,
  BT5_LEVELS, // Changed with Joe's approval, 26 Nov 2026
  type BastionLadderLevel, // Changed with Joe's approval, 26 Nov 2026
  type BastionTankState,
} from "../../src/lib/arcade/bastionTank";
import { bastionGame } from "../../src/lib/arcade/bastion";
import { bastionValleyGames, valleyArmour, valleyCheckpoint, valleyParts, BASTION_REV_VALLEY, BASTION_STD_SPEC_V8, VALLEY_CHECKPOINT_INTERVAL, type ValleyState } from "../../src/lib/arcade/bastionValley";
import { encodeBastionTankRun, encodeBastionValleyRun, replayBastionTankRun, replayBastionValleyRun } from "../../src/lib/duel/bastion";
import { BASTION_V8_DEAL } from "../../src/lib/duel/bastionDealV8.server";
import { bastionOracleRun, bastionPlayLog } from "../bastion-oracle";
import { PROOF_HANDS, valleyRun } from "../bastion-valley-oracle";
import type { StdEntry, StdRun } from "./entry";

const game = bastionTankGameFor(BASTION_REV_BIG, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
const NORMAL_HP = bastionTotalHp(BASTION_REV_BIG, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)

function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: BastionLadderLevel = "normal"): StdRun { // Changed with Joe's approval, 26 Nov 2026
  const g = bastionTankGameFor(BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  const s = bastionPlayLog(seed, events, BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  for (let r = g.init(seed); !g.isOver(r); ) {
    r = g.step(r, at.get(r.tick + 1) ?? null);
    if (r.tick % BT2_CHECKPOINT_INTERVAL === 0) checkpoints.push(bastionTankCheckpoint(r));
  }
  const raw = encodeBastionTankRun({ seed, claimedScore: g.score(s), events, endTick: s.tick, checkpoints });
  const r = replayBastionTankRun(seed, raw, BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  return { label, score: r.score, parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(r.parts.map((p) => [p.key, p.max])) };
}

const base = (over: Partial<BastionTankState>, level: BastionLadderLevel = "normal"): BastionTankState => ({ ...bastionTankGameFor(BASTION_REV_BIG, level).init(4242), acted: 1, ended: 1, base: 0, ...over }); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)

/** bastionRev 8 (22 Dec 2026, River Valley): the dealt stamp's states and replays. */
const valley = bastionValleyGames.normal;
const river = (over: Partial<ValleyState>): ValleyState => ({ ...valley.init(5), tick: 200, acted: 1, ...over });
function riverRun(seed: number, events: ArcadeInputEvent[], label: string, level: BastionLadderLevel = "normal"): StdRun {
  const g = bastionValleyGames[level];
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = g.init(seed);
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % VALLEY_CHECKPOINT_INTERVAL === 0) checkpoints.push(valleyCheckpoint(s));
  }
  const r = replayBastionValleyRun(seed, encodeBastionValleyRun({ seed, claimedScore: g.score(s), events, endTick: s.tick, checkpoints }), level);
  return { label, score: r.score, parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(r.parts.map((p) => [p.key, p.max])) };
}

export const entry: StdEntry = {
  type: "bastion",
  field: "bastionRev",
  rev: BASTION_REV_ARMOUR,
  before: BASTION_REV_PARTS,
  parts: BASTION_STD_SPEC_V10.normal.parts,
  spec: ARCADE_STANDARD.bastion!.spec!,
  liveSpec: true,
  perfect: () => feelPerfect("bastion", BASTION_REV_ARMOUR, "bastion10"),
  played: () => {
    const events: ArcadeInputEvent[] = [];
    recordInput(events, { t: 5, k: BT2_INPUT_AIM, a: 195, b: 400, c: 1, d: 0 }, BT2_INPUT_RANGES);
    return [{ ...riverRun(31, events, "one aim and nothing more"), want: 1 }];
  },
  idle: () => [riverRun(32, [], "no input at all")],
  help: { terms: ["armour", "five waves"] },
  core: { fullAt: valleyArmour("normal", BASTION_REV_ARMOUR), at: (v) => river({ rev: BASTION_REV_ARMOUR, destroyedHp: v }), parts: valleyParts },
  older: () => bastionStdParts(bastionGame.init(5) as unknown as BastionTankState) === null,
  extra(ok) {
    // bastionRev 8: the base's health scores only once all five waves are survived; disables and fast reloads never do.
    const base8 = (over: Partial<ValleyState>) => valleyParts(river(over)).find((x) => x.key === "base")!.points;
    for (const h of [100, 70, 50, 1]) ok(base8({ ended: 1, health: h }) === Math.floor(h / 2) && base8({ health: h }) === 0, `rev 8: base health ${h} → ${Math.floor(h / 2)}, once the waves are survived`);
    ok(base8({ ended: 2, health: 0 }) === 0 && valleyParts(river({ ended: 1, cut: 9, silenced: 9, fast: 20 })).length === 2, "rev 8: a fallen base earns no health points, and disables and fast reloads are no part of the score");
    for (const level of BASTION_LADDER_LEVELS) for (const seed of BASTION_V8_DEAL[level].slice(7, 9)) ok(riverRun(seed, valleyRun(seed, level, PROOF_HANDS).events, "", level).score === 200, `rev 8 ${level}: the proof run on seed ${seed} scores 200 through the server replay`);

    // bastionRev 7, as dealt before: its perfect, played, untouched and straight-line proofs, as they stood.
    for (const seed of [0, 1, 2, 59, 10000, 10199, 123456789]) {
      const r = replayed(seed, bastionOracleRun(seed, BASTION_REV_BIG, "normal"), `the oracle on seed ${seed}`);
      ok(r.score === 200 && BASTION_STD_SPEC_V7.normal.parts.every((q) => r.parts![q.key] === q.max && r.partMaxes![q.key] === q.max), `rev 7: the oracle on seed ${seed} earns every part for 200`);
    }
    const aimed: ArcadeInputEvent[] = [];
    recordInput(aimed, { t: 5, k: BT2_INPUT_AIM, a: 195, b: 400, c: 1, d: 0 }, BT2_INPUT_RANGES);
    ok(replayed(31, aimed, "").score === 1 && replayed(32, [], "").score === 0, "rev 7: one aim and nothing more is 1, no input at all 0");
    for (let v = 0; v <= NORMAL_HP + 2; v++) {
      const parts = bastionStdParts(base({ destroyedHp: v }))!;
      ok(parts[0]!.points === Math.floor((parts[0]!.max * Math.min(v, NORMAL_HP)) / NORMAL_HP) && parts.slice(1).every((q) => q.points === 0), `rev 7: ${v} hit points on the straight line`);
    }
    const p = (s: BastionTankState, k: string) => bastionStdParts(s)!.find((x) => x.key === k)!.points;
    // Normal's Weak spots on a straight line, all of it at 28 hits (BT5_LEVELS.normal.weakFull). // Changed with Joe's approval, 26 Nov 2026
    const weakAt = (w: number) => Math.floor((30 * Math.min(w, 28)) / 28); // Changed with Joe's approval, 26 Nov 2026
    for (let w = 0; w <= 32; w += 4) ok(p(base({ weak: w }), "weak") === weakAt(w), `bastion: ${w} weak-spot hits → ${weakAt(w)}`); // Changed with Joe's approval, 26 Nov 2026
    for (let f = 0; f <= 12; f += 2) ok(p(base({ fast: f }), "fast") === Math.min(20, 2 * f), `bastion: ${f} fast reloads → ${Math.min(20, 2 * f)}`);
    for (let d = 0; d <= 3; d++) ok(p(base({ drones: d }), "drone") === 10 * d, `bastion: ${d} drones → ${10 * d}`);
    for (const level of BASTION_LADDER_LEVELS) { // Changed with Joe's approval, 26 Nov 2026
      const set = BT5_LEVELS[level]; // Changed with Joe's approval, 26 Nov 2026
      const full = set.base; // Changed with Joe's approval, 26 Nov 2026
      const free = set.baseFree; // Changed with Joe's approval, 26 Nov 2026
      const hp = bastionTotalHp(BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
      const b = (over: Partial<BastionTankState>) => base(over, level);
      ok(p(b({ base: full - free }), "base") === 10 && p(b({ base: full - free - 1 }), "base") === 5 && p(b({ base: full - free - 2 }), "base") === 0 && p(b({ base: full, ended: 2 }), "base") === 0, `bastion ${level}: base intact 10 / 5 / 0 with ${free} / ${free + 1} / ${free + 2} hits of ${full}, 0 once it fell`); // Changed with Joe's approval, 26 Nov 2026
      ok(bastionTankGameFor(BASTION_REV_BIG, level).score(b({ destroyedHp: hp, weak: 30, fast: 10, drones: 3, base: full })) === 200, `bastion ${level}: ${hp} HP, 30 weak-spot hits, 10 fast reloads, 3 drones and the base whole → 200`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
      ok(bastionStdParts(b({}))!.reduce((a, x) => a + x.max, 0) === 200, `bastion ${level}: the parts' maximums sum to 200`);
      for (const seed of [0, 10000]) ok(replayed(seed, bastionOracleRun(seed, BASTION_REV_BIG, level), `oracle ${level} ${seed}`, level).score === 200, `bastion ${level}: the oracle on seed ${seed} scores 200 through the server replay`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
    }
  },
};

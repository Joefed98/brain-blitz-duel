/**
 * outpost-crossing-check (22 Dec 2026): Outpost outpostRev 2, The Crossing (docs/gameplay/games/outpost.md Stage 1,
 * docs/arcade-standard/outpost.md "outpostRev 2"; src/lib/arcade/outpostCrossing.ts).
 *
 *  1. The deal: under outpostPreValleys (since outpostRev 3, 2 Jan 2027) rooms deal outpostRev 2 from the proved list at every
 *     level; the pin outpostPreCrossing deals outpostRev 1.
 *  2. The proof: the stored witnesses replay to exactly 200 through the server at a person's pace (every 10th by default,
 *     all at full depth).
 *  3. The levels and the map: waves, enemies and roads by level, two roads that join, Expert's branch that misses the
 *     junction, the socket sets, its own settings, and forecasts that differ between deals.
 *  4. The upgrade paths: Arc's jumps, Lance and Shatter against armour, Glacier's freeze, Cluster's bursts, Skyburst and
 *     flyers; each path beats its alternative on the waves it is for.
 *  5. Calling early: coins every time, a point only on a real overlap and a wave destroyed to the last enemy; four count.
 *  6. The end of a run: a destroyed enemy at the core's edge, two on one tick, the last shell, waves unresolved at 120 s.
 *  7. The comparisons the page asks for, on identical deals: adapting beats one layout, upgrades beat none, specials beat
 *     none, early calls beat none. Timed against immediate specials is printed, not asserted: they score the same
 *     (docs/arcade-standard/outpost.md "What the comparisons found").
 *  8. The intro still is a proved run, and the sim holds only integers.
 *   bun scripts/outpost-crossing-check.ts
 */
import {
  initWith, opCrossingDeal, opDeal, opFrozen, opMapOf, opOrbXY, opStep, outpostGameFor, outpostScore, outpostStdParts, stepWith, OP_ARMOURED, OP_BUILD, OP_FLYER, OP_GRUNT, OP_HEARTS,
  OP_INPUT, OP_LEVELS, OP_RUN_TICKS, OP_SEND, OP_SHIELDED, OP_SPECIAL, OUTPOST_REV, OUTPOST_REV_CROSSING, type OpDeal, type OpLevel, type OpState,
} from "../src/lib/arcade/outpost";
import { crossingLevelSettings, opCrossingParts, opCrossingTally, opEarlyScores, opOverlap, OP_CROSSING_SETS, OP_X, OP_X_LEVELS, OP_X_SEND_COINS, OP_X_STD, OP_X_WEIGHT } from "../src/lib/arcade/outpostCrossing";
import { OP_STILL, OP_STILL_RUN, opStill } from "../src/lib/arcade/outpost.renderer";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { replayOutpostRun } from "../src/lib/duel/outpost";
import { OUTPOST_DEAL_CROSSING } from "../src/lib/duel/outpostDealCrossing.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { FULL_DEPTH } from "./check-depth";
import { checkBank, BANK_LEVELS } from "./strategy-deal-lib";
import { crossingRunString, OUTPOST_CROSSING_BANK } from "./outpost-crossing-deal";
import { branchFight, mean, TRIAL_STYLES, trialScores } from "./outpost-crossing-trials";

let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const json = JSON.stringify;

console.log("1. The deal");
for (const level of BANK_LEVELS)
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("outpost", level === "normal" ? undefined : ({ level } as never)) as unknown as { seed: number; outpostRev: number; level?: string };
    // Changed 2 Jan 2027 (routine consequence of outpostRev 3): outpostRev 2 deals under its pin.
    const two = () => withDealOptions({ pins: ["outpostPreValleys"] }, deal);
    const now = withSeededRandom(2200 + n, two);
    const again = withSeededRandom(2200 + n, two);
    const old = withSeededRandom(2200 + n, () => withDealOptions({ pins: ["outpostPreCrossing"] }, deal));
    ok(now.outpostRev === 2 && OUTPOST_DEAL_CROSSING[level].includes(now.seed), `${level} ${n}: outpostPreValleys deals outpostRev 2 from its proved list`);
    ok(now.level === (level === "normal" ? undefined : level), `${level} ${n}: the level is stamped off Normal only`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.outpostRev === 1, `${level} ${n}: outpostPreCrossing deals outpostRev 1`);
  }

console.log("2. The proof");
{
  const r = checkBank(OUTPOST_CROSSING_BANK, FULL_DEPTH ? 1 : 10);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed >= 48, `stored runs were replayed (${r.replayed})`);
  console.log(`  ${r.replayed} of ${r.stored} witnesses replayed to exactly 200`);
}

console.log("3. The levels and the map");
{
  const waves = { easy: 6, normal: 8, hard: 10, expert: 12 };
  const kinds = { easy: [0, 1], normal: [0, 1, 2], hard: [0, 1, 2, 3], expert: [0, 1, 2, 3, 4] };
  for (const level of OP_LEVELS) {
    const seen = new Set<number>();
    const sets = new Set<string>();
    const leads = new Set<string>();
    const strips = new Set<string>();
    for (const seed of OUTPOST_DEAL_CROSSING[level]) {
      const d = opCrossingDeal(seed, level);
      const mp = opMapOf(d);
      d.orbs.forEach((o) => seen.add(o.ty));
      sets.add(d.x!.mapKey);
      leads.add(d.x!.leads[0]!);
      strips.add(json(d.strip));
      ok(d.strip.length === waves[level] && d.rules.waves === waves[level], `${level} ${seed}: ${waves[level]} waves`);
      ok(d.x!.roster === d.orbs.reduce((t, o) => t + OP_X_WEIGHT[o.ty]!, 0), `${level} ${seed}: the roster is the orbs' weight`);
      ok(d.strip.every((w, i) => w.every(([ty, n]) => d.orbs.filter((o) => o.wave === i && o.ty === ty).length === n)), `${level} ${seed}: the strip shows each wave's true orbs`);
      ok(d.orbs.every((o) => (o.ty === OP_FLYER) === mp.paths[o.path]!.flown), `${level} ${seed}: only flyers fly`);
      if (level === "easy") ok(d.strip.every((_, i) => new Set(d.orbs.filter((o) => o.wave === i).map((o) => o.path)).size === 1), `easy ${seed}: one road a wave`);
    }
    ok(json([...seen].sort()) === json(kinds[level]), `${level}: enemies ${kinds[level].join(", ")} (got ${[...seen].sort().join(", ")})`);
    ok(sets.size === OP_CROSSING_SETS[level].length, `${level}: every socket set is dealt`);
    ok(leads.size === OP_X_LEVELS[level].leads.length, `${level}: every lead theme is dealt`);
    ok(strips.size >= (level === "easy" ? 50 : 100), `${level}: the waves differ between deals (${strips.size} of ${OUTPOST_DEAL_CROSSING[level].length})`);
    // Changed 2 Jan 2027 (routine consequence of outpostRev 3): the registry mirrors outpostRev 3 (outpost-valleys-check), so
    // outpostRev 2's settings are held to what it dealt.
    if (level !== "normal") ok(json(crossingLevelSettings(level)) === json({ easy: { waves: 6, gates: 2, pads: 7, hp: 100, ramp: 60, pace: 130, gap: 840, spacing: 40, coins: 150, pay: 5 }, hard: { waves: 10, gates: 2, pads: 8, hp: 70, ramp: 45, pace: 160, gap: 510, spacing: 30, coins: 210, pay: 4 }, expert: { waves: 12, gates: 2, pads: 8, hp: 62, ramp: 34, pace: 168, gap: 400, spacing: 26, coins: 220, pay: 4 } }[level]), `${level}: the sim's own settings are the ones outpostRev 2 dealt`);
    const mp = opMapOf(opCrossingDeal(OUTPOST_DEAL_CROSSING[level][0]!, level));
    const ground = mp.paths.filter((p) => !p.flown);
    const end = (p: (typeof ground)[number]) => json(p.pts.slice(-4));
    ok(ground.length === (level === "expert" ? 3 : 2) && end(ground[0]!) === end(ground[1]!) && json(ground[0]!.pts[0]) !== json(ground[1]!.pts[0]), `${level}: two roads from two gates join`);
    if (level === "expert") ok(end(ground[2]!) !== end(ground[0]!), "expert: the branch misses the junction");
  }
}

/** A hand-made attack on Normal's map: these orbs on road `path`, each `d` units along it, with these towers built. */
function scene(orbs: { ty: number; d: number; hp?: number; wave?: number; path?: number }[], towers: { pad: number; kind: number; path?: number }[], waves = 1): { deal: OpDeal; s: OpState } {
  const base = opCrossingDeal(OUTPOST_DEAL_CROSSING.hard[0]!, "hard");
  const list = orbs.map((o) => ({ ty: o.ty, wave: o.wave ?? 0, path: o.path ?? 0, at: 0, hp: o.hp ?? 1000, shield: 0 }));
  const weight = Array.from({ length: waves }, (_, w) => list.filter((o) => o.wave === w).reduce((t, o) => t + OP_X_WEIGHT[o.ty]!, 0));
  const deal: OpDeal = {
    ...base, orbs: list, waveSpan: weight.map(() => 0), strip: weight.map(() => [[0, 1]] as [number, number][]), rules: { ...base.rules, waves },
    x: { ...base.x!, orbs: list, weight, roster: weight.reduce((a, b) => a + b, 0) },
  };
  const s = initWith(deal, 1, "hard");
  s.acted = 1;
  s.wv = 1;
  s.tick = 1000;
  s.wStart = [600];
  s.nextAt = 9000;
  orbs.forEach((o, i) => {
    if ((o.wave ?? 0) === 0) {
      s.st[i] = 1;
      s.d[i] = o.d * 16;
    }
  });
  for (const t of towers) {
    s.tw[t.pad] = t.kind;
    s.br[t.pad] = t.path ?? -1;
    s.cd[t.pad] = 0;
  }
  return { deal, s };
}
const act = (s: OpState, a: number, b = 0, c = 0) => ({ t: s.tick + 1, k: OP_INPUT, a, b, c, d: 0 });
/** Where along road 0 a socket's tower sees best (the road's nearest point to it). */
function beside(pad: number): number {
  const deal = scene([{ ty: 0, d: 0 }], []).deal;
  const mp = opMapOf(deal);
  let best = 0;
  let bd = Infinity;
  for (let d = 0; d < mp.paths[0]!.len; d += 32) {
    const [x, y] = opOrbXY(deal, { d: [d * 16] } as never, 0);
    const q = Math.hypot(x - mp.pads[pad]![0], y - mp.pads[pad]![1]);
    if (q < bd) [bd, best] = [q, d];
  }
  return best;
}
const PAD = Array.from({ length: 8 }, (_, p) => p).sort((a, b) => {
  const mp = opMapOf(scene([{ ty: 0, d: 0 }], []).deal);
  const off = (p: number) => {
    const [x, y] = opOrbXY(scene([{ ty: 0, d: 0 }], []).deal, { d: [beside(p) * 16] } as never, 0);
    return Math.hypot(x - mp.pads[p]![0], y - mp.pads[p]![1]);
  };
  return off(a) - off(b);
})[0]!;
const AT = beside(PAD);

console.log("4. The upgrade paths");
{
  /** Damage each orb has taken after `n` ticks. */
  const taken = (ty: number, kind: number, path: number, n: number, special = false, count = 1) => {
    const { deal, s: s0 } = scene(Array.from({ length: count }, (_, i) => ({ ty, d: AT - i * 900 })), [{ pad: PAD, kind, path }]);
    let s = s0;
    for (let k = 0; k < n; k++) s = stepWith(deal, s, k === 0 && special ? act(s, OP_SPECIAL, PAD) : null);
    return deal.orbs.map((o, i) => o.hp - s.hp[i]!);
  };
  const first = (ty: number, kind: number, path: number, count = 1) => {
    let n = 1;
    while (n < 400 && !taken(ty, kind, path, n, false, count).some(Boolean)) n++;
    return taken(ty, kind, path, n, false, count);
  };
  ok(json(first(OP_GRUNT, 0, -1, 4)) === json([OP_X.bolt, 0, 0, 0]), "Bolt: one target a shot");
  ok(first(OP_GRUNT, 0, 0, 4).filter(Boolean).length === 4, "Arc: a shot jumps to three more");
  ok(first(OP_ARMOURED, 0, -1)[0] === OP_X.boltArmour && first(OP_ARMOURED, 0, 1)[0] === OP_X.lance && first(OP_GRUNT, 0, 1)[0] === OP_X.lance, "Lance: the same through armour, a plain Bolt is turned");
  ok(!first(OP_FLYER, 2, -1).some(Boolean) && !first(OP_FLYER, 2, 0).some(Boolean) && first(OP_FLYER, 2, 1).some(Boolean), "Mortar: only Skyburst hits a flyer");
  const freeze = (path: number) => {
    const { deal, s: s0 } = scene([{ ty: OP_GRUNT, d: AT }], [{ pad: PAD, kind: 1, path }]);
    let s = stepWith(deal, s0, act(s0, OP_SPECIAL, PAD));
    let n = 0;
    while (opFrozen(s, 0) && n < 1000) {
      s = stepWith(deal, s, null);
      n++;
    }
    return n;
  };
  ok(freeze(0) > freeze(-1) && OP_X.freezeReach[1] > OP_X.freezeReach[0], `Glacier: holds longer (${freeze(0)} against ${freeze(-1)} ticks) and reaches further`);
  const shatter = (path: number, ty: number) => {
    // A frozen orb under a plain Bolt on the same socket's road.
    const { deal, s: s0 } = scene([{ ty, d: AT }], [{ pad: PAD, kind: 1, path }]);
    const other = opMapOf(deal).pads.map((q, p) => [Math.hypot(q[0] - opOrbXY(deal, s0, 0)[0], q[1] - opOrbXY(deal, s0, 0)[1]), p]).filter(([, p]) => p !== PAD).sort((a, b) => a[0]! - b[0]!)[0]![1]!;
    s0.tw[other] = 0;
    s0.cd[other] = 1;
    const plain = { ...s0, tw: [...s0.tw] };
    plain.tw[other] = -1;
    const run = (from: OpState) => {
      let s = stepWith(deal, from, act(from, OP_SPECIAL, PAD));
      for (let k = 0; k < 100; k++) s = stepWith(deal, s, null);
      return 1000 - s.hp[0]!;
    };
    return run(s0) - run(plain);
  };
  ok(shatter(1, OP_GRUNT) === 2 * shatter(0, OP_GRUNT) && shatter(0, OP_GRUNT) > 0, `Shatter: a frozen enemy takes double (${shatter(1, OP_GRUNT)} against ${shatter(0, OP_GRUNT)})`);
  ok(shatter(1, OP_ARMOURED) === shatter(1, OP_GRUNT) && shatter(0, OP_ARMOURED) < shatter(0, OP_GRUNT), "Shatter: a frozen enemy's armour counts for nothing");
  const shells = (path: number) => {
    const { deal, s: s0 } = scene([{ ty: OP_GRUNT, d: AT }], [{ pad: PAD, kind: 2, path }]);
    let s = s0;
    for (let k = 0; k < 400 && !s.shells.length; k++) s = stepWith(deal, s, null);
    return s.shells.length / 6;
  };
  ok(shells(-1) === 1 && shells(1) === 1 && shells(0) === OP_X.bursts && OP_X.bursts >= 3, `Cluster: ${OP_X.bursts} smaller blasts, a plain Mortar one`);
  ok(OP_X.burst < OP_X.shell, "Cluster: each blast is smaller than a shell");

  const beats = (level: OpLevel, theme: Parameters<typeof branchFight>[1], kind: number, path: number, name: string) => {
    const n = FULL_DEPTH ? 12 : 6;
    const mine = branchFight(level, theme, kind, path, n);
    const other = branchFight(level, theme, kind, 1 - path, n);
    ok(mine > other, `${name} beats its alternative on a ${level} ${theme} (${mine} against ${other})`);
    console.log(`  ${name} on a ${level} ${theme}: ${mine}, its alternative ${other}`);
  };
  beats("hard", "swarm", 0, 0, "Arc");
  beats("hard", "column", 0, 1, "Lance");
  beats("expert", "swarm", 1, 0, "Glacier");
  beats("hard", "column", 1, 1, "Shatter");
  beats("hard", "swarm", 2, 0, "Cluster");
  beats("hard", "flight", 2, 1, "Skyburst");
}

console.log("5. Calling early");
{
  const W = OP_X_WEIGHT[OP_GRUNT]!;
  const wave = (n: number, onRoad: number) => {
    const list = [...Array.from({ length: n }, (_, i) => ({ ty: OP_GRUNT, d: 6000 - i * 900, wave: 0 })), { ty: OP_GRUNT, d: 0, wave: 1, hp: 1 }];
    const r = scene(list, [], 2);
    for (let i = onRoad; i < n; i++) r.s.st[i] = 2;
    return r;
  };
  const send = ({ deal, s }: ReturnType<typeof wave>) => stepWith(deal, s, act(s, OP_SEND));
  const full = wave(6, 6);
  const after = send(full);
  ok(opOverlap(full.deal, full.s) && opEarlyScores(full.deal, full.s) && after.over === 0b10 && after.coins === full.s.coins + OP_X_SEND_COINS, `a whole wave still coming: counted, and ${OP_X_SEND_COINS} coins`);
  const thin = wave(6, 2);
  ok(!opOverlap(thin.deal, thin.s) && !send(thin).over && send(thin).coins === thin.s.coins + OP_X_SEND_COINS, "two enemies left of six: the coins only");
  const lone = wave(2, 2);
  ok(!opOverlap(lone.deal, lone.s), "a wave down to two enemies never counts, whatever its share");
  const empty = wave(6, 0);
  ok(!opOverlap(empty.deal, empty.s), "an empty road never counts");
  const share = wave(9, 3);
  ok(!opOverlap(share.deal, share.s) && opOverlap(wave(8, 3).deal, wave(8, 3).s), `the share is by weight (3 of 9 is under it, 3 of 8 over; ${W} a grunt)`);
  const parts = (st: number[]) => Object.fromEntries(opCrossingParts(full.deal, { ...after, st }).map((p) => [p.key, p.points]));
  const won = after.st.map(() => 2);
  ok(parts(won).early === 10, "the called wave destroyed: 10");
  ok(parts(after.st.map((_, i) => (i === 0 ? 3 : 2))).early === 10, "a leak from another wave costs a heart, not the early points");
  ok(parts(won.map((v, i) => (i === won.length - 1 ? 3 : v))).early === 0, "one enemy of the called wave at the core: nothing");
  ok(parts(won.map((v, i) => (i === won.length - 1 ? 1 : v))).early === 0, "one still on the road: nothing");
  ok(opCrossingTally(full.deal, { ...after, st: won }).early === 1, "the tally counts it once");
}
console.log("6. The end of a run");
{
  const len = opMapOf(scene([{ ty: 0, d: 0 }], []).deal).paths[0]!.len;
  {
    const { deal, s } = scene([{ ty: OP_GRUNT, d: len - 1, hp: 1000 }], []);
    s.hp[0] = 0;
    const e = stepWith(deal, s, null);
    ok(e.st[0] === 2 && e.hearts === OP_HEARTS && e.ended === 1, "an enemy destroyed on the tick it would reach the core is destroyed");
  }
  {
    const { deal, s } = scene([{ ty: OP_GRUNT, d: len - 1 }, { ty: OP_GRUNT, d: opMapOf(scene([{ ty: 0, d: 0 }], []).deal).paths[1]!.len - 1, path: 1 }], []);
    s.hearts = 1;
    const e = stepWith(deal, stepWith(deal, s, null), null);
    ok(e.ended === 2 && e.hearts === 0, "the last heart ends the run");
  }
  {
    const { deal, s } = scene([{ ty: OP_GRUNT, d: 3000, hp: 5 }, { ty: OP_GRUNT, d: 500 }], []);
    s.tick = OP_RUN_TICKS - 1;
    const [x, y] = opOrbXY(deal, s, 0);
    s.shells = [OP_RUN_TICKS + 20, x, y, OP_X.splash, 0, PAD];
    const e = stepWith(deal, s, null);
    ok(e.ended === 3 && e.st[0] === 2 && e.st[1] === 1 && e.shells.length === 0, "at 120 s the shell in the air lands, and what is left on the road is not destroyed");
    ok(opCrossingTally(deal, e).kills === 2 && opCrossingTally(deal, e).held === 0, "a wave unresolved at 120 s pays only its destroyed enemies");
  }
  const seed = OUTPOST_DEAL_CROSSING.normal[0]!;
  ok(replayOutpostRun(seed, crossingRunString(seed, "normal", []), 2).score === 0, "an untouched run is 0");
  ok(json(OP_X_STD.parts.map((p) => p.max)) === json([120, 40, 40]), "the parts are 120, 40 and 40");
  const old = outpostGameFor("normal", undefined).init(seed);
  ok(old.rev === OUTPOST_REV && old.over === undefined && json(opDeal(seed, "normal").strip) !== json(opCrossingDeal(seed, "normal").strip), "a round without the stamp plays outpostRev 1");
}

console.log("7. The comparisons");
{
  const deals = FULL_DEPTH ? 24 : 8;
  for (const level of (FULL_DEPTH ? ["normal", "hard", "expert"] : ["hard"]) as OpLevel[]) {
    const m = Object.fromEntries(Object.entries(TRIAL_STYLES).map(([k, style]) => [k, trialScores(level, style, deals)]));
    const full = (k: string) => m[k]!.filter((v) => v === 200).length;
    for (const [k, v] of Object.entries(m)) console.log(`  ${level}: ${k}: mean ${mean(v).toFixed(0)}, ${full(k)} of ${deals} at 200`);
    const best = "adapts, times its specials";
    // Better on the mean and at 200 more often, on the same deals.
    for (const k of Object.keys(m).filter((k) => k !== best && k !== "adapts, fires at once"))
      ok(mean(m[best]!) > mean(m[k]!) && full(best) > full(k), `${level}: "${best}" beats "${k}" (${mean(m[best]!).toFixed(0)} and ${full(best)} at 200, against ${mean(m[k]!).toFixed(0)} and ${full(k)})`);
  }
}

console.log("8. The still, and whole numbers");
{
  const run = decodeInputEvents(OP_STILL_RUN);
  const r = replayOutpostRun(OP_STILL.seed, crossingRunString(OP_STILL.seed, "normal", run), OUTPOST_REV_CROSSING);
  ok(OUTPOST_DEAL_CROSSING.normal.includes(OP_STILL.seed) && r.score === 200 && !r.flagged, `the intro still's run is a proved 200 (${r.score})`);
  const s = opStill(OP_STILL.seed, "normal", OP_STILL.ticks, OUTPOST_REV_CROSSING);
  ok(s.tick === OP_STILL.ticks && !s.ended && s.tw.filter((t) => t >= 0).length >= 3 && s.st.filter((v) => v === 1).length >= 4, "the still shows towers and a wave on the road");
  let all = true;
  let x = outpostGameFor("expert", 2).init(OUTPOST_DEAL_CROSSING.expert[0]!);
  for (let i = 0; i < 1500 && !x.ended; i++) {
    x = opStep(x, i % 40 === 0 ? act(x, OP_BUILD, (i / 40) % 8, (i / 40) % 3) : null);
    all &&= Object.values(x).flat(2).every((v) => typeof v !== "number" || Number.isInteger(v));
  }
  ok(all, "every number in the state is whole");
  ok(outpostScore(x) >= 1 && (outpostStdParts(x) ?? []).length === 3, "a played run scores, in three parts");
  ok(OP_SHIELDED === 4, "the kinds' numbers are unchanged");
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`FAIL outpost-crossing-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`PASS outpost-crossing-check: ${checks} checks`);

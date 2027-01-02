/**
 * wavefront20-check (no browser, about 20 s): Wavefront wavRev 20, linked leaders at their signed sizes, in a run that builds (docs/gameplay/games/wavefront.md,
 * docs/arcade-standard/wavefront.md "wavRev 20").
 *
 *  1. The deal: rooms deal wavRev 20 on its proved list; the pins deal the older stamps.
 *  2. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  3. The plan: the first three waves bring every threat, every leader's effect comes, both drops come, nothing depends
 *     on how a run is going.
 *  4. The rules, on built states: leaders, the heavy blast, the pulse, the saucer, the shield, lives, both bosses, endings.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { wavCheckpoint, wavefrontGameFor, WAV_CHECKPOINT_INTERVAL, wavShapeBox, type WavState } from "../src/lib/arcade/wavefront";
import {
  fleetWaveOf, ATK_BARRICADE, ATK_DIVE, ATK_PINCER, ATK_VOLLEY, fleetBody, fleetGift, fleetLevelAt, fleetPartOpen, fleetScore, fleetWave, FLEET_RUN_TICKS, FLEET_SHIP_Y, FLEET20_STD,
  GIFT_SHIELD, GIFT_SPREAD, LEAD_ARMOUR, LEAD_DIVE, LEAD_FAST, LEAD_SHIELD, PART_CORE, PART_GENERATOR, PART_WEAPON, WAV_REV_BUILD,
} from "../src/lib/arcade/wavefrontFleet";
import { FLEET_BODY_20 as B, FLEET_LEVELS, FLEET20_LEVELS, FLEET_TUNING as T } from "../src/lib/arcade/wavefrontFleetTuning";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { WavefrontPuzzleData } from "../src/lib/duel/types";
import { decodeWavefrontRun, encodeWavefrontRun, replayWavefrontRun } from "../src/lib/duel/wavefront";
import { WAVEFRONT_FLEET20_DEALS } from "../src/lib/duel/wavefrontFleet20Deals.server";
import { dealAt } from "./level-tune";
import { LOOK, SLIDE, THINK } from "./wavefront-fleet-player";
import { dealSource, LEVELS, readWins, WAV20_DEAL } from "./wavefront20-deal";

const FP = 256;
const wins = readWins();
/** Half the width of the box ship i is hit in. */
const half = (s: WavState, i: number) => (s.fleet!.groups.some((g) => g.slot === i) ? B.lead : B.plain)[0];
assert.equal(FLEET20_STD.parts.reduce((a, p) => a + p.max, 0), 200);
for (const form of B.forms.flat()) assert(form.every((row) => row.length === 6), "every formation row is six columns");

/* 1. The deal. */
/* The stamp itself: the bodies are the signed picture's, a run builds, and wavRev 19 keeps its own. */
assert(fleetBody(WAV_REV_BUILD) === B && fleetBody(19).lead[0] === 22 && B.lead[0] === 41 && B.shipW === 64);
for (const level of LEVELS) {
  const from = fleetLevelAt(level, 0), to = fleetLevelAt(level, 6);
  assert(to.shotEvery < from.shotEvery && to.attackEvery < from.attackEvery && to.warnTicks < from.warnTicks && to.boltFp >= from.boltFp && to.gapPx < from.gapPx, `${level}: a run builds`);
  for (let stage = 0; stage < 7; stage++) assert(fleetLevelAt(level, stage, 19) === FLEET_LEVELS[level], "wavRev 19 stays level");
}

assert.equal(readFileSync(WAV20_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = dealAt("wavefront", level, 11) as WavefrontPuzzleData;
  assert.equal(puzzle.wavRev, WAV_REV_BUILD);
  assert(WAVEFRONT_FLEET20_DEALS[level].includes(puzzle.seed) && new Set(WAVEFRONT_FLEET20_DEALS[level]).size === 60);
  for (const [pin, rev] of [["arcadePreDifficulty", 19], ["wavPreFleet", 18], ["wavPreRedesign", 17], ["wavPreOvercharge", 16]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("wavefront", level, 11)) as WavefrontPuzzleData).wavRev, rev);
}
console.log("PASS deal: wavRev 20 on its proved list, older stamps under their pins");

/* 2. Every seed's witness. 3. What the runs meet. */
assert(LOOK * 1000 >= 250 * 60 && THINK * 1000 >= 150 * 60, "the player keeps the human limits");
if (!process.argv.includes("--rules")) for (const level of LEVELS) {
  const game = wavefrontGameFor(WAV_REV_BUILD, level);
  const base = dealAt("wavefront", level, 0) as WavefrontPuzzleData;
  let slowest = 0, turned = 0;
  for (const { seed, raw } of wins[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    assert(g.score === 200 && g.isCorrect && g.extra?.["flagged"] === false, `${level} ${seed}: ${g.score}`);
    assert(g.extra["wavesCleared"] === 5 && g.extra["bossKilled"] === 1 && g.extra["gunship"] === g.extra["gunshipOf"] && g.extra["mothership"] === g.extra["mothershipOf"]);
    const reveal = g.extra["reveal"] as { lines: string[]; tiles: { label: string; value: string }[]; outcome: string };
    assert(reveal.lines[0] === "5 of 5 waves cleared → 75" && reveal.lines.at(-1) === "Total → 200" && reveal.tiles[1]!.value === "100%" && reveal.outcome === "finish", `${level} ${seed}: results ${JSON.stringify(reveal)}`);
    let x = 195, hold = 0, lift = -99;
    for (const e of decodeWavefrontRun(raw).events) {
      assert(Math.abs(e.a - x) <= SLIDE + 1, `${level} ${seed}: the finger moves ${Math.abs(e.a - x)} px in a tick`);
      x = e.a;
      if (e.c === 1) { assert(e.t - lift >= THINK, "a new touch comes 150 ms after the lift"); hold = e.t; }
      if (e.c === 2) { assert(e.t - hold >= T.chargeTicks); lift = e.t; }
    }
    slowest = Math.max(slowest, Number(g.extra["endedSeconds"]));
    turned += Number(g.extra["turned"]);
  }
  const threats = new Map<number, Set<number>>();
  for (const { seed, raw } of wins[level].slice(0, 20)) {
    const ev = new Map(decodeWavefrontRun(raw).events.map((e) => [e.t, e]));
    const kinds = [0, 1, 2, 4].map((stage) => fleetWave(seed, stage, FLEET20_LEVELS[level], B).groups[0]!.kind);
    assert.deepEqual([...kinds].sort(), [LEAD_SHIELD, LEAD_ARMOUR, LEAD_DIVE, LEAD_FAST], "each kind of leader leads one of the first four waves");
    const last = fleetWave(seed, 5, FLEET20_LEVELS[level], B).groups;
    assert(last.length === 2 && last[0]!.kind !== last[1]!.kind, "the last wave has two different leaders");
    const gifts = [1, 2, 4, 5].map((stage) => fleetWave(seed, stage, FLEET20_LEVELS[level], B).gift);
    assert(gifts.filter((k) => k === GIFT_SPREAD).length === 2 && gifts.filter((k) => k === GIFT_SHIELD).length === 2);
    let s = game.init(seed) as WavState, score = 0;
    while (!game.isOver(s)) {
      const was = s;
      s = game.step(s, ev.get(s.tick + 1) ?? null) as WavState;
      const f = s.fleet!;
      assert(game.score(s) >= score && f.dmg.every((d, i) => d >= was.fleet!.dmg[i]! && d <= f.tot[i]!), "credit never falls or passes its part");
      score = game.score(s);
      if (f.warn && f.warn !== was.fleet!.warn && f.warn.from === s.tick) {
        assert.equal(f.warn.at - f.warn.from, fleetLevelAt(level, f.stage).warnTicks, "every attack is shown for its stage's warning");
        if (!s.boss) threats.set(f.stage, (threats.get(f.stage) ?? new Set()).add(f.warn.k));
      }
      // The formation keeps inside the screen, its wide leaders too.
      if (!s.enter && !s.boss) s.shapes.forEach((c, i) => {
        if (c && !s.divers!.some((d) => d.cell === i)) assert(wavShapeBox(s, i).x + 14 - half(s, i) >= 0 && wavShapeBox(s, i).x + 14 + half(s, i) <= 390, `${level} ${seed}: a ship off the side at ${s.tick}`);
      });
    }
  }
  assert.deepEqual([...threats.get(0)!].sort(), [ATK_VOLLEY, ATK_DIVE]);
  assert.deepEqual([...threats.get(1)!].sort(), [ATK_VOLLEY, ATK_DIVE, ATK_BARRICADE]);
  for (const stage of [2, 4, 5]) assert.equal(threats.get(stage)!.size, 4, `wave ${stage}: every threat`);
  assert(turned > 0, `${level}: shots are turned back`);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server, slowest in ${slowest} s; ${turned} shots turned back`);
}

/* 4. The rules. */
const drag = (t: number, a: number, c = 0): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c, d: 0 });
for (const level of LEVELS) {
  const game = wavefrontGameFor(WAV_REV_BUILD, level);
  const lv = FLEET20_LEVELS[level];
  const { seed } = wins[level][0]!;
  /** A witness's run the first time `when` holds (the first witness that gets there). */
  const reach = (when: (s: WavState) => boolean, what = "the case"): WavState => {
    for (const w of wins[level]) {
      const events = new Map(decodeWavefrontRun(w.raw).events.map((e) => [e.t, e]));
      let s = game.init(w.seed) as WavState;
      while (!game.isOver(s) && !when(s)) s = game.step(s, events.get(s.tick + 1) ?? null) as WavState;
      if (when(s)) return s;
    }
    throw new Error(`${level}: no witness reaches ${what}`);
  };
  const stepN = (s: WavState, n: number) => { for (let i = 0; i < n && !game.isOver(s); i++) s = game.step(s, null) as WavState; return s; };
  /** The state with nothing in the air and nothing due, and `patch` on it. */
  const calm = (s: WavState, patch: Partial<WavState> = {}, fleet: Partial<NonNullable<WavState["fleet"]>> = {}): WavState => ({
    ...s, bolts: [], reds: [], divers: [], pickups: [], fireIn: 999, stepIn: 999, chargeAt: 0, saucerDir: 0, saucerX: 0, invuln: 0, shield: 0, enter: 0, ...patch,
    fleet: { ...s.fleet!, warn: null, shotAt: 1e9, attackAt: 1e9, saucerAt: 0, pulse: 0, ...fleet },
  });
  /** A bolt about to meet slot i. */
  const at = (s: WavState, i: number, extra: object = {}) => ({ x: (wavShapeBox(s, i).x + 14) * FP, y: (wavShapeBox(s, i).y + 40) * FP, ...extra });

  // Leaders: the shield stops a plain bolt, not a heavy or a turned one; the plates take a hit; both end with the leader.
  const start = (kind: number) => reach((s) => !s.enter && s.fleet!.groups.some((g) => g.kind === kind && g.members.every((m) => s.shapes[m] && (kind !== LEAD_ARMOUR || s.fleet!.plate[m])) && s.shapes[g.slot]!) && s.divers!.length === 0);
  const shielded = calm(start(LEAD_SHIELD));
  const g0 = shielded.fleet!.groups.find((g) => g.kind === LEAD_SHIELD)!;
  const m0 = g0.members.reduce((a, b) => (shielded.fleet!.slots[b]![1] > shielded.fleet!.slots[a]![1] ? b : a));
  assert.equal(fleetGift(shielded, m0), LEAD_SHIELD);
  const plain = stepN({ ...shielded, bolts: [at(shielded, m0)] }, 3);
  assert(plain.shapes[m0] !== 0 && plain.bolts.length === 0 && plain.fleet!.dmg.join() === shielded.fleet!.dmg.join(), "a shield stops a plain bolt");
  for (const extra of [{ hv: T.heavyDamage, p: 1 }, { df: T.deflectDamage }]) assert.equal(stepN({ ...shielded, bolts: [at(shielded, m0, extra)] }, 3).shapes[m0], 0, "a heavy or turned bolt passes the shield");
  const leaderless = calm({ ...shielded, shapes: shielded.shapes.map((c, i) => (i === g0.slot ? 0 : c)) });
  assert.equal(stepN({ ...leaderless, bolts: [at(leaderless, m0)] }, 3).shapes[m0], 0, "the shield falls with the leader");
  const plated = calm(start(LEAD_ARMOUR));
  const g1 = plated.fleet!.groups.find((g) => g.kind === LEAD_ARMOUR)!;
  // The leader and one of its ships, alone, so nothing else stands in the bolt's way.
  const m1 = g1.members[0]!;
  plated.shapes = plated.shapes.map((c, i) => (i === m1 || i === g1.slot ? c : 0));
  const cracked = stepN({ ...plated, bolts: [at(plated, m1)] }, 3);
  assert(cracked.shapes[m1] !== 0 && cracked.fleet!.plate[m1] === 0 && cracked.armourHits === plated.armourHits + 1);
  for (const extra of [{ hv: T.heavyDamage, p: 1 }, { df: T.deflectDamage }]) assert.equal(stepN({ ...plated, bolts: [at(plated, m1, extra)] }, 3).shapes[m1], 0, "a heavy or turned bolt goes through a plate");
  const felled = stepN({ ...plated, bolts: [at(plated, g1.slot, { hv: 9, p: 1 })] }, 3);
  assert(felled.shapes[g1.slot] === 0 && felled.fleet!.stage === plated.fleet!.stage && g1.members.every((m) => !felled.fleet!.plate[m]), "the plates fall with the leader");
  const fast = calm(start(LEAD_FAST), {}, { shotAt: 0 });
  const at0 = fleetLevelAt(level, fast.fleet!.stage);
  const fired = stepN(fast, 1);
  assert(fired.reds.length === 1 && fired.fleet!.shotAt - fired.tick === Math.trunc((at0.shotEvery * T.fastPct) / 100));
  assert.equal(stepN({ ...fast, shapes: fast.shapes.map((c, i) => (fast.fleet!.groups.some((g) => g.slot === i) ? 0 : c)) }, 1).fleet!.shotAt - fired.tick, at0.shotEvery, "the faster fire ends with its leader");
  const diving = reach((s) => !s.boss && s.fleet!.warn?.k === ATK_DIVE && s.fleet!.warn.cells.length === T.diveGroup, "a coordinated dive");
  assert(diving.fleet!.groups.some((g) => g.kind === LEAD_DIVE && diving.shapes[g.slot]) , "a coordinated dive needs its leader");

  // The heavy blast: only after a full charge; at most three ships, each once.
  const charged = calm(shielded, { chargeAt: shielded.tick + 1 - T.chargeTicks, fireIn: 999 });
  const blast = game.step(charged, drag(charged.tick + 1, 195, 2)) as WavState;
  assert(blast.bolts.length === 1 && blast.bolts[0]!.hv === T.heavyDamage && blast.fleet!.pulse === T.deflectTicks && T.deflectTicks === 12, "a full charge fires and pulses for 0.2 s");
  const short = game.step({ ...charged, chargeAt: charged.chargeAt! + 1 }, drag(charged.tick + 1, 195, 2)) as WavState;
  assert(short.bolts.length === 0 && short.fleet!.pulse === 0, "a short hold does neither");
  const wall = reach((s) => s.fleet!.stage === 4 && !s.enter && !s.divers!.length && [0, 1, 2, 3, 4, 5].map((c) => c * B.pitch).some((x) => s.fleet!.slots.filter((q, i) => s.shapes[i] && q[0] === x).length >= 4), "a full column");
  const col = [0, 1, 2, 3, 4, 5].map((c) => c * B.pitch).find((x) => wall.fleet!.slots.filter((q, i) => wall.shapes[i] && q[0] === x).length >= 4)!;
  const inCol = wall.fleet!.slots.map((q, i) => ({ q, i })).filter((o) => o.q[0] === col && wall.shapes[o.i]).map((o) => o.i);
  const thin = calm(wall, {}, { groups: [], plate: wall.fleet!.plate.map(() => 0), hp: wall.fleet!.hp.map(() => 1) });
  const through = stepN({ ...thin, bolts: [{ x: at(thin, inCol[0]!).x, y: 700 * FP, p: T.heavyPierce, hv: T.heavyDamage }] }, 60);
  assert.equal(inCol.filter((i) => through.shapes[i] === 0).length, T.heavyPierce, "a heavy blast passes three ships");

  // The pulse turns a shot back; without it the shot costs a life, and the next half-second cannot.
  const red = { x: calm(shielded).shipX * FP, y: (FLEET_SHIP_Y - 60) * FP };
  const back = stepN(calm(shielded, { reds: [red] }, { pulse: T.deflectTicks }), 8);
  assert(back.lives === shielded.lives && back.fleet!.turned === shielded.fleet!.turned + 1 && back.bolts.some((b) => b.df === T.deflectDamage) && game.score(back) === game.score(shielded), "a turned shot pays nothing by itself");
  const hurt = stepN(calm(shielded, { reds: [red, { x: red.x, y: red.y - 90 * FP }] }), 40);
  assert(hurt.lives === shielded.lives - 1 && hurt.invuln > 0 && game.score(hurt) === game.score(shielded), "a hit costs one life, no points, and protects");
  const saved = stepN(calm(shielded, { reds: [red], shield: 1 }), 20);
  assert(saved.lives === shielded.lives && !saved.shield, "the shield takes one hit");
  assert.equal(stepN(calm(shielded, { reds: [red], lives: 1 }), 20).ended, 2, "the last life ends the run");

  // The saucer: left alone it brings its ships, which pay nothing; shot down it drops what it carries and brings none.
  const lone = reach((s) => s.fleet!.stage === 1 && !s.enter && s.saucerDir !== 0 && s.fleet!.flown > 60 && s.fleet!.flown < 120);
  const extras = lone.fleet!.extra.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  const quiet = calm(lone, { saucerDir: lone.saucerDir, saucerX: lone.saucerX });
  assert(extras.length === lv.reinforce && extras.every((i) => !lone.shapes[i]));
  const brought = stepN(quiet, 140);
  assert(extras.every((i) => brought.shapes[i] && brought.divers!.some((d) => d.cell === i)), "the reinforcements fly in");
  const landed = stepN(brought, T.returnTicks + 5);
  assert(extras.every((i) => !landed.divers!.some((d) => d.cell === i)));
  const settled = calm({ ...landed, shapes: landed.shapes.map((c, i) => (i === extras.at(-1)! || i === landed.fleet!.groups[0]!.slot ? c || 1 : 0)) });
  const none = stepN({ ...settled, bolts: [at(settled, extras.at(-1)!, { hv: 1, p: 1, a: 0 })] }, 3);
  assert(none.shapes[extras.at(-1)!] === 0 && none.fleet!.dmg[1] === settled.fleet!.dmg[1], "a reinforcement pays nothing");
  const shot = stepN({ ...quiet, bolts: [{ x: quiet.saucerX + 8 * FP * quiet.saucerDir, y: 100 * FP }] }, 8);
  assert(shot.saucers === lone.saucers + 1 && shot.pickups!.length === 1 && shot.pickups![0]!.k === lone.fleet!.gift && game.score(shot) === game.score(lone), "a saucer shot down drops what it shows and pays nothing");
  assert(extras.every((i) => !stepN(calm(shot), 200).shapes[i]), "and brings no ships");

  // The gunship: a cannon shot off is gone; the core opens on its clock and brings the whole ship down.
  const gun = calm(reach((s) => s.fleet!.stage === 3 && !s.enter && s.fleet!.parts.every((p) => p.hp > 0)));
  const hitPart = (s: WavState, i: number, hv: number) => stepN({ ...s, bolts: [{ x: (s.boss!.x + s.fleet!.parts[i]!.x) * FP, y: 138 * FP, hv, p: 1 }] }, 2);
  assert.equal(hitPart(gun, 0, 99).fleet!.parts[0]!.hp, 0);
  const shut = { ...gun, tick: gun.fleet!.from + T.corePeriod + T.coreOpen + 2 }, open = { ...gun, tick: gun.fleet!.from + T.corePeriod + 2 };
  assert(!fleetPartOpen(shut, 2) && hitPart(shut, 2, 99).fleet!.parts[2]!.hp === gun.fleet!.parts[2]!.hp, "a closed core takes nothing");
  const down = hitPart(open, 2, 99);
  assert(down.midKilled === 1 && down.fleet!.stage === 4 && fleetScore(down).features["gunship"] === 5);
  // The mothership: escorts and generators, then weapons, then the core.
  let mother = calm(reach((s) => s.fleet!.stage === 6 && !s.enter && s.fleet!.parts.every((p) => p.hp > 0)));
  const idx = (k: number) => mother.fleet!.parts.map((p, i) => (p.k === k ? i : -1)).filter((i) => i >= 0);
  assert(idx(PART_GENERATOR).every((i) => fleetPartOpen(mother, i)) && idx(PART_WEAPON).concat(idx(PART_CORE)).every((i) => !fleetPartOpen(mother, i)));
  mother = calm({ ...mother, shapes: mother.shapes.map(() => 0) });
  for (const i of idx(PART_GENERATOR)) mother = calm(hitPart(mother, i, 99));
  assert(idx(PART_WEAPON).every((i) => fleetPartOpen(mother, i)) && !fleetPartOpen(mother, idx(PART_CORE)[0]!));
  for (const i of idx(PART_WEAPON)) mother = calm(hitPart(mother, i, 99));
  const won = hitPart(mother, idx(PART_CORE)[0]!, 99);
  assert(won.ended === 1 && won.bossKilled === 1 && fleetScore(won).features["mothership"] === 20, "the core's fall ends the run");
  // Leaders first: a leader pays by the ships it leaves standing, when it falls. Clean fights: cleared without losing a life in it.
  const paid = (led: number[], lost = [0, 0, 0, 0, 0, 0, 0]) => fleetScore({ ...won, fleet: { ...won.fleet!, led, lost } }).features;
  assert(paid([7, 6, 6, 6, 5, 4])["leaders"] === 45 && paid([1, 0, -1, 1, 1, 0])["leaders"] === 0 && paid([5, 4, 3, 2, 3, 2])["leaders"] === 4 + 3 + 2 + 2 + 6 + 3, "a leader pays by its ships still standing");
  assert(felled.fleet!.led![fleetWaveOf(felled.fleet!.stage) + plated.fleet!.groups.indexOf(g1)] === g1.members.filter((m) => felled.shapes[m]).length && fleetScore(felled).features["leaders"]! >= fleetScore(plated).features["leaders"]!, "counted the moment it falls");
  assert(paid([7, 7, 7, 7, 5, 5])["clean"] === 50 && paid([7, 7, 7, 7, 5, 5], [1, 1, 0, 0, 1, 0, 0])["clean"] === 35 && paid([7, 7, 7, 7, 5, 5], [0, 0, 1, 1, 1, 1, 1])["clean"] === 0, "a life lost costs that fight's points and no other's");
  assert(fleetScore({ ...won, bossKilled: 0 }).features["clean"] === 40, "a fight not cleared pays nothing for being clean");
  assert.equal(stepN(mother, 1).ended, 0);
  // A destroyed part never attacks.
  const armed = calm(mother, {}, { attackAt: 0, parts: mother.fleet!.parts.map((p, i) => (p.k === PART_WEAPON && i % 2 ? { ...p, hp: 1 } : p)) });
  for (let n = 0; n < 12; n++) {
    const w = stepN({ ...armed, fleet: { ...armed.fleet!, attacks: n } }, 1).fleet!.warn;
    assert(!w || w.parts.every((i) => armed.fleet!.parts[i]!.hp > 0), "destroyed parts stop attacking");
  }

  // The line, the clock and an untouched run.
  const low = stepN(calm(shielded, { fy: FLEET_SHIP_Y - 60 }), 1);
  assert(low.ended === 2 && low.fleet!.breached === 1 && game.score(low) === game.score(shielded), "a formation at the line ends the run and keeps its credit");
  assert.equal(stepN(calm(shielded, { tick: FLEET_RUN_TICKS - 1 }), 1).ended, 1);
  const idle = replayWavefrontRun(seed, "", WAV_REV_BUILD, level);
  assert(idle.score === 0 && idle.lives <= lv.lives, "no input scores 0");
  let s = game.init(seed) as WavState;
  const events: ArcadeInputEvent[] = [], checkpoints = [];
  while (!game.isOver(s)) {
    const e = s.tick % 90 === 0 ? drag(s.tick + 1, 40 + ((s.tick * 7) % 310)) : null;
    if (e) events.push(e);
    s = game.step(s, e) as WavState;
    if (s.tick % WAV_CHECKPOINT_INTERVAL === 0) checkpoints.push(wavCheckpoint(s));
  }
  const r = replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints } as never), WAV_REV_BUILD, level);
  assert(!r.flagged && r.score === game.score(s) && r.score > 0 && r.score < 200);
  console.log(`PASS ${level} rules: leaders, blast, pulse, saucer, shield, bosses, endings (wandering without looking scores ${r.score})`);
}
console.log("wavefront20-check passed");

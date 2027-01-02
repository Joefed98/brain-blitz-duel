/**
 * swerve-auto-check: Swerve on swerveRev 5 (26 Dec 2026; docs/gameplay/games/swerve.md, docs/arcade-standard/swerve.md
 * "swerveRev 5"): the gun fires by itself and the second thumb has one button, the Lance. swerve4-check keeps rev 4,
 * swerve2-check rev 2 and 3.
 *
 *  1. Rooms deal rev 5 from its proved deal; each deal pin deals its older stamp as before.
 *  2. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade, unflagged, and keep an escape
 *     path for a ship whose gun breaks nothing (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  3. The gun: one shot every SV_FIRE_EVERY ticks from the first, with no input; a log that still holds rev 4's Fire value
 *     plays exactly the same run and is never flagged.
 *  4. The Lance: a beam pays 1, 3, 6 and 10 by what it cuts at once; a touch empties the charge; the gun eats a column rock
 *     by rock once the iron is clear, so waiting costs; the rocks lit for the player are the ones the beam cuts.
 *  5. Playing safe is capped: a player who only dodges and lets the gun fire stays at 120 or below, idle and mashed runs low.
 *  6. The parts total 200; no part of a fragment is lost; the words, keys and button.
 *  7. Rev 2, 3 and 4 play exactly as before this stamp (the recorded state of a run at each).
 */
import "../src/lib/duel/wordfallDict.server";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SV5, SV_BIG, SV_BOX_X, SV_BOX_Y, SV_CHARGE, SV_FIRE_EVERY, SV_INPUT_LANCE, SV_INPUT_STEER, SV_IRON, SV_LEVEL_NAMES, SV_ROLE_COLUMN, SV_ROLE_GATE, SV_ROLE_NEAR, SV_SMALL, SV_STD_SPEC_V5, SV_W_LANCE, SV_W_NEAR,
  SWERVE_REV_AUTO, SWERVE_REV_COMEBACK, SWERVE_REV_FIELD, SWERVE_REV_LANCE, svCheckpointInts, svInit, svLanceLine, svSetup, svStdParts, svStep, swerveGame2, type SvLevel, type SvRock, type SvState,
} from "../src/lib/arcade/swerve2";
import { SV4_FIRE_AT, SV5_DISC, SV5_LANCE_AT } from "../src/lib/arcade/swerve4Look.renderer";
import { generateSwerve, pinSwervePreAuto, pinSwervePreLance, pinSwervePreRace } from "../src/lib/duel/arcade.server";
import { replaySwerve2Run } from "../src/lib/duel/swerve2";
import { SWERVE_V3_DEAL } from "../src/lib/duel/swerveDealV3.server";
import { SWERVE_V4_DEAL } from "../src/lib/duel/swerveDealV4.server";
import { SWERVE_V5_DEAL, swerveDealSeedV5 } from "../src/lib/duel/swerveDealV5.server";
import { DESKTOP_KEYS } from "../src/lib/desktopKeys";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { swerveReader } from "./arcade-skill-bands/bots/swerveReader";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { swerve2EncodeAsPhone, swerve2ProofRun } from "./swerve2-deal";
import { swerve2OracleRun, swerve5OracleRun, SV_ORACLE_GAP } from "./swerve2-oracle";
import { swerve4Escape } from "./swerve4-escape";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const digest = (states: number[][]) => createHash("sha256").update(JSON.stringify(states)).digest("hex").slice(0, 16);
const steer = (t: number, a: number, b: number, c = 0): ArcadeInputEvent => ({ t, k: SV_INPUT_STEER, a, b, c, d: 0 });
const press = (t: number): ArcadeInputEvent => ({ t, k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 });

/* 1. Rooms. */
type Dealt = { swerveRev?: number; level?: string; seed: number };
for (const level of SV_LEVEL_NAMES) {
  const ask = level === "normal" ? undefined : level;
  const deal = () => generateSwerve(ask) as Dealt;
  pinSwervePreRace(true);
  const now = deal();
  ok(now.swerveRev === SWERVE_REV_AUTO && now.level === ask && SWERVE_V5_DEAL[level].includes(now.seed), `rooms: ${level} with swervePreRace pinned deals swerveRev 5 from its proved deal`);
  pinSwervePreAuto(true);
  const four = deal();
  pinSwervePreAuto(false);
  ok(four.swerveRev === SWERVE_REV_LANCE && four.level === ask && SWERVE_V4_DEAL[level].includes(four.seed), `rooms: ${level} with swervePreAuto pinned deals swerveRev 4`);
  pinSwervePreLance(true);
  const three = deal();
  pinSwervePreLance(false);
  ok(three.swerveRev === SWERVE_REV_FIELD && SWERVE_V3_DEAL[level].includes(three.seed), `rooms: ${level} with swervePreLance pinned deals swerveRev 3`);
  pinSwervePreRace(false);
  ok(SWERVE_V5_DEAL[level].length >= 200 && new Set(SWERVE_V5_DEAL[level]).size === SWERVE_V5_DEAL[level].length, `deal: ${level} keeps at least 200 of the 260 candidates (${SWERVE_V5_DEAL[level].length})`);
  ok(swerveDealSeedV5(level, 77) === swerveDealSeedV5(level, 77), `deal: ${level}'s seed is the room seed's`);
}

/* 2. The proved deal. */
for (const level of SV_LEVEL_NAMES) {
  const seeds = FULL ? SWERVE_V5_DEAL[level] : SWERVE_V5_DEAL[level].filter((_, i) => i % 25 === 0);
  const at200 = seeds.filter((seed) => {
    const r = swerve2ProofRun(level, seed, SWERVE_REV_AUTO);
    return r.score === 200 && !r.flagged;
  }).length;
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  const open = seeds.filter((seed) => swerve4Escape(seed, level, 0, false, SWERVE_REV_AUTO).closedAt === null).length;
  ok(open === seeds.length, `escape: ${level}: ${open} of ${seeds.length} dealt fields leave a way through without breaking a rock`);
  const { events } = swerve5OracleRun(seeds[0]!, level);
  ok(events.every((e, i) => i === 0 || e.t - events[i - 1]!.t >= SV_ORACLE_GAP), `limits: ${level}'s reference inputs are at least ${SV_ORACLE_GAP} ticks apart`);
}

/** A hand-built field: the given rocks, nothing else. */
const rock = (over: Partial<SvRock>): SvRock => ({ id: 0, z: 600, kind: SV_SMALL, r: 9, x: 0, y: 0, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: SV_ROLE_COLUMN, wave: 0, ...over });
function field(rocks: Partial<SvRock>[], over: Partial<SvState> = {}, level: SvLevel = "normal", rev: number = SWERVE_REV_AUTO): SvState {
  const list = rocks.map(rock).sort((a, b) => a.z - b.z).map((r, id) => ({ ...r, id }));
  const s = svInit(1, level, rev);
  return { ...s, setup: { waves: s.setup.waves, rocks: list }, gone: list.map(() => 0), acted: 1, ...over };
}

/* 3. The gun. */
{
  let s = field([]);
  const shots: number[] = [];
  for (let t = 1; t <= 240; t++) {
    const before = s.cool;
    s = svStep(s, null);
    if (s.cool > before) shots.push(t);
  }
  ok(shots[0] === 1 && shots.length === 16 && shots.every((t, i) => i === 0 || t - shots[i - 1]! === SV_FIRE_EVERY), `gun: with nothing held it fires on the first tick and every ${SV_FIRE_EVERY} after (${shots.slice(0, 4).join(", ")}…)`);
  const old = svStep(field([], {}, "normal", SWERVE_REV_LANCE), null);
  ok(old.bolts.length === 0, "gun: on swerveRev 4 nothing fires until Fire is held, as dealt");
  for (const level of SV_LEVEL_NAMES) {
    const seed = SWERVE_V5_DEAL[level][7]!;
    const plain = swerve5OracleRun(seed, level);
    // The same hands, with rev 4's Fire held on every steer, and a Fire press and release a tick after some.
    const fire = plain.events.map((e) => (e.k === SV_INPUT_STEER ? { ...e, c: 1 } : e));
    const game = swerveGame2(level, SWERVE_REV_AUTO);
    let a = game.init(seed);
    let b = game.init(seed);
    const at = new Map(plain.events.map((e) => [e.t, e]));
    const bt = new Map(fire.map((e) => [e.t, e]));
    let same = true;
    while (!a.ended) {
      a = game.step(a, at.get(a.tick + 1) ?? null);
      b = game.step(b, bt.get(b.tick + 1) ?? null);
      if (svCheckpointInts(a).join() !== svCheckpointInts(b).join()) same = false;
    }
    ok(same && a.score === b.score, `old input: ${level}: a log that still holds Fire plays the same run, tick for tick`);
    const r = replaySwerve2Run(seed, swerve2EncodeAsPhone(seed, level, fire, SWERVE_REV_AUTO), level, SWERVE_REV_AUTO);
    ok(r.score === plain.score && !r.flagged && !r.inputDiag.clamped && !r.inputDiag.dropped, `old input: ${level}: the server scores it the same, repairs nothing and flags nothing`);
  }
}

/* 4. The Lance. */
{
  const line = (n: number) => Array.from({ length: n }, (_, i) => ({ z: 200 + i * 60 }));
  const pays = [0, 1, 2, 3, 4, 6].map((n) => {
    const s = svStep(field(line(n), { charge: SV_CHARGE }), press(1));
    return `${s.lanceBreaks}:${s.cutPoints}:${s.fullCuts}`;
  });
  ok(pays.join() === "0:0:0,1:1:0,2:3:0,3:6:0,4:10:1,6:10:1", `Lance: one beam pays 1, 3, 6 and 10 for one, two, three and four or more (${pays.join(" ")})`);
  const short = svStep(field(line(4), { charge: SV_CHARGE - 1 }), press(1));
  ok(short.lances === 0 && short.cutPoints === 0 && short.charge === SV_CHARGE - 1, "Lance: a press before the charge is full does nothing");
  const behind = field([{ z: 300 }, { z: 350, kind: SV_IRON, r: 13 }, { z: 400 }], { charge: SV_CHARGE });
  ok(svLanceLine(behind).length === 1 && svStep(behind, press(1)).lanceBreaks === 1, "Lance: iron stops the beam, and the rocks behind it are not lit");
  let hit = field([{ z: 60, kind: SV_IRON, r: 13 }], { charge: SV_CHARGE });
  for (let i = 0; i < 8; i++) hit = svStep(hit, null);
  ok(hit.shields === 2 && hit.charge === 0, "Lance: touching a rock costs a shield and empties the charge");
  let four = field([{ z: 60, kind: SV_IRON, r: 13 }], { charge: SV_CHARGE }, "normal", SWERVE_REV_LANCE);
  for (let i = 0; i < 8; i++) four = svStep(four, null);
  ok(four.shields === 2 && four.charge === SV_CHARGE, "Lance: on swerveRev 4 the charge outlives the touch, as dealt");
  // Waiting costs: every column on the line is eaten a rock at a time by the gun once its iron is clear.
  for (const level of SV_LEVEL_NAMES) {
    const seed = SWERVE_V5_DEAL[level][3]!;
    const st = svSetup(seed, level, SWERVE_REV_AUTO);
    const waves = st.waves.map((w, i) => [w, i] as const);
    ok(waves.filter(([w]) => w.kind === SV_W_LANCE).every(([, i]) => st.rocks.filter((r) => r.wave === i && r.role === SV_ROLE_COLUMN).length === SV5.column[level]), `field: ${level}: every column has ${SV5.column[level]} rocks`);
    ok(waves.filter(([w]) => w.kind === SV_W_NEAR).every(([, i]) => {
      const near = st.rocks.filter((r) => r.wave === i && r.role === SV_ROLE_NEAR);
      return near.length >= SV5.nearPair && near.every((r) => r.kind === SV_IRON);
    }), `field: ${level}: every near-miss wave has at least two iron rocks, one either side of the way through`);
    if (level !== "easy") ok(st.rocks.filter((r) => r.role === SV_ROLE_GATE).length === waves.filter(([w]) => w.kind === SV_W_LANCE).length, `field: ${level}: an iron rock crosses in front of each column`);
    const [w, wi] = waves.find(([x]) => x.kind === SV_W_LANCE)!;
    // The ship is flown straight there and holds its shields: only the gun is on trial.
    let s = svInit(seed, level, SWERVE_REV_AUTO);
    const left: number[] = [];
    while (s.tick < w.z / 12 - 2) {
      s = { ...svStep(s, s.tick ? null : steer(1, w.x / 256, w.y / 256)), shields: 3, ended: 0 };
      left.push(s.setup.rocks.filter((r, i) => r.wave === wi && r.role === SV_ROLE_COLUMN && !s.gone[i]).length);
    }
    ok(left[0] === SV5.column[level] && left[left.length - 1]! < 4, `Lance: ${level}: a column left to the gun has fewer than four rocks by the time the ship is there (${left[left.length - 1]} of ${left[0]})`);
  }
  // What is lit is what is cut, all through a run.
  let shown = 0;
  let same = true;
  const run = swerve5OracleRun(SWERVE_V5_DEAL.normal[0]!, "normal");
  const at = new Map(run.events.map((e) => [e.t, e]));
  let s = svInit(SWERVE_V5_DEAL.normal[0]!, "normal", SWERVE_REV_AUTO);
  while (!s.ended) {
    // The tick a beam would fire on, with and without the press; a tick on which a bolt breaks a rock is no comparison.
    const next = at.has(s.tick + 1) ? null : svStep(s, null);
    if (next && next.gone.join() === s.gone.join() && next.extra.length === s.extra.length && next.extra.every((e, k) => e.gone === s.extra[k]!.gone)) {
      const lit = svLanceLine(next).length;
      if (svStep({ ...s, charge: SV_CHARGE }, press(s.tick + 1)).lanceBreaks - s.lanceBreaks !== lit) same = false;
      shown += lit ? 1 : 0;
    }
    s = svStep(s, at.get(s.tick + 1) ?? null);
  }
  ok(same && shown > 10, `Lance: the lit rocks are the beam's (${shown} moments with rocks in line)`);
}

/* 5. Playing safe is capped. */
{
  const play = (level: SvLevel, seed: number, skill: SkillLevel, dodge: boolean) => {
    const game = swerveGame2(level, SWERVE_REV_AUTO);
    const at = new Map(swerveReader({ game, seed, human: new Human("swerve", seed, skill) }, dodge).events!.map((e) => [e.t, e]));
    let s = game.init(seed);
    while (!s.ended) s = game.step(s, at.get(s.tick + 1) ?? null);
    return game.score(s);
  };
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
  const n = FULL ? 40 : 7;
  for (const level of SV_LEVEL_NAMES) {
    const seeds = SWERVE_V5_DEAL[level].slice(0, n);
    const safe = seeds.map((seed) => play(level, seed, "elite", true));
    ok(Math.max(...safe) <= 120, `safe: ${level}: a sure pair of hands that only dodges stays at 120 or below (${Math.max(...safe)})`);
    if (level !== "normal") continue;
    const bold = (["weak", "average", "good", "great"] as const).map((k) => mid(seeds.map((seed) => play(level, seed, k, false))));
    ok(bold.every((v, i) => i === 0 || v > bold[i - 1]!), `skill: ${level}: medians climb with skill (${bold.join(", ")})`);
    ok(bold[2]! > Math.max(...safe), `skill: ${level}: a good player who grazes and spends the Lance passes the best safe run (${bold[2]} to ${Math.max(...safe)})`);
  }
  const seed = SWERVE_V5_DEAL.normal[0]!;
  const game = swerveGame2("normal", SWERVE_REV_AUTO);
  let idle = game.init(seed);
  while (!idle.ended) idle = game.step(idle, null);
  ok(game.score(idle) === 0, "idle: a run with no input scores 0, whatever the gun breaks");
  const rnd = new Human("swerve-mash", seed, "weak");
  let mash = game.init(seed);
  while (!mash.ended) mash = game.step(mash, mash.tick % 12 ? null : mash.tick % 24 ? press(mash.tick + 1) : steer(mash.tick + 1, rnd.int(-SV_BOX_X, SV_BOX_X), rnd.int(-SV_BOX_Y, SV_BOX_Y)));
  ok(game.score(mash) <= 60, `mash: waving about and mashing the Lance scores little (${game.score(mash)})`);
}

/* 6. The parts, the words, the keys and the button. */
{
  ok(SV_STD_SPEC_V5.parts.map((p) => p.max).join() === "80,50,50,20", "parts: Shards 80, Near misses 50, Lance breaks 50, Untouched 20");
  // Every shard a rock spills counts whole, a split half's too: a big rock, its two halves, all collected.
  let s = field([{ z: 420, kind: SV_BIG, r: 16 }]);
  let spilt = 0;
  for (let i = 0; i < 80; i++) {
    const had = new Set(s.clouds.map((c) => `${c.z}:${c.x}`));
    s = svStep(s, null);
    for (const c of s.clouds) if (!had.has(`${c.z}:${c.x}`)) spilt += c.n;
  }
  const core = svStdParts({ ...s, ended: 1, shards: spilt })[0]!;
  ok(spilt >= 3 && core.points === Math.floor((SV5.shardsMax * spilt) / SV5.shardsFull), `shards: each one a rock or a fragment spills counts whole (${spilt})`);
  const help = PUZZLE_INSTRUCTIONS.swerve!;
  const how = JSON.stringify(help.how);
  ok(/hold for the engine, lift to drift/.test(how) && /sideways to roll, up to flip, down to boost/.test(how) && /lose all your speed/.test(how) && !/gun|Fire|blue button/.test(how), "help: the engine, the drift, the three flicks and what a hit costs are explained; no gun, Fire or Lance button (swerveRev 6)");
  ok(DESKTOP_KEYS.swerve!.every(([, w]) => w !== "fire" && w !== "Lance") && ["roll", "flip", "boost"].every((w) => DESKTOP_KEYS.swerve!.filter(([, x]) => x === w).length === 1), "keys: the roll, the flip and the boost have a key each; none fires anything (swerveRev 6)");
  ok(SV5_DISC > 44 && SV5_LANCE_AT.bottom - SV5_DISC / 2 >= 16 && Math.abs(SV5_LANCE_AT.right - SV4_FIRE_AT.right) < 12, "button: the Lance is larger, where the thumb held Fire, and clear of the foot of the play area");
  const stage = readFileSync(new URL("../src/puzzles/swerve.tsx", import.meta.url), "utf8");
  ok(/\{!auto && <button/.test(stage), "button: the stage draws no Fire button on swerveRev 5");
}

/* 7. The older stamps, recorded before this one was written. */
{
  // The digests of these runs on the code before swerveRev 5 (Easy, Normal, Hard, Expert), taken 26 Dec 2026.
  const OLD: readonly (readonly [number, readonly string[]])[] = [
    [SWERVE_REV_COMEBACK, ["dc080cf08b604e6e", "00a0082eb9f66390", "11ae669bcc549a74", "fb4f112c1d6f4278"]],
    [SWERVE_REV_FIELD, ["971653048115b6a0", "b771099570ed5157", "c1bb56b1bd204a83", "5b0dfc2168d4d014"]],
    [SWERVE_REV_LANCE, ["a2b8ed742650bf62", "8bc7d61295caf8be", "4c4325cdb5b63855", "c77b9d6bbfc4c57b"]],
  ];
  const states = (level: SvLevel, seed: number, rev: number) => {
    const { events } = swerve2OracleRun(seed, level, rev);
    const at = new Map(events.map((e) => [e.t, e]));
    const out: number[][] = [];
    let s = svInit(seed, level, rev);
    while (!s.ended) {
      s = svStep(s, at.get(s.tick + 1) ?? null);
      if (s.tick % 10 === 0 || s.ended) out.push(svCheckpointInts(s));
    }
    out.push(svStdParts(s).map((p) => p.points));
    return out;
  };
  for (const [rev, want] of OLD) for (const [i, level] of SV_LEVEL_NAMES.entries()) ok(digest(states(level, 4242 + i, rev)) === want[i], `older rounds: swerveRev ${rev} ${level} plays and scores exactly as before (${digest(states(level, 4242 + i, rev))})`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL swerve-auto-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swerve-auto-check: ${checks} checks${FULL ? " (full deal)" : ""}`);

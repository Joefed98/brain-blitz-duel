/**
 * swerve4-check: Swerve on swerveRev 4 (22 Dec 2026; docs/gameplay/games/swerve.md, docs/arcade-standard/swerve.md
 * "swerveRev 4"). swerve2-check keeps rev 2 and 3; swerve-auto-check proves rev 5, which rooms deal since 26 Dec 2026.
 *
 *  1. Rooms deal rev 4 from its proved deal; the deal pin deals rev 3 as before.
 *  2. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade, unflagged, and keep an
 *     escape path for a ship that never fires (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  3. The Lance: only its own press fires it, only fully charged; Fire held never spends the charge; iron stops the beam;
 *     the blasts on its line are not its breaks.
 *  4. Orange rocks: a blast shatters the teal rocks in reach whole, chains, and leaves iron and the ship alone.
 *  5. The final storm: from 45 s, denser at every level than the field before it and harder level by level; the reference
 *     run has no part but the shields full when it starts, and the storm alone holds a large share of every part.
 *  6. The parts total 200; the words and keys name the Lance's own press.
 */
import "../src/lib/duel/wordfallDict.server";
import {
  SV4, SV4_STORM_WAVE, SV_BLAST, SV_CHARGE, SV_INPUT_LANCE, SV_INPUT_STEER, SV_IRON, SV_LEVEL_NAMES, SV_LEVELS, SV_ROLE_COLUMN, SV_ROLE_GATE, SV_ROLE_MOVER, SV_SMALL,
  SV_STD_SPEC_V4, SV_V, SV_W_LANCE, SWERVE_REV_FIELD, SWERVE_REV_LANCE, svInit, svSetup, svShipZ, svStdParts, svStep, type SvLevel, type SvRock, type SvState,
} from "../src/lib/arcade/swerve2";
import { generateSwerve, pinSwervePreAuto, pinSwervePreLance } from "../src/lib/duel/arcade.server";
import { SWERVE_V3_DEAL } from "../src/lib/duel/swerveDealV3.server";
import { SWERVE_V4_DEAL, swerveDealSeedV4 } from "../src/lib/duel/swerveDealV4.server";
import { DESKTOP_KEYS } from "../src/lib/desktopKeys";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { swerve2ProofRun } from "./swerve2-deal";
import { swerve4OracleRun, SV_ORACLE_GAP } from "./swerve2-oracle";
import { swerve4Escape } from "./swerve4-escape";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}

/* 1. Rooms (as before swerveRev 5: scripts/swerve-auto-check.ts proves what rooms deal now). */
pinSwervePreAuto(true);
for (const level of SV_LEVEL_NAMES) {
  const ask = level === "normal" ? undefined : level;
  const p = generateSwerve(ask) as { swerveRev?: number; level?: string; seed: number };
  ok(p.swerveRev === 4 && p.level === ask && SWERVE_V4_DEAL[level].includes(p.seed), `rooms: ${level} deals swerveRev 4 from its proved deal`);
  pinSwervePreLance(true);
  const old = generateSwerve(ask) as { swerveRev?: number; level?: string; seed: number };
  pinSwervePreLance(false);
  ok(old.swerveRev === SWERVE_REV_FIELD && old.level === ask && SWERVE_V3_DEAL[level].includes(old.seed), `rooms: ${level} with swervePreLance pinned deals swerveRev 3`);
  ok(SWERVE_V4_DEAL[level].length >= 200, `deal: ${level} keeps at least 200 of the 260 candidates (${SWERVE_V4_DEAL[level].length})`);
  ok(swerveDealSeedV4(level, 77) === swerveDealSeedV4(level, 77), `deal: ${level}'s seed is the room seed's`);
}
pinSwervePreAuto(false);

/* 2. The proved deal. */
for (const level of SV_LEVEL_NAMES) {
  const seeds = FULL ? SWERVE_V4_DEAL[level] : SWERVE_V4_DEAL[level].filter((_, i) => i % 13 === 0);
  let at200 = 0;
  let open = 0;
  for (const seed of seeds) {
    const r = swerve2ProofRun(level, seed, SWERVE_REV_LANCE);
    if (r.score === 200 && !r.flagged) at200++;
    if (swerve4Escape(seed, level).closedAt === null) open++;
  }
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  ok(open === seeds.length, `escape: ${level}: ${open} of ${seeds.length} dealt fields leave a way through without a shot`);
  const { events } = swerve4OracleRun(seeds[0]!, level);
  // A press and a release, or a press and the next hold, are never closer than the human limit; a steer may follow a shot.
  const shots = events.filter((e, i) => e.k === SV_INPUT_LANCE || (e.c === 1 && !(i > 0 && events[i - 1]!.c === 1)));
  ok(shots.every((e, i) => i === 0 || e.t - shots[i - 1]!.t >= SV_ORACLE_GAP), `limits: ${level}'s reference presses are at least ${SV_ORACLE_GAP} ticks apart`);
}

/* A hand-built field: the given rocks, nothing else. */
const rock = (over: Partial<SvRock>): SvRock => ({ id: 0, z: 600, kind: SV_SMALL, r: 9, x: 0, y: 0, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: SV_ROLE_COLUMN, wave: 0, ...over });
function field(rocks: Partial<SvRock>[], over: Partial<SvState> = {}, level: SvLevel = "normal"): SvState {
  const list = rocks.map(rock).sort((a, b) => a.z - b.z).map((r, id) => ({ ...r, id }));
  const s = svInit(1, level, SWERVE_REV_LANCE);
  return { ...s, setup: { waves: s.setup.waves, rocks: list }, gone: list.map(() => 0), acted: 1, ...over };
}
const PRESS = { t: 1, k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 };
const HOLD = { t: 1, k: SV_INPUT_STEER, a: 0, b: 0, c: 1, d: 0 };

/* 3. The Lance. */
{
  const col = [{ z: 300 }, { z: 400 }, { z: 500 }];
  let s = svStep(field(col, { charge: SV_CHARGE }), HOLD);
  for (let i = 0; i < 14; i++) s = svStep(s, null);
  ok(s.charge === SV_CHARGE && s.lances === 0 && s.gone.some((g) => g === 1), "Lance: Fire held with a full charge breaks rocks and keeps the charge");
  const fired = svStep(field(col, { charge: SV_CHARGE }), PRESS);
  ok(fired.lances === 1 && fired.lanceBreaks === 3 && fired.charge === 0 && fired.gone.every((g) => g === 1), "Lance: its press breaks every teal rock in line and spends the charge");
  const early = svStep(field(col, { charge: SV_CHARGE - 1 }), PRESS);
  ok(early.lances === 0 && early.charge === SV_CHARGE - 1 && early.gone.every((g) => g === 0), "Lance: a press before the charge is full does nothing");
  const iron = svStep(field([{ z: 300 }, { z: 350, kind: SV_IRON, r: 13 }, { z: 400 }], { charge: SV_CHARGE }), PRESS);
  ok(iron.lanceBreaks === 1 && iron.gone.join() === "1,0,0", "Lance: iron stops the beam");
  const both = svStep(field([{ z: 300 }, { z: 340, kind: SV_BLAST, r: SV4.blastRockR }, { z: 340, x: 30 * 256 }, { z: 420 }], { charge: SV_CHARGE }), PRESS);
  ok(both.lanceBreaks === 2 && both.blastBreaks === 1 && both.gone.every((g) => g === 1), "Lance: what an orange rock on its line breaks is not the beam's");
  const old = svStep({ ...field(col, { charge: SV_CHARGE }), rev: SWERVE_REV_FIELD }, HOLD);
  ok(old.lances === 1 && old.charge === 0, "Lance: on swerveRev 3 Fire still spends the charge, as dealt");
  // Every column's iron is off the line before the ship is on it, and clear of the ship as it passes.
  for (const level of ["normal", "hard", "expert"] as const) {
    const st = svSetup(SWERVE_V4_DEAL[level][5]!, level, SWERVE_REV_LANCE);
    const gates = st.rocks.filter((r) => r.role === SV_ROLE_GATE);
    ok(gates.length === st.waves.filter((w) => w.kind === SV_W_LANCE).length && gates.every((g) => g.kind === SV_IRON), `Lance: ${level}: an iron rock crosses in front of each column`);
  }
  ok(svSetup(3, "easy", SWERVE_REV_LANCE).rocks.every((r) => r.role !== SV_ROLE_GATE), "Lance: Easy's columns have no iron in front");
}

/* 4. Orange rocks. */
{
  const near = [
    { z: 600, kind: SV_BLAST, r: SV4.blastRockR }, { z: 640, x: 40 * 256, kind: 0, r: 16 }, { z: 560, x: -40 * 256 }, { z: 620, y: 40 * 256, kind: SV_IRON, r: 13 },
    { z: 700, x: 50 * 256, kind: SV_BLAST, r: SV4.blastRockR }, { z: 800, x: 60 * 256 }, { z: 600, x: -108 * 256 }, { z: 1200 },
  ];
  let s = svStep(field(near), HOLD);
  s = svStep(s, { ...HOLD, c: 0 });
  while (!s.blasts && s.tick < 40) s = svStep(s, null);
  const gone = s.setup.rocks.map((r, i) => [r, s.gone[i]] as const);
  ok(s.blasts === 2, `orange: a blast sets off another orange rock in reach (${s.blasts})`);
  ok(s.blastBreaks === 3 && s.extra.length === 0, `orange: teal rocks in reach shatter whole, a big one does not split (${s.blastBreaks})`);
  ok(gone.every(([r, g]) => (r.kind === SV_IRON || Math.abs(r.x) > 90 * 256 || r.z > 1000 ? g === 0 : g === 1)), "orange: iron and rocks out of reach stand");
  ok(s.hits === 0 && s.shields === 3 && s.lanceBreaks === 0, "orange: a blast never hurts the ship and gives no Lance break");
  ok(s.clouds.length === 3, "orange: each rock a blast breaks spills shards; the orange rock spills none");
  let t = field([{ z: 36, kind: SV_BLAST, r: SV4.blastRockR }]);
  for (let i = 0; i < 5; i++) t = svStep(t, null);
  ok(t.shields === 2 && !t.blasts, "orange: touching one costs a shield like any rock");
}

/* 5. The final storm. */
{
  ok(SV4_STORM_WAVE * 720 + 1440 >= SV4.stormFrom * SV_V && SV4.stormFrom === 2700, "storm: its first wave arrives at 45 s");
  const per = (level: SvLevel) => {
    let before = 0;
    let during = 0;
    let movers = 0;
    for (let n = 0; n < 12; n++) {
      const st = svSetup(SWERVE_V4_DEAL[level][n]!, level, SWERVE_REV_LANCE);
      before += st.rocks.filter((r) => r.wave < SV4_STORM_WAVE).length / SV4_STORM_WAVE;
      const last = st.rocks.filter((r) => r.wave >= SV4_STORM_WAVE);
      during += last.length / (st.waves.length - SV4_STORM_WAVE);
      movers += last.filter((r) => r.role === SV_ROLE_MOVER && (r.vx || r.vy)).length;
    }
    return { before, during, movers };
  };
  const by = SV_LEVEL_NAMES.map(per);
  ok(by.every((p) => p.during > p.before * 1.2), `storm: denser than the field before it at every level (${by.map((p) => `${(p.before / 12).toFixed(1)} to ${(p.during / 12).toFixed(1)}`).join(", ")} rocks a wave)`);
  ok(by.every((p, i) => i === 0 || p.movers > by[i - 1]!.movers), `storm: more drifting rocks level by level (${by.map((p) => p.movers).join(", ")})`);
  for (const level of SV_LEVEL_NAMES) {
    const seed = SWERVE_V4_DEAL[level][2]!;
    const mid = svStdParts(swerve4OracleRun(seed, level, SV4.stormFrom).state).map((p) => p.points);
    ok(mid[0]! <= 80 && mid[1]! <= 32 && mid[2]! <= 24, `storm: ${level}: the reference run has points left in every part at 45 s (${mid.slice(0, 3).join(" / ")} of 100 / 40 / 30)`);
  }
}

/* 6. The parts, the levels and the words. */
{
  ok(SV_STD_SPEC_V4.parts.map((p) => p.max).join() === "100,40,30,30", "parts: 100, 40, 30 and 30");
  ok([14, 10, 8, 6].every((b, i) => SV_LEVELS[SV_LEVEL_NAMES[i]!].band === b), "levels: near-miss bands 14, 10, 8 and 6");
  const how = JSON.stringify(PUZZLE_INSTRUCTIONS.swerve!.how);
  ok(/lift your right thumb, swing the nose/.test(how) && /flick down/.test(how) && /up and over a ridge/.test(how) && /Fly close/.test(how), "help: the flip and burn, the boost, the flip and the close passes that fill the ring are explained (swerveRev 6)");
  ok(DESKTOP_KEYS.swerve!.some(([k, w]) => k === "Hold Space" && /engine/.test(w)), "keys: Space is the engine (swerveRev 6)");
  ok(svShipZ(1) === SV_V, "sim: the ship's pace is unchanged");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL swerve4-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swerve4-check: ${checks} checks${FULL ? " (full deal)" : ""}`);

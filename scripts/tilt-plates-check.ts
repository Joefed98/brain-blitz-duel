/**
 * tilt-plates-check (22 Dec 2026): Tilt tiltRev 15, pressure plates (docs/gameplay/games/tilt.md,
 * docs/arcade-standard/tilt.md "tiltRev 15"; src/lib/arcade/tiltPlates.ts).
 *
 *  1. The deal: rooms deal tiltRev 15 from the proved list at every level; the pin tiltPrePlates deals tiltRev 14.
 *  2. The proof: the stored witnesses replay to exactly 200 through the server (every 10th by default, all at full depth).
 *  3. The mazes: Easy and Normal are tiltRev 14's exactly; Hard's and Expert's pieces by level; on every plate maze both
 *     cups and no start lie beyond the gates, and the dish and the key can be reached before what they open.
 *  4. The dish: a gentle lean keeps a marble in from any side, a full lean rolls it out, short full-lean taps (the
 *     keyboard's) keep it in.
 *  5. The gate: open while a marble is seated; never shut on a marble in the gateway; locked once one is right through.
 *  6. The end of a run: two falls on one tick, a cup reached on the last tick, no pay for going over the same ground.
 *  7. The drawn dish and gate against the sim's.
 *   bun scripts/tilt-plates-check.ts
 */
import * as T from "../src/lib/arcade/tilt";
import * as P from "../src/lib/arcade/tiltPlates";
import type { Maze, TiltLevel, TiltState } from "../src/lib/arcade/tilt";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { TILT_DEAL_PLATES } from "../src/lib/duel/tiltDealPlates.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { platePieces } from "../src/lib/three/games/tilt3dLayout";
import { FULL_DEPTH } from "./check-depth";
import { checkBank, BANK_LEVELS } from "./strategy-deal-lib";
import { TILT_PLATES_BANK } from "./tilt-plates-deal";

let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const json = JSON.stringify;
const levelOf = (l: string) => (l === "normal" ? undefined : (l as TiltLevel));

console.log("1. The deal");
for (const level of BANK_LEVELS)
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("tilt", level === "normal" ? undefined : ({ level } as never)) as unknown as { seed: number; tiltRev: number; level?: string };
    // tiltRev 16 since 2 Jan 2027 (tilt-timed-check); the pin deals tiltRev 15.
    const before = () => withDealOptions({ pins: ["arcadePreDifficulty"] }, deal);
    const now = withSeededRandom(2200 + n, before);
    const again = withSeededRandom(2200 + n, before);
    const old = withSeededRandom(2200 + n, () => withDealOptions({ pins: ["tiltPrePlates"] }, deal));
    ok(now.tiltRev === 15 && TILT_DEAL_PLATES[level].includes(now.seed), `${level} ${n}: rooms deal tiltRev 15 from its proved list`);
    ok(now.level === (level === "normal" ? undefined : level), `${level} ${n}: the level is stamped off Normal only`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.tiltRev === 14, `${level} ${n}: tiltPrePlates deals tiltRev 14`);
  }

console.log("2. The proof");
{
  const r = checkBank(TILT_PLATES_BANK, FULL_DEPTH ? 1 : 10);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed >= 48, `stored runs were replayed (${r.replayed})`);
  console.log(`  ${r.replayed} of ${r.stored} witnesses replayed to exactly 200`);
}

console.log("3. The mazes");
/** The cells a marble starting at `from` reaches with these gates open. */
function reach(m: Maze, from: number, openGates: number): Set<number> {
  const shut = new Set<string>();
  const G = m.gates ?? [];
  for (let k = 0; 2 * k < G.length; k++)
    if (!(openGates & (1 << k))) {
      const a = G[2 * k]!;
      const b = T.tiltCellStep(m, a, G[2 * k + 1]!);
      shut.add(`${a},${b}`).add(`${b},${a}`);
    }
  const seen = new Set([from]);
  const queue = [from];
  for (let q = 0; q < queue.length; q++)
    for (let d = 0; d < 4; d++) {
      const c = T.tiltOpenNeighbour(m, queue[q]!, d);
      if (c < 0 || seen.has(c) || shut.has(`${queue[q]},${c}`)) continue;
      seen.add(c);
      queue.push(c);
    }
  return seen;
}
for (const level of ["normal", "easy"] as const)
  for (const seed of TILT_DEAL_PLATES[level].slice(0, 12)) ok(json(P.tiltMazesPlates(seed, levelOf(level))) === json(T.tiltMazesLean(seed, levelOf(level))), `${level} ${seed}: tiltRev 14's own mazes and pars`);
for (const seed of TILT_DEAL_PLATES.easy) ok(P.tiltMazesPlates(seed, "easy").every((m) => (m.start2 ?? -1) < 0 && !m.pits.length && !(m.ice ?? []).some(Boolean) && !m.plates && m.keys?.length === 1), `easy ${seed}: one marble and keys, no ice, holes or plates`);
for (const seed of TILT_DEAL_PLATES.normal) ok(P.tiltMazesPlates(seed).every((m, i) => (m.start2 ?? -1) >= 0 === (i === 2) && !m.plates), `normal ${seed}: the amber marble on maze 3 only, no plates`);
const plateMazes: Maze[] = [];
for (const level of ["hard", "expert"] as const) {
  ok(json(GAME_LEVELS.tilt!.levels[level]!.settings) === json(P.tiltV16LevelSettings(level)), `${level}: the level registry is the sim's own settings`);
  for (const seed of TILT_DEAL_PLATES[level]) {
    const list = P.tiltMazesPlates(seed, level);
    const specs = P.TILT_LEVELS_V15[level];
    ok(list.length === specs.length, `${level} ${seed}: ${specs.length} mazes`);
    list.forEach((m, i) => {
      const spec = specs[i]!;
      const at = `${level} ${seed} maze ${i + 1}`;
      const keys = m.keys?.length ?? 0;
      ok(m.n === spec.n && m.pits.length === spec.pits && (m.ice ?? []).some(Boolean) === spec.ice > 0, `${at}: its size, holes and ice`);
      ok((m.start2 ?? -1) >= 0 === (spec.layout !== "precision") && (m.plates?.length ?? 0) === (spec.layout === "cooperation" ? 1 : 0) && (m.gates?.length ?? 0) === 2 * (keys + (m.plates?.length ?? 0)), `${at}: its marbles, plate and gates`);
      if (!m.plates) return;
      plateMazes.push(m);
      for (let g = 0; 2 * g < m.gates!.length; g++) {
        const far = P.tiltBeyond(m, g);
        ok(far.has(m.exit) && far.has(m.exit2!) && !far.has(m.start) && !far.has(m.start2!), `${at}: both cups and neither start beyond gate ${g + 1}`);
      }
      // Whatever order it is played in, neither marble is ever shut out: each opener is reached by both before its gate.
      let open = 0;
      const all = (1 << (m.gates!.length / 2)) - 1;
      for (let turn = 0; turn < 3 && open !== all; turn++)
        [...(m.keys ?? []), ...m.plates].forEach((c, g) => {
          if ([m.start, m.start2!].every((from) => reach(m, from, open).has(c))) open |= 1 << g;
        });
      ok(open === all, `${at}: both marbles can reach what opens every gate`);
      ok([[m.start, m.exit], [m.start2!, m.exit2!]].every(([a, b]) => reach(m, a!, all).has(b!)), `${at}: every marble reaches its cup`);
      ok(![...m.pits, m.start, m.start2!, m.exit, m.exit2!].includes(m.plates[0]!) && !m.ice![m.plates[0]!], `${at}: the dish is clear of holes, ice, starts and cups`);
      ok((m.par ?? 0) > 0 && m.par! < T.TILT_RUN_TICKS, `${at}: a par inside the run`);
    });
  }
}
console.log(`  ${plateMazes.length} plate mazes read`);

console.log("4. The dish");
/** A Hard run with maze 2 (its first plate) in play, the blue marble in the dish. */
function seated(seed: number): { s: TiltState; m: Maze; game: ReturnType<typeof P.tiltPlatesGame> } {
  const game = P.tiltPlatesGame("hard");
  const s = T.tiltEnterMaze(game.init(seed), 1);
  const m = s.list[1]!;
  const p = T.tiltCellCentre(m, m.plates![0]!);
  return { s: { ...s, x: p.x, y: p.y, vx: 0, vy: 0 }, m, game };
}
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const seeds = TILT_DEAL_PLATES.hard.slice(0, FULL_DEPTH ? 120 : 24);
for (const seed of seeds) {
  const { s: from, m, game } = seated(seed);
  const [wx, wy] = DIRS[P.tiltDishWay(m, m.plates![0]!)]!;
  const lean = (x: number, y: number, ticks: number, tap = 0): number => {
    let s = from;
    for (let t = 0; t < ticks; t++) {
      const on = !tap || t % (tap * 4) < tap;
      const [lx, ly] = on ? [x, y] : [0, 0];
      s = game.step(s, (s.lx ?? 0) !== lx || (s.ly ?? 0) !== ly ? T.tiltLeanEvent(lx, ly, s.tick + 1) : null);
      if (!(s.plateDown ?? 0)) return t + 1;
    }
    return 0;
  };
  const soft = P.TILT_PLATE.hold - 4;
  ok(DIRS.every(([x, y]) => lean(x * soft, y * soft, 240) === 0), `${seed}: a lean of ${soft} never unseats the marble`);
  const out = lean(wx * T.TILT_LEAN_R, wy * T.TILT_LEAN_R, 120);
  ok(out > 6 && out <= 60, `${seed}: a full lean the dish's way out unseats it (${out} ticks)`);
  ok(lean(wx * T.TILT_LEAN_R, wy * T.TILT_LEAN_R, 240, 5) === 0, `${seed}: short full-lean taps (the keyboard's, 5 ticks in 20) keep it seated`);
}
{
  const { m } = seated(seeds[0]!);
  const p = T.tiltCellCentre(m, m.plates![0]!);
  const rim = P.TILT_PLATE.rim * 256;
  ok(P.tiltDishOffset(m, p.x + rim, p.y) && !P.tiltDishOffset(m, p.x + rim + 1, p.y) && !P.tiltDishOffset(m, p.x + rim, p.y + rim), "the dish catches exactly inside its round rim");
}
// The other marble does move under those taps: a level's worth of short taps carries it a cell and more.
{
  let moved = 0;
  for (const seed of seeds) {
    const { s: from, game } = seated(seed);
    moved = Math.max(moved, ...DIRS.map(([x, y]) => {
      let s = from;
      for (let t = 0; t < 180; t++) {
        const on = t % 20 < 5 ? 64 : 0;
        s = game.step(s, (s.lx ?? 0) !== x * on || (s.ly ?? 0) !== y * on ? T.tiltLeanEvent(x * on, y * on, s.tick + 1) : null);
      }
      return s.plateDown ? Math.abs(s.b!.x - from.b!.x) + Math.abs(s.b!.y - from.b!.y) : 0;
    }));
  }
  ok(moved > 24 * 256, `short taps move the other marble while the first stays in the dish (${Math.round(moved / 256)} px)`);
}

console.log("5. The gate");
for (const seed of seeds) {
  const { s, m } = seated(seed);
  const g = m.keys?.length ?? 0;
  const bit = 1 << g;
  const gc = m.gates![2 * g]!;
  const gd = m.gates![2 * g + 1]!;
  const [dx, dy] = DIRS[gd]!;
  const c = T.tiltCellCentre(m, gc);
  const dish = T.tiltCellCentre(m, m.plates![0]!);
  /** A place `along` FP from the gate's line, beyond it when positive. */
  const by = (along: number) => ({ x: c.x + dx * (m.cs / 2 + along), y: c.y + dy * (m.cs / 2 + along) });
  const far = T.tiltCellCentre(m, m.start);
  const plates = (from: TiltState, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const t = { ...from };
    P.stepPlates(t, m, [a, b]);
    return t;
  };
  const shut = plates(s, far, by(-m.br));
  ok(!((shut.keysGot ?? 0) & bit), `${seed}: no marble in the dish, the gate is shut`);
  const held = plates(shut, dish, by(-m.br));
  ok((held.keysGot ?? 0) & bit && !held.plateLock, `${seed}: a marble in the dish opens it, unlocked`);
  const straddle = plates(held, far, by(0));
  ok((straddle.keysGot ?? 0) & bit && !straddle.plateLock, `${seed}: it never shuts on a marble in the gateway, and does not lock`);
  ok((plates(held, far, by(m.br - 1)).keysGot ?? 0) & bit && !plates(held, far, by(m.br - 1)).plateLock, `${seed}: a marble a hair short of through still holds it, unlocked`);
  ok(!((plates(straddle, far, by(-m.br)).keysGot ?? 0) & bit), `${seed}: backing out lets it shut`);
  const through = plates(straddle, far, by(m.br));
  ok(through.plateLock === 1 && (through.keysGot ?? 0) & bit, `${seed}: right through locks it open`);
  ok((plates(through, far, far).keysGot ?? 0) & bit, `${seed}: locked open for the rest of the maze`);
  const next = T.tiltEnterMaze({ ...through }, 3);
  ok(!next.plateLock && !next.keysGot, `${seed}: the next maze starts with its gates shut`);
}

console.log("6. The end of a run");
for (const seed of seeds.slice(0, 12)) {
  const { s, m, game } = seated(seed);
  const pit = T.tiltCellCentre(m, m.pits[0]!);
  const both = game.step({ ...s, x: pit.x, y: pit.y, b: { ...s.b!, x: pit.x, y: pit.y, vx: 0, vy: 0 } }, null);
  const a0 = T.tiltCellCentre(m, m.start);
  const b0 = T.tiltCellCentre(m, m.start2!);
  ok(both.falls === 2 && both.x === a0.x && both.y === a0.y && both.b!.x === b0.x && both.b!.y === b0.y && both.ended === 0, `${seed}: two falls on one tick send each marble to its own start and the run goes on`);
}
{
  // A witness's last maze ends the run; the same run moved so its last crossing falls on the buzzer's tick still counts.
  const seed = TILT_DEAL_PLATES.easy[0]!;
  const game = P.tiltPlatesGame("easy");
  const start = game.init(seed);
  const last = start.list.length - 1;
  const m = start.list[last]!;
  const [dx, dy] = DIRS[m.exitDir]!;
  const c = T.tiltCellCentre(m, m.exit);
  const all = (1 << (m.keys?.length ?? 0)) - 1;
  const near = (tick: number): TiltState => ({ ...T.tiltEnterMaze({ ...start, mazes: last, tick }, last), acted: 1, keysGot: all, x: c.x + dx * (m.cs / 2 - 1), y: c.y + dy * (m.cs / 2 - 1), vx: dx * 300, vy: dy * 300 });
  const on = game.step(near(T.TILT_RUN_TICKS - 1), null);
  ok(on.tick === T.TILT_RUN_TICKS && on.mazes === last + 1 && game.isOver(on), "a marble into its cup on the last tick finishes the maze");
  const held = { ...near(T.TILT_RUN_TICKS - 1), ...T.tiltCellCentre(m, m.start), vx: 0, vy: 0 };
  const late = game.step(held as TiltState, null);
  ok(game.isOver(late) && late.mazes === last && game.step(late, null) === late, "one still on the table at the buzzer does not, and nothing moves after it");
}
for (const level of ["normal", "hard", "expert"] as const) {
  // The same lean to and fro pays for the nearest the marbles have been, never for the ground covered.
  const game = P.tiltPlatesGame(levelOf(level));
  for (const seed of TILT_DEAL_PLATES[level].slice(0, 6)) {
    let s = game.init(seed);
    let best = 0;
    let down = false;
    let early = 0;
    while (!game.isOver(s)) {
      const k = Math.trunc(s.tick / 45) % 4;
      s = game.step(s, s.tick % 45 === 0 ? T.tiltLeanEvent(DIRS[k]![0] * 64, DIRS[k]![1] * 64, s.tick + 1) : null);
      const now = game.score(s);
      if (now < best) down = true;
      best = Math.max(best, now);
      if (s.tick === T.TILT_RUN_TICKS / 2) early = now;
    }
    ok(!down, `${level} ${seed}: rocking to and fro, the score never drops`);
    ok(best < 200 && best >= early, `${level} ${seed}: rocking to and fro is no perfect run (${best})`);
  }
  const s = game.init(TILT_DEAL_PLATES[level][0]!);
  const all = s.list.length;
  let sum = -1;
  for (let mazes = 0; mazes <= all; mazes++)
    for (let prog = 0; prog <= (mazes < all ? T.TILT_S_PROGRESS_SCALE : 0); prog += 50) {
      const p = P.tiltPlateParts({ ...s, mazes, progMaze: mazes, prog, parsMet: mazes });
      ok(p.core + p.par === p.total && p.total <= 200, `${level}: ${mazes} mazes and ${prog}: the parts add up (${p.core} + ${p.par} = ${p.total})`);
      ok(p.core >= sum || prog === 0, `${level}: progress never lowers the core`);
      sum = p.core;
    }
  ok(P.tiltPlateParts({ ...s, mazes: all, parsMet: all }).total === 200, `${level}: every maze within par is 200`);
}

console.log("7. The drawing");
for (const m of plateMazes.slice(0, 40)) {
  const o = (m.n * m.cs) / 512;
  const s = { ...P.tiltPlatesGame("hard").init(seeds[0]!), plateLock: 0, plateDown: 0, keysGot: 0 };
  const [p] = platePieces(m, s);
  const c = T.tiltCellCentre(m, m.plates![0]!);
  ok(Math.abs(p!.x - (c.x / 256 - o)) < 0.01 && Math.abs(p!.y - (c.y / 256 - o)) < 0.01 && Math.abs(p!.rim - P.TILT_PLATE.rim) <= 2, "the 3D dish is on its cell's centre, its rim within 2 px of the sim's");
  const g = m.keys?.length ?? 0;
  ok(p!.gate === "shut" && platePieces(m, { ...s, keysGot: 1 << g })[0]!.gate === "held" && platePieces(m, { ...s, keysGot: 1 << g, plateLock: 1 })[0]!.gate === "locked", "the gate's mark reads shut, held and locked");
}

if (failures.length) {
  console.log(`\nFAIL tilt-plates-check: ${failures.length} of ${checks}`);
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`\nPASS tilt-plates-check: ${checks} checks`);

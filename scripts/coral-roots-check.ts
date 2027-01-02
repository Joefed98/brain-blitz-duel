/**
 * Coral Pop bubbleRev 16 (coral roots, Stage 1; docs/gameplay/games/bubble.md, docs/arcade-standard/bubble.md):
 *  1. The deal: with bubblePreShots pinned (rooms deal bubbleRev 17 since 2 Jan 2027, coral-shots-check) every level deals
 *     bubbleRev 16 on a seed of its proved bank; bubblePreRoots deals bubbleRev 15 still.
 *  2. The proof: stored runs replay through the server to exactly 200, every part full, each input 36 ticks or more after
 *     the gun is free (HUMAN_LIMITS allow 24). A sample of each level; every one with --full.
 *  3. The reef: the agreed colours, six chests that never touch, every bubble held at the start, the level's roots and
 *     links, one-bubble gaps no shot passes, and a queue of ordinary colours in even bags.
 *  4. The rules: only a standing root holds; a cut root is gone; a stray shot falls away; the swap; the aim preview is
 *     the shot's own landing; a fast shot lands where a slow one does; the shot in the air at the buzzer lands.
 *  5. Scoring: three parts to exactly 200, rounded once; shots fired never add; a lost reef keeps what it earned.
 *  6. bubbleRev 15 and earlier carry none of the new state and refuse the swap. Help, levels and stamps read bubbleRev 17.
 *
 *   bun scripts/coral-roots-check.ts [--full]
 */
import { checkInputEvents, decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import * as B from "../src/lib/arcade/bubble";
import { stdRoundOnce } from "../src/lib/arcade/arcadeStandard";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { BUBBLE_DEAL_V16 } from "../src/lib/duel/bubbleDealV16.server";
import { replayBubbleRun } from "../src/lib/duel/bubble";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { CORAL_BANK, coralRunString } from "./coral-roots-deal";
import { shotAt } from "./coral-roots-oracle";
import { BANK_LEVELS, candidateSeed, checkBank, readWitnesses, type BankLevel } from "./strategy-deal-lib";
import { FULL_DEPTH } from "./check-depth";

type S = B.BubState;
let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const { BUB_COLS: W, BUB_CHEST: CHEST, BUB_V16_LEVELS: LV } = B;
const cellsOf = (s: S) => s.grid.flatMap((v, i) => (v ? [i] : []));
const touching = (a: number, b: number) => {
  const [ra, rb] = [Math.floor(a / W), Math.floor(b / W)];
  const dx = B.bubCellX(ra, a % W) - B.bubCellX(rb, b % W);
  const dy = B.bubCellY(ra, 0) - B.bubCellY(rb, 0);
  return a !== b && dx * dx + dy * dy <= 36 * 36;
};
const shoot = (t: number, half: number, c = 0): ArcadeInputEvent => ({ t, k: B.BUB_INPUT_SHOT, ...shotAt(half), c, d: 0 }) as ArcadeInputEvent;
const swapAt = (t: number): ArcadeInputEvent => ({ t, k: B.BUB_INPUT_SWAP, a: 0, b: 0, c: 0, d: 0 }) as ArcadeInputEvent;

console.log("1. The deal");
for (const level of BANK_LEVELS) {
  const opts = level === "normal" ? undefined : { level };
  const bank = new Set(BUBBLE_DEAL_V16[level]);
  ok(bank.size === CORAL_BANK.want, `${level}: ${CORAL_BANK.want} different proved seeds (${bank.size})`);
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("bubble", opts as never) as unknown as { seed: number; bubbleRev: number };
    const before = () => withDealOptions({ pins: ["bubblePreShots"] }, deal); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17): bubbleRev 16 as rooms dealt it
    const now = withSeededRandom(1600 + n, before);
    const again = withSeededRandom(1600 + n, before);
    const old = withSeededRandom(1600 + n, () => withDealOptions({ pins: ["bubblePreRoots"] }, deal));
    ok(now.bubbleRev === 16 && bank.has(now.seed), `${level} ${n}: bubblePreShots deals bubbleRev 16 on a proved seed`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.bubbleRev === 15, `${level} ${n}: bubblePreRoots deals bubbleRev 15`);
  }
}

console.log("2. The proof");
{
  const r = checkBank(CORAL_BANK, FULL_DEPTH ? 1 : 12);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  console.log(`  ${r.replayed} of ${r.stored} stored runs replayed to exactly 200`);
}

console.log("3. The reef");
const AGREED = { easy: 3, normal: 5, hard: 5, expert: 6 } as const;
for (const level of BANK_LEVELS) {
  const lv = LV[level];
  const game = B.bubbleGameFor(16, level);
  ok(lv.colours === AGREED[level], `${level}: the agreed ${AGREED[level]} colours`);
  let held = 0;
  for (const seed of BUBBLE_DEAL_V16[level].slice(0, 40)) {
    const s = game.init(seed) as S;
    const cells = cellsOf(s);
    const chests = cells.filter((i) => s.grid[i] === CHEST);
    ok(chests.length === 6 && !chests.some((a) => chests.some((b) => touching(a, b))), `${level} ${seed}: six chests apart`);
    ok(new Set(cells.filter((i) => s.grid[i] !== CHEST).map((i) => s.grid[i])).size === lv.colours, `${level} ${seed}: ${lv.colours} colours in the reef`);
    ok(s.roots!.length === 3 - lv.rootless && s.roots!.every((r) => r < W && s.grid[r] && s.grid[r] !== CHEST), `${level} ${seed}: ${3 - lv.rootless} roots, each on a coloured ceiling bubble`);
    ok(B.bubV16Loose(s.grid, s.roots!).length === 0, `${level} ${seed}: everything is held at the start`);
    ok(s.origTotal === cells.length - 6 && s.startCount === s.origTotal, `${level} ${seed}: the reef counts its coloured bubbles`);
    ok(s.queue.length === B.BUB_QUEUE && s.queue.every((v) => v > 0 && v !== CHEST && v !== B.BUB_JOKER && v !== B.BUB_BOMB && v !== B.BUB_LINE), `${level} ${seed}: ordinary bubbles only`);
    for (let at = 0; at + 2 * lv.colours <= B.BUB_QUEUE; at += 2 * lv.colours) {
      const bag = s.queue.slice(at, at + 2 * lv.colours);
      ok(new Set(bag).size === lv.colours && bag.every((v) => bag.filter((w) => w === v).length === 2), `${level} ${seed}: every colour twice in each ${2 * lv.colours}`);
    }
    // Cutting one root: single-root levels drop exactly one section; linked ones hold some of it up from beside.
    let dropsOwn = 0;
    for (const root of s.roots!) {
      const rest = s.roots!.filter((r) => r !== root);
      const falls = B.bubV16Loose(s.grid, rest).length;
      dropsOwn += falls;
    }
    if (!lv.links) ok(dropsOwn === cells.length, `${level} ${seed}: each section hangs from its own root alone`);
    else if (dropsOwn < cells.length) held++;
  }
  if (lv.links) ok(held >= 20, `${level}: linked sections hold each other up (${held} of 40)`);
  // The levels' mirror for the game page.
  const mirror = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: object }> }>).bubble!.levels[level];
  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(B.BUB_V17_LEVELS[level]), `${level}: gameLevels.ts copies BUB_V17_LEVELS`); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17)
}

console.log("4. The rules");
const G = B.bubbleGameFor(16);
const SEED = BUBBLE_DEAL_V16.normal[0]!;
const settle = (s: S): S => {
  while (s.flightColour && !G.isOver(s)) s = G.step(s, null) as S;
  return s;
};
{
  // A hand-made reef: a root's pair of one colour, a column under it, a chest at its foot, and a section beside.
  const base = G.init(SEED) as S;
  const grid = base.grid.map(() => 0);
  const put = (r: number, c: number, v: number) => (grid[r * W + c] = v);
  put(0, 4, 1); put(1, 4, 1); put(2, 4, 2); put(3, 4, 3); put(4, 4, CHEST); put(0, 8, 2); put(1, 8, 3);
  const made: S = { ...base, grid, roots: [4, 8], orig: grid.map((v) => (v ? 1 : 0)), origTotal: 6, origCleared: 0, startCount: 6 };
  const out = B.bubV16Landing(grid, [4, 8], 5, 1);
  ok(out.popped.length === 3 && out.roots.join() === "8", "popping a root's bubble cuts the root");
  ok(out.fallen.length === 3 && out.fallen.includes(4 * W + 4), "everything it held falls, the chest too");
  ok(out.grid.filter(Boolean).length === 2, "the section on the other root stays");
  const again = B.bubV16Landing(out.grid, out.roots, 4, 2);
  ok(again.fallen.join() === "4" && !again.grid[4], "a cut root never holds again: a shot that sticks there falls away");
  // Fired for real: straight up beside the chest's column, aimed by the sim's own landing.
  let aimed: number | null = null;
  for (let h = -150; h <= 150 && aimed === null; h++) if (B.bubV16Aim(grid, 0, shotAt(h).a, shotAt(h).b)?.cell === 5) aimed = h;
  ok(aimed !== null, "the root's bubble can be reached");
  if (aimed !== null) {
    let s: S = { ...made, queue: [1, 2, ...base.queue.slice(2)] };
    s = settle(G.step(s, shoot(1, aimed)) as S);
    ok(s.origCleared === 4 && s.chests === 1 && s.popped === 3 && s.dropped === 3, `each of the reef's own bubbles counts once, the shot never (${s.origCleared})`);
    ok(s.shots === 1 && s.roots!.join() === "8", "one shot, one root left");
    const miss = settle(G.step(s, shoot(s.tick + 1, 0)) as S);
    ok(miss.origCleared === 4 && miss.shots === 2, "a shot that hits nothing adds nothing");
  }
}
{
  const s0 = G.init(SEED) as S;
  const s1 = G.step(s0, swapAt(1)) as S;
  ok(s1.queue[0] === s0.queue[1] && s1.queue[1] === s0.queue[0] && s1.queue.slice(2).join() === s0.queue.slice(2).join() && s1.swaps === 1, "the swap changes the loaded and next bubbles over, nothing else");
  ok(s1.shots === 0 && s1.queueAt === 0, "a swap costs no shot");
  const s2 = G.step(s1, swapAt(2)) as S;
  ok(s2.queue.join() === s0.queue.join(), "swapping twice puts them back");
  const flying = G.step(s0, shoot(1, 0)) as S;
  ok((G.step(flying, swapAt(2)) as S).queue.join() === flying.queue.join(), "no swap while a shot is in the air");
  ok(checkInputEvents([swapAt(5)], B.BUB_RUN_TICKS, B.bubbleInputRangesFor(16)).ok, "bubbleRev 16 takes the swap");
  for (const rev of [2, 11, 12, 13, 14, 15]) ok(!checkInputEvents([swapAt(5)], B.BUB_RUN_TICKS, B.bubbleInputRangesFor(rev)).ok, `bubbleRev ${rev} refuses it`);
}
for (const level of BANK_LEVELS) {
  const game = B.bubbleGameFor(16, level);
  for (const seed of BUBBLE_DEAL_V16[level].slice(0, 3)) {
    let s = game.init(seed) as S;
    for (let n = 0; n < 14 && !game.isOver(s); n++) {
      const half = ((seed ^ (n * 7919)) % 141) - (n % 2 ? 0 : 70);
      const { a, b } = shotAt(half);
      const seen = B.bubV16Forecast(s, a, b);
      const was = s;
      const [slow, fast] = [0, 2].map((c) => {
        let x = game.step(was, shoot(was.tick + 1, half, c)) as S;
        while (x.flightColour && !game.isOver(x)) x = game.step(x, null) as S;
        return x;
      }) as [S, S];
      ok(slow.grid.join() === fast.grid.join() && fast.tick <= slow.tick, `${level} ${seed} shot ${n}: a fast shot lands where a slow one does`);
      if (seen) {
        ok(slow.popped - was.popped === seen.popped.length && slow.dropped - was.dropped === seen.fallen.length && slow.chests! - was.chests! === seen.chests, `${level} ${seed} shot ${n}: the aim preview is what happens`);
      }
      ok(B.bubV16Loose(slow.grid, slow.roots!).length === 0, `${level} ${seed} shot ${n}: nothing is left hanging`);
      ok(slow.origCleared! + slow.orig!.filter((v, i) => v && slow.grid[i] !== CHEST).length === slow.origTotal, `${level} ${seed} shot ${n}: the reef's own bubbles are either up or counted`);
      s = slow;
    }
  }
}
{
  // The buzzer: a shot fired on the last tick flies on to its landing; nothing can start after it.
  let s = G.init(SEED) as S;
  while (s.tick < B.BUB_RUN_TICKS - 1) s = G.step(s, null) as S;
  s = G.step(s, shoot(B.BUB_RUN_TICKS, 6)) as S;
  ok(G.isOver(s) && s.shots === 1 && s.flightColour === 0 && s.tick === B.BUB_RUN_TICKS, "the shot in the air at the buzzer lands");
  ok(G.step(s, shoot(B.BUB_RUN_TICKS + 1, 6)) === s, "no shot after it");
}
{
  // The reef steps down after its shots, and the danger line ends the run with everything earned kept.
  let s = G.init(SEED) as S;
  while (!G.isOver(s)) s = settle(G.step(s, shoot(s.tick + 1, s.shots % 2 ? 100 : -100)) as S);
  ok(s.descents === Math.floor(s.shots / LV.normal.every), `a step down every ${LV.normal.every} shots`);
  ok(s.dead && !s.cleared, "the reef at the line ends the run");
  const parts = B.bubbleStdParts(s)!;
  ok(parts.find((p) => p.key === "shots")!.points === 0 && G.score(s) === Math.max(1, parts.reduce((n, p) => n + p.points, 0)), "a lost reef keeps its bubbles and chests, and earns no shot points");
}

console.log("5. Scoring");
for (const level of BANK_LEVELS) {
  const lv = LV[level];
  const game = B.bubbleGameFor(16, level);
  let idle = game.init(BUBBLE_DEAL_V16[level][1]!) as S;
  while (!game.isOver(idle)) idle = game.step(idle, null) as S;
  ok(game.score(idle) === 0 && idle.tick === 5400, `${level}: an untouched run lasts 90 s and scores 0`);
  const total = idle.origTotal!;
  const done = { ...idle, acted: 1, cleared: true, origCleared: total, chests: 6, shots: lv.par } as unknown as S;
  ok(game.score(done) === 200 && game.score({ ...done, shots: 1 } as S) === 200, `${level}: a clear in ${lv.par} shots or fewer is 200`);
  ok(game.score({ ...done, shots: lv.par + 1 } as S) < 200, `${level}: one shot more is less`);
  ok(game.score({ ...done, shots: lv.none } as S) === 180 && game.score({ ...done, shots: 110 } as S) === 180, `${level}: the shot points are gone at ${lv.none}`);
  ok(game.score({ ...done, cleared: false } as S) === 180, `${level}: no shot points without a clear`);
  ok(game.score({ ...done, chests: 5 } as S) === 190, `${level}: 10 a chest`);
  for (let k = 0; k < 160; k++) {
    const st = { ...done, cleared: k % 3 === 0, origCleared: (k * 7) % (total + 1), chests: k % 7, shots: lv.par - 2 + ((k * 5) % 40) } as S;
    const exact = (120 * st.origCleared!) / total + 10 * st.chests! + (st.cleared ? 20 * Math.max(0, Math.min(1, (lv.none - st.shots) / (lv.none - lv.par))) : 0);
    const parts = B.bubbleStdParts(st)!;
    const sum = parts.reduce((n, p) => n + p.points, 0);
    ok(sum === Math.floor(exact + 1e-9) && game.score(st) === Math.max(1, sum), `${level}: ${sum} is ${exact.toFixed(3)} rounded once`);
  }
}
ok(B.BUB_V16_STD_SPEC.parts.reduce((n, p) => n + p.max, 0) === 200, "the parts sum to exactly 200");
ok(stdRoundOnce([{ max: 120, got: 1, of: 7 }, { max: 60, got: 0, of: 6 }, { max: 20, got: 6, of: 7 }]).total === 34, "fractions meet before the one rounding");
{
  const level: BankLevel = "hard";
  const w = readWitnesses(CORAL_BANK.witness).witnesses.find((x) => x.level === level)!;
  const seed = candidateSeed(w.i);
  const run = replayBubbleRun(seed, coralRunString(seed, level, decodeInputEvents(w.log)).raw, 16, level);
  ok(run.cleared && run.endedSeconds < 90 && !run.flagged, "clearing the reef ends the run early");
}

console.log("6. Older stamps, the help and the stamps");
for (const rev of [undefined, 2, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15]) {
  const s = B.bubbleGameFor(rev).init(77) as S;
  ok(["roots", "orig", "origTotal", "origCleared", "swaps"].every((k) => !(k in s)), `bubbleRev ${rev ?? "none"}: none of bubbleRev 16's state`);
}
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.bubble);
  // Changed 2 Jan 2027 (routine consequence of bubbleRev 17): the Joker, the Mine and the Torpedo are back as earned shots, so the help must explain them.
  ok(!/Overcharge|bank shot|combo/i.test(help), "the help names nothing bubbleRev 16 removed and bubbleRev 17 left out");
  for (const word of ["Joker", "Torpedo", "\\bMine\\b"]) ok(new RegExp(word).test(help), `the help explains the earned ${word.replaceAll("\\b", "")}`);
  for (const word of ["root", "swap", "chest", "light up"]) ok(new RegExp(word, "i").test(help), `the help explains ${word}`);
  ok(LIVE_BANDS.bubble!.rev === 17 && /bubbleRev=17\b/.test(PRACTICE_STAMPS.bubble ?? ""), "the live band and the practice stamps read bubbleRev 17"); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17)
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 30)) console.log(`  FAIL ${f}`);
  console.log(`coral-roots-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`coral-roots-check: PASS (${checks} checks)`);
process.exit(0);

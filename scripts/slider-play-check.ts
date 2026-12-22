/**
 * slider-play-check: Slider wordSlideRev 8 (docs/gameplay/games/wordslide.md, src/lib/duel/wordPlay/slider.ts).
 *
 *  1. The rules: only words lock, each lock spends a padlock for the round, unlocking gives nothing back, none left means
 *     no lock (Easy has no limit); columns skip locked rows; linked columns move together; the last row's swaps need every
 *     other row to be a word, locked or not; sliding back is a move; Undo no longer exists; Reset costs one move and
 *     keeps the moves and the padlocks spent.
 *  2. Every banked board at every level: no row starts as a word, the stored line is legal and solves it in exactly par
 *     moves, and the server's grade of it at a person's pace is 200; what each move over par and each late second cost.
 *  3. The par is the exact minimum: the solver agrees with a plain search over the game's own replay on small boards, and
 *     proves nothing shorter on a sample of every level (every board with --full).
 *  4. Recovery: with every padlock spent and a Reset, a board still solves, scored on every move made.
 *  5. Unfinished boards: nothing played is 0, credit rises along the solving line and stays under a finish.
 */
import { FULL_DEPTH } from "./check-depth";
import { isWord } from "../src/lib/duel/dictionary.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { slideWords } from "../src/lib/duel/wordSlide.server";
import { markedRowWord } from "../src/lib/duel/wordSlide";
import { replaySlider, SLIDER_PLAY, SLIDER_PLAY_CLOCK_MS, SLIDER_PLAY_INSTRUCTIONS, type SliderBoard } from "../src/lib/duel/wordPlay/slider";
import { SLIDER_PLAY_BANK } from "../src/lib/duel/wordPlay/sliderBank.server";
import { sliderPuzzle } from "../src/lib/duel/wordPlay/sliderDeal.server";
import { seededRng, rngBelow } from "../src/lib/duel/wordSeed.server";
import { solveExact, solveWithin } from "./slider-play-solver";
import { checker, gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

const { ok, done } = checker("slider-play-check");
const word = (w: string) => isWord(w);
const run = (b: SliderBoard, tokens: string) => replaySlider(b, tokens.split(",").filter(Boolean), word);
const board = (rows: string, extra: Partial<SliderBoard> = {}): SliderBoard => {
  const list = rows.split(" ");
  return { grid: [...list.join("")], size: list.length, ...extra };
};

/* 1. The rules. */
const two = board("PLANT XQZJV HOUSE BRICK WZXQJ", { padlocks: 2 });
ok(run(two, "L1").locked.length === 0 && run(two, "L1").spent === 0, "a row that is not a word does not lock and spends nothing");
ok(run(two, "L0").locked.join() === "0" && run(two, "L0").spent === 1 && run(two, "L0").moves === 0, "a word locks for one padlock and no moves");
ok(run(two, "L0,L0,L0").spent === 2 && run(two, "L0,L0,L0").locked.join() === "0", "unlocking is free and gives no padlock back");
ok(run(two, "L0,L2,L3").locked.join() === "0,2", "with no padlocks left a third word does not lock");
ok(run({ ...two, padlocks: undefined } as SliderBoard, "L0,L2,L3").locked.join() === "0,2,3", "no limit where the deal has none (Easy)");
const skipped = run(two, "L0,c1+").grid;
ok(markedRowWord(skipped, 0, 5) === "PLANT" && skipped[6] === "Z" && skipped[11] === "Q", "a column slide skips the locked row");
ok(run(two, "L0,r0+").moves === 0, "a locked row does not slide");
ok(run(two, "r1+,r1-").grid.join() === two.grid.join() && run(two, "r1+,r1-").moves === 2, "sliding back is a move of its own");
ok(run(two, "r1+,U").moves === 1, "there is no Undo");
const relock = run(two, "L0,c1+,L0,c1-").grid;
ok(relock.join() !== two.grid.join(), "sliding back with other locks moves other letters");
const linked = board("ABCDEFG HIJKLMN OPQRSTU VWXYZAB CDEFGHI JKLMNOP QRSTUVW", { links: [[0, 1], [4, 5]], padlocks: 1 });
const down = run(linked, "c0+");
ok(down.moves === 1 && down.grid[7] === "A" && down.grid[8] === "B" && down.grid[9] === "J", "sliding one linked column moves both, one move");
ok(run(linked, "c1+").grid.join() === down.grid.join(), "either of the pair does the same");
ok(run(linked, "c0+,c1-").grid.join() === linked.grid.join(), "either column slides both back");
const last = board("PLANT LIGHT HOUSE BRICK TSNOE", { padlocks: 2 });
ok(run(last, "S403").moves === 1, "the last row swaps with every other row a word, none locked");
ok(run(last, "S403,S403").grid.join() === last.grid.join() && run(last, "S403,S403").moves === 2, "swapping back is a move");
ok(run(two, "S101").moves === 0, "no swap with two rows left");
ok(run(last, "S001").moves === 0, "no swap in a row that is already a word");
ok(run(board("PLANT LIGHT HOUSE BRICK TTNOE"), "S401").moves === 0, "swapping two copies of a letter does nothing and costs nothing");
const reset = run(two, "L0,L2,c1+,X");
ok(reset.grid.join() === two.grid.join() && reset.moves === 2 && reset.spent === 2 && reset.locked.length === 0, "Reset puts the grid back for one move, keeps the moves and the spent padlocks");
ok(run(two, "L0,L2,X,L3").locked.length === 0, "padlocks spent before a Reset stay spent");

/* 2. Every banked board. */
/** A person's pace with the line in mind: time to read the board, then each slide. */
const PACE = { readMs: 8_000, moveMs: 3_000 };
for (const level of PLAY_LEVELS) {
  const s = SLIDER_PLAY[level];
  const bank = SLIDER_PLAY_BANK[level];
  ok(bank.length >= 300 && new Set(bank.map((e) => e[0])).size === bank.length, `${level}: ${bank.length} different boards`);
  bank.forEach((e, i) => {
    const tag = `${level} board ${i}`;
    const p = sliderPuzzle(level, e);
    const [, words, par, route, links] = e;
    ok(p.grid.length === s.size ** 2 && words.split(" ").length === s.size && (p.padlocks ?? null) === s.padlocks && (links?.length ?? 0) === s.links, `${tag}: the level's size, padlocks and links`);
    ok(par >= s.par[0] && par <= s.par[1], `${tag}: par ${par} in the level's range`);
    ok(words.split(" ").every((w) => slideWords(s.size).includes(w.toLowerCase())), `${tag}: common words`);
    ok(Array.from({ length: s.size }, (_, r) => markedRowWord(p.grid, r, s.size)).every((w) => !isWord(w)), `${tag}: no row starts as a word`);
    const used = PACE.readMs + PACE.moveMs * par;
    const g = gradeAt(p, route, used, SLIDER_PLAY_CLOCK_MS);
    ok(g.isCorrect && g.extra?.["moves"] === par && g.score === 200, `${tag}: the stored line grades ${g.score} at ${used / 1000} s in ${String(g.extra?.["moves"])} moves (par ${par})`);
  });
  const p = sliderPuzzle(level, bank[0]!);
  const route = bank[0]![3];
  const wasted = (n: number) => Array.from({ length: n }, () => "r0+,r0-").join(",");
  const over = gradeAt(p, `${wasted(1)},${route}`, 0, SLIDER_PLAY_CLOCK_MS);
  ok(over.score === Math.round(180 + (20 * (p.par - 2)) / p.par), `${level}: two moves over par (${p.par}) scores ${over.score}`);
  ok(gradeAt(p, `${wasted(8)},${route}`, 0, SLIDER_PLAY_CLOCK_MS).score === 180, `${level}: at twice par or more the moves earn nothing`);
  ok(gradeAt(p, route, SLIDER_PLAY_CLOCK_MS, SLIDER_PLAY_CLOCK_MS).score === 170, `${level}: a finish at the buzzer earns no speed`);
  const half = (s.fullByMs + SLIDER_PLAY_CLOCK_MS) / 2;
  ok(gradeAt(p, route, half, SLIDER_PLAY_CLOCK_MS).score === 185, `${level}: halfway from the full-speed time to the buzzer earns half the speed`);
}

/* 3. The par is exact. */
/** The plain search: every action of the game's own replay, breadth first over grid, locks and padlocks spent. */
function plainPar(b: SliderBoard, max: number): number | null {
  const n = b.size!;
  const tokens = [...Array.from({ length: n }, (_, i) => [`r${i}+`, `r${i}-`, `c${i}+`, `c${i}-`, `L${i}`]).flat(), ...Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, a) => Array.from({ length: n - a - 1 }, (_, k) => `S${r}${a}${a + k + 1}`))).flat(2)];
  const key = (r: ReturnType<typeof replaySlider>) => `${r.grid.join("")}|${r.locked.join("")}|${b.padlocks === undefined ? 0 : r.spent}`;
  let edge: string[][] = [[]];
  const seen = new Set<string>([key(replaySlider(b, [], word))]);
  for (let d = 0; d <= max; d++) {
    // Free actions (locks) first, to a fixed point, then one move.
    for (let i = 0; i < edge.length; i++) {
      const at = replaySlider(b, edge[i]!, word);
      if (Array.from({ length: n }, (_, r) => markedRowWord(at.grid, r, n)).every(word)) return d;
      for (const t of tokens.filter((x) => x[0] === "L")) {
        const next = [...edge[i]!, t];
        const k = key(replaySlider(b, next, word));
        if (!seen.has(k)) (seen.add(k), edge.push(next));
      }
    }
    const out: string[][] = [];
    for (const path of edge)
      for (const t of tokens.filter((x) => x[0] !== "L")) {
        const next = [...path, t];
        const k = key(replaySlider(b, next, word));
        if (!seen.has(k)) (seen.add(k), out.push(next));
      }
    edge = out;
  }
  return null;
}
for (let i = 0; i < 24; i++) {
  const [grid, , , route, links] = SLIDER_PLAY_BANK[i % 3 === 0 ? "easy" : i % 3 === 1 ? "normal" : "expert"][i]!;
  const level = i % 3 === 0 ? "easy" : i % 3 === 1 ? "normal" : "expert";
  const s = SLIDER_PLAY[level];
  // The board two moves (Easy: its whole line) from the end of its stored line.
  const steps = route.split(",");
  const from = replaySlider({ grid: [...grid], size: s.size, ...(links ? { links } : {}) }, steps.slice(0, level === "easy" ? 0 : steps.length - 2));
  const b: SliderBoard = { grid: from.grid, size: s.size, ...(s.padlocks === null ? {} : { padlocks: s.padlocks }), ...(links ? { links } : {}) };
  const max = level === "easy" ? 3 : 2;
  const solver = solveExact(b, max);
  const plain = plainPar(b, max);
  ok(solver?.par === plain, `${level} ${i}: the solver's ${solver?.par} is the plain search's ${plain}`);
  if (solver) ok(replaySlider(b, solver.route, word).moves === solver.par, `${level} ${i}: the solver's line replays`);
}
const jumbled = board("PLANT LIGHT HOUSE BRICK TSNOE", { padlocks: 2 });
ok(solveExact(jumbled, 2)?.par === plainPar(jumbled, 2), "the last row's swaps are in the search");
const sample = FULL_DEPTH ? 1 : { easy: 1, normal: 40, hard: 60, expert: 25 };
for (const level of PLAY_LEVELS)
  SLIDER_PLAY_BANK[level].forEach((e, i) => {
    if (i % (typeof sample === "number" ? sample : sample[level]) !== 0) return;
    ok(solveWithin(sliderPuzzle(level, e), e[2] - 1) === null, `${level} board ${i}: nothing under par ${e[2]} solves it`);
  });

/* 4. Recovery after the padlocks are gone. */
let recovered = 0;
for (const level of ["normal", "hard", "expert"] as const)
  for (const [i, e] of SLIDER_PLAY_BANK[level].entries()) {
    if (i >= 60) break;
    const p = sliderPuzzle(level, e);
    const rng = seededRng(i + 1);
    let spend: string[] = [];
    for (let k = 0; k < 4_000 && !spend.length; k++) {
      const t = Array.from({ length: 2 }, () => `${"rc"[rngBelow(rng, 2)]}${rngBelow(rng, p.size!)}${"+-"[rngBelow(rng, 2)]}`);
      const at = replaySlider(p, t, word);
      const r = Array.from({ length: p.size! }, (_, x) => x).find((x) => isWord(markedRowWord(at.grid, x, p.size!)));
      if (r !== undefined) spend = [...t, ...Array.from({ length: p.padlocks! * 2 - 1 }, () => `L${r}`)];
    }
    if (!spend.length) continue;
    recovered++;
    const g = gradeAt(p, [...spend, "X", e[3]].join(","), 0, SLIDER_PLAY_CLOCK_MS);
    ok(g.isCorrect && g.extra?.["padlocksUsed"] === p.padlocks && g.extra?.["moves"] === 3 + p.par, `${level} board ${i}: every padlock spent, reset, then solved in ${String(g.extra?.["moves"])} moves`);
  }
ok(recovered >= 60, `${recovered} boards recovered from`);

/* 5. Unfinished, and the deal. */
for (const level of PLAY_LEVELS)
  for (const seed of [1, 22, 333, 4444, 55555]) {
    const p = playDeal("wordslide", level, seed);
    const tag = `${level} seed ${seed}`;
    ok(p.wordSlideRev === 8 && JSON.stringify(p) === JSON.stringify(playDeal("wordslide", level, seed)), `${tag}: wordSlideRev 8, the same for everyone`);
    ok(!("words" in splitPuzzle(p).pub), `${tag}: the words stay on the server`);
    ok(gradeAt(p, "", 0, SLIDER_PLAY_CLOCK_MS).score === 0, `${tag}: nothing played scores 0`);
    const e = SLIDER_PLAY_BANK[level].find((x) => x[0] === p.grid.join(""))!;
    const steps = e[3].split(",");
    let before = 0;
    for (let k = 1; k < steps.length; k++) {
      const g = gradeAt(p, steps.slice(0, k).join(","), 0, SLIDER_PLAY_CLOCK_MS);
      ok(!g.isCorrect && g.score > before && g.score <= 130, `${tag}: ${k} of ${steps.length} slides scores ${g.score}, more than ${before}`);
      before = g.score;
    }
  }
const help = [SLIDER_PLAY_INSTRUCTIONS.goal, SLIDER_PLAY_INSTRUCTIONS.score, ...SLIDER_PLAY_INSTRUCTIONS.how.map((l) => `${l.action} ${l.detail}`)].join(" ");
ok(!/undo/i.test(help) && /padlock/.test(help) && /linked columns/.test(help) && /for one move/.test(help), "the help says the new rules and no Undo");
done();

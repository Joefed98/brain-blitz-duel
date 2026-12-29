/**
 * codebreaker-check (Codebreaker, Logic, Dec 2026, codebreakerRev 1): the rules, the par proof, and every deal reaching
 * 200 through the SERVER's own grade at every level, on the paths a registered game is dealt and graded by. No browser.
 *
 *  1. The marks: the classic count (beads = right place, rings = right colour elsewhere, never counted twice) against a
 *     brute-force count on every code pair of Easy and on 20,000 seeded pairs of each other level; the reveal's per-peg
 *     marks add up to the row's marks.
 *  2. The log: encode → decode round-trips; a colour outside the tray, a wrong length, a try past the last row or after
 *     the receipt is dropped; out-of-order times are clamped, never trusted.
 *  3. Par, proved: the oracle (codebreakerOracle.ts) cracks EVERY code of every level within the level's par, and par is
 *     exactly its worst case (some code needs every try of it). Par is a level's figure, the same for every deal, so the
 *     figure on the phone says nothing about the code.
 *  4. Rooms, practice and the Daily: 1,000 room seeds a level, dealt by the round engine (dealRounds), played by the
 *     oracle (a try every 3 s) and graded by the room's grade (gradeRound) and by practice's (gradeAnswer): 200 every
 *     time (150 + 30 speed + 20 tries) on the scoring standard; every code is legal for its level; the deal is
 *     deterministic from the seed.
 *  5. The two graders agree (gradeAnswer through CODEBREAKER_STANDARD_GAMES and the standalone gradeCodebreakerAnswer),
 *     finished or not, with and without a receipt.
 *  6. The grade is not a constant: a crack over par is a finish below 200; no crack is unfinished at most 130 and grows
 *     with the best row; an empty log scores 0; a try after the receipt is not read.
 *  7. Nothing private reaches the phone: the code is the only secret (secrets.ts) and the public half has none of it; the
 *     live check answers marks only, and the code only once cracked (or, in practice alone, once every row is used).
 *  8. Registered: an active Logic game, drawn by the room's selection and by the Daily Puzzle for some seeds.
 *
 *   bun scripts/codebreaker-check.ts
 */
import { ACTIVE_PUZZLE_TYPES, isPlayable, puzzleInfo, puzzleTimeLimitMs, typesInCategory } from "../src/lib/duel/catalogue";
import {
  allCodebreakerCodes,
  checkCodebreakerMoves,
  codebreakerDealProblems,
  codebreakerMarks,
  codebreakerPegMarks,
  decodeCodebreakerLog,
  encodeCodebreakerLog,
  isCodebreakerPuzzle,
  type CodebreakerPuzzleData,
  type CodebreakerTry,
} from "../src/lib/duel/codebreaker";
import { CODEBREAKER_LEVEL_NAMES, CODEBREAKER_LEVELS, type CodebreakerLevelName } from "../src/lib/duel/codebreakerLevels";
import { buildOracleTree, oracleLine, type OracleTree } from "../src/lib/duel/codebreakerOracle";
import { dealDaily } from "../src/lib/duel/daily.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { dealRounds, gradeAnswer, generatePuzzle } from "../src/lib/duel/generate.server";
import { checkPuzzleMoves } from "../src/lib/duel/moves.server";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { pickRoundOrder } from "../src/lib/duel/selection";
import { gradeCodebreakerAnswer } from "../src/lib/duel/standard/codebreaker.server";
import type { PuzzleData } from "../src/lib/duel/types";

// This check proves codebreakerRev 1; the agreed rules after it (codebreakerRev 2) are codebreaker-agreed-check's.
setDealPin("codebreakerPreAgreed", true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const levelOpt = (name: CodebreakerLevelName) => (name === "normal" ? {} : { level: name as "easy" | "hard" | "expert" });
const T0 = Date.parse("2026-12-18T12:00:00Z");
/** The kit player's pace: a try every 3 s (8 tries in 24 s, inside every level's full-speed time). */
const STEP_MS = 3_000;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/* 1. The marks against a brute-force count. */
function bruteMarks(code: readonly number[], guess: readonly number[]): [number, number] {
  let beads = 0;
  const usedC = code.map(() => false);
  const usedG = guess.map(() => false);
  code.forEach((c, i) => {
    if (guess[i] === c) {
      beads++;
      usedC[i] = usedG[i] = true;
    }
  });
  let rings = 0;
  guess.forEach((g, i) => {
    if (usedG[i]) return;
    const j = code.findIndex((c, k) => !usedC[k] && c === g);
    if (j >= 0) {
      usedC[j] = true;
      rings++;
    }
  });
  return [beads, rings];
}
{
  for (const name of CODEBREAKER_LEVEL_NAMES) {
    const L = CODEBREAKER_LEVELS[name];
    const codes = allCodebreakerCodes(L.pegs, L.colours, L.repeats);
    let bad = 0;
    let perPegBad = 0;
    let pairs = 0;
    const r = rng(11 + L.pegs);
    const pick = () => codes[Math.floor(r() * codes.length)]!;
    const all = name === "easy";
    const run = (a: number[], b: number[]) => {
      pairs++;
      const m = codebreakerMarks(a, b);
      const [eb, er] = bruteMarks(a, b);
      if (m.beads !== eb || m.rings !== er) bad++;
      const pp = codebreakerPegMarks(a, b);
      if (pp.filter((x) => x === "bead").length !== m.beads || pp.filter((x) => x === "ring").length !== m.rings) perPegBad++;
    };
    if (all) for (const a of codes) for (const b of codes) run(a, b);
    else for (let i = 0; i < 20_000; i++) run(pick(), pick());
    ok(bad === 0, `${name}: the marks equal a brute-force count on ${pairs} code pairs (${bad} differ)`);
    ok(perPegBad === 0, `${name}: the reveal's per-peg marks add up to the row's marks on ${pairs} pairs`);
    ok(codes.length === (L.repeats ? L.colours ** L.pegs : Array.from({ length: L.pegs }, (_, i) => L.colours - i).reduce((a, b) => a * b, 1)), `${name}: ${codes.length} codes`);
  }
}

/* 2. The log. */
{
  const p = { pegs: 4, colours: 6, tries: 8 };
  const tries: CodebreakerTry[] = [
    { pegs: [0, 1, 2, 3], t: 1200 },
    { pegs: [5, 5, 4, 4], t: 3400 },
  ];
  const back = decodeCodebreakerLog(encodeCodebreakerLog(tries), p, 120_000).tries;
  ok(JSON.stringify(back) === JSON.stringify(tries), "a log round-trips");
  const d1 = decodeCodebreakerLog("cb1:0126@100,012@200,0123@300", p, 120_000);
  ok(d1.tries.length === 1 && d1.diag.dropped === 2, "a colour outside the tray and a short try are dropped");
  const d2 = decodeCodebreakerLog("cb1:0123@5000,1234@4000", p, 120_000);
  ok(d2.tries[1]!.t === 5000 && d2.diag.clamped === 1, "out-of-order times are clamped");
  const d3 = decodeCodebreakerLog("cb1:0123@5000,1234@9000", p, 6000);
  ok(d3.tries.length === 1, "a try after the receipt is dropped");
  const many = "cb1:" + Array.from({ length: 10 }, (_, i) => `0123@${i * 100}`).join(",");
  ok(decodeCodebreakerLog(many, p, 120_000).tries.length === 8, "tries past the last row are dropped");
  ok(decodeCodebreakerLog("nonsense", p, 120_000).tries.length === 0 && decodeCodebreakerLog("", p, 1).tries.length === 0, "a bad answer reads as no tries");
}

/* 3. Par, proved for every code of every level. */
const trees = new Map<CodebreakerLevelName, OracleTree>();
const proof: string[] = [];
for (const name of CODEBREAKER_LEVEL_NAMES) {
  const L = CODEBREAKER_LEVELS[name];
  const t0 = performance.now();
  const tree = buildOracleTree({ pegs: L.pegs, colours: L.colours, repeats: L.repeats });
  trees.set(name, tree);
  let worst = 0;
  let unsolved = 0;
  for (let i = 0; i < tree.codes.length; i++) {
    const d = tree.depth[i]!;
    if (d <= 0) unsolved++;
    worst = Math.max(worst, d);
  }
  ok(unsolved === 0, `${name}: the oracle cracks every one of ${tree.codes.length} codes (${unsolved} not)`);
  ok(worst === L.par && tree.worst === L.par, `${name}: par ${L.par} is exactly the oracle's worst case (${worst})`);
  ok(L.par <= L.tries, `${name}: par ${L.par} within the ${L.tries} rows`);
  // The tree's lines replayed through the shared marks: each ends on the code within par.
  const r = rng(97 + L.pegs);
  let lineBad = 0;
  for (let i = 0; i < 400; i++) {
    const code = tree.codes[Math.floor(r() * tree.codes.length)]!;
    const line = oracleLine(tree, code);
    const last = line[line.length - 1];
    if (!last || last.join("") !== code.join("") || line.length > L.par) lineBad++;
  }
  ok(lineBad === 0, `${name}: 400 sampled oracle lines end on their code within par (${lineBad} not)`);
  const avg = tree.histogram.reduce((a, n, d) => a + n * d, 0) / tree.codes.length;
  proof.push(`${name} par ${L.par} = worst over ${tree.codes.length} codes (avg ${avg.toFixed(2)}, ${Math.round(performance.now() - t0)} ms)`);
}

/* 4. Rooms and practice: every deal reaches 200 at every level. */
function roomGrade(p: PuzzleData, answer: string, lastMs: number, lagMs = 150) {
  const limit = puzzleTimeLimitMs(p);
  return gradeRound(p, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + lastMs + lagMs }, answer, limit - lastMs).graded;
}
const is200 = (g: { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }) => {
  const parts = g.extra?.["parts"] as { kind?: string; base?: number; speed?: number; efficiency?: number } | undefined;
  return g.score === 200 && g.isCorrect && parts?.kind === "finish" && parts.base === 150 && parts.speed === 30 && parts.efficiency === 20 && g.extra?.["standard"] === 1;
};
function oracleLog(p: CodebreakerPuzzleData, name: CodebreakerLevelName, step = STEP_MS): { answer: string; last: number; tries: CodebreakerTry[] } {
  const line = oracleLine(trees.get(name)!, p.code!);
  const tries = line.map((g, i) => ({ pegs: g, t: (i + 1) * step }));
  return { answer: encodeCodebreakerLog(tries), last: tries[tries.length - 1]!.t, tries };
}
const SEEDS = Array.from({ length: 1000 }, (_, i) => 5_003 + i * 7_919);
for (const name of CODEBREAKER_LEVEL_NAMES) {
  const L = CODEBREAKER_LEVELS[name];
  let dealt = 0;
  let room200 = 0;
  let practice200 = 0;
  let legal = 0;
  const first: string[] = [];
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const [p] = dealRounds(["codebreaker"], { seed, unblockRow: null, ...levelOpt(name) });
    if (!p || !isCodebreakerPuzzle(p) || !p.code) {
      first.push(`seed ${seed}: not a Codebreaker deal`);
      continue;
    }
    dealt++;
    seen.add(p.code.join(""));
    if ((p.level ?? "normal") === name && p.codebreakerRev === 1 && p.pegs === L.pegs && p.colours === L.colours && p.repeats === L.repeats && p.tries === L.tries && p.par === L.par && p.timeLimitMs === L.timeLimitMs && p.timeLimitMs <= 120_000 && codebreakerDealProblems(p).length === 0) legal++;
    else if (first.length < 3) first.push(`seed ${seed}: ${JSON.stringify({ ...p, code: undefined })} ${codebreakerDealProblems(p).join(", ")}`);
    const { answer, last } = oracleLog(p, name);
    const room = roomGrade(p, answer, last);
    if (is200(room)) room200++;
    else if (first.length < 3) first.push(`seed ${seed}: room ${room.score} ${JSON.stringify(room.extra?.["parts"])}`);
    const practice = gradeAnswer(p, answer, puzzleTimeLimitMs(p) - last);
    if (is200(practice)) practice200++;
    else if (first.length < 3) first.push(`seed ${seed}: practice ${practice.score}`);
  }
  ok(dealt === SEEDS.length && legal === dealt, `${name}: ${legal} of ${SEEDS.length} room deals carry the level's shape, par and fixed ${L.timeLimitMs / 1000} s clock${first.length ? `: ${first.join("; ")}` : ""}`);
  ok(room200 === dealt, `${name}: ${room200} of ${dealt} room deals reach 200 through the room's grade (the oracle, a try every 3 s)`);
  ok(practice200 === dealt, `${name}: ${practice200} of ${dealt} reach 200 through practice's grade`);
  ok(seen.size > Math.min(500, trees.get(name)!.codes.length * 0.6), `${name}: the deal spreads over the codes (${seen.size} different in ${dealt})`);
  const again = dealRounds(["codebreaker"], { seed: SEEDS[0]!, unblockRow: null, ...levelOpt(name) })[0];
  const once = dealRounds(["codebreaker"], { seed: SEEDS[0]!, unblockRow: null, ...levelOpt(name) })[0];
  ok(JSON.stringify(again) === JSON.stringify(once), `${name}: a room seed deals the same code every time`);
  proof.push(`${name} ${room200}/${SEEDS.length} room, ${practice200}/${dealt} practice`);
}

/* 5. The two graders agree. */
{
  let tried = 0;
  const off: string[] = [];
  for (const name of CODEBREAKER_LEVEL_NAMES) {
    for (let i = 0; i < 10; i++) {
      const seed = 70_000 + i * 31;
      const p = generatePuzzle("codebreaker", { bankSeed: seed, ...levelOpt(name) }) as CodebreakerPuzzleData;
      const r = rng(seed);
      const L = CODEBREAKER_LEVELS[name];
      const codes = trees.get(name)!.codes;
      const runs = [
        oracleLog(p, name).answer,
        oracleLog(p, name, 9_000).answer,
        encodeCodebreakerLog(Array.from({ length: L.tries }, (_, k) => ({ pegs: codes[Math.floor(r() * codes.length)]!, t: (k + 1) * 4_000 }))),
        encodeCodebreakerLog(Array.from({ length: 3 }, (_, k) => ({ pegs: codes[Math.floor(r() * codes.length)]!, t: (k + 1) * 7_000 }))),
      ];
      const limit = puzzleTimeLimitMs(p as PuzzleData);
      for (const answer of runs) {
        tried++;
        const a = gradeAnswer(p as PuzzleData, answer, 0);
        const b = gradeCodebreakerAnswer(p, answer);
        const ra = gradeAnswer(p as PuzzleData, answer, 0, undefined, limit / 2);
        const rb = gradeCodebreakerAnswer(p, answer, limit / 2);
        if (a.score !== b.score || a.isCorrect !== b.isCorrect || ra.score !== rb.score || ra.isCorrect !== rb.isCorrect) if (off.length < 3) off.push(`${name} ${seed}: ${a.score}/${b.score}, receipt ${ra.score}/${rb.score}`);
      }
    }
  }
  ok(off.length === 0, `the server's grade and the standalone grade agree on ${tried} runs (finished or not, with and without a receipt)${off.length ? `: ${off.join("; ")}` : ""}`);
}

/* 6. The grade is not a constant. */
{
  const [p] = dealRounds(["codebreaker"], { seed: 77, unblockRow: null }) as CodebreakerPuzzleData[];
  const code = p!.code!;
  const L = CODEBREAKER_LEVELS.normal;
  const wrong = (k: number) => code.map((c, i) => (i < k ? (c + 1) % L.colours : c));
  // Over par: six tries, the last the code.
  const over = [wrong(4), wrong(4), wrong(3), wrong(2), wrong(1), code].map((g, i) => ({ pegs: g, t: (i + 1) * 3_000 }));
  const g1 = roomGrade(p!, encodeCodebreakerLog(over), over[over.length - 1]!.t);
  ok(g1.isCorrect && g1.score >= 150 && g1.score < 200, `a crack one try over par is a finish below 200 (${g1.score})`);
  // Never cracked: unfinished, below 150, more for a better best row.
  const weak = [wrong(4), wrong(4)].map((g, i) => ({ pegs: g, t: (i + 1) * 3_000 }));
  const strong = [wrong(4), wrong(1)].map((g, i) => ({ pegs: g, t: (i + 1) * 3_000 }));
  const gw = roomGrade(p!, encodeCodebreakerLog(weak), 6_000);
  const gs = roomGrade(p!, encodeCodebreakerLog(strong), 6_000);
  ok(!gw.isCorrect && !gs.isCorrect && gs.score <= 130 && gw.score < gs.score, `no crack is unfinished at most 130 and grows with the best row (${gw.score} < ${gs.score})`);
  const allOut = Array.from({ length: L.tries }, (_, i) => ({ pegs: wrong(4), t: (i + 1) * 3_000 }));
  const go = roomGrade(p!, encodeCodebreakerLog(allOut), L.tries * 3_000);
  ok(!go.isCorrect && go.score <= 130, `every row used without a crack is unfinished (${go.score})`);
  const g0 = roomGrade(p!, "cb1:", 1_000);
  ok(g0.score === 0 && !g0.isCorrect, "no tries score 0");
  // A crack sent after the receipt is not read.
  const late = [{ pegs: code, t: 50_000 }];
  const gl = gradeRound(p!, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + 20_000 }, encodeCodebreakerLog(late), puzzleTimeLimitMs(p!) - 20_000).graded;
  ok(!gl.isCorrect, `a try stamped after the server's receipt is not read (${gl.score})`);
}

/* 7. Nothing private reaches the phone. */
{
  const p = dealRounds(["codebreaker"], { seed: 4242, unblockRow: null })[0]! as CodebreakerPuzzleData;
  const split = splitPuzzle(p as PuzzleData);
  const pub = split.pub as Partial<CodebreakerPuzzleData>;
  ok(pub.code === undefined && Object.keys(pub).every((k) => k !== "code"), "the public half carries no code");
  ok(JSON.stringify((split.priv as Record<string, unknown>)["code"]) === JSON.stringify(p.code), "the code is in the private half");
  const wrongTry = p.code!.map((c) => (c + 1) % p.colours);
  const v1 = await checkPuzzleMoves(p as PuzzleData, encodeCodebreakerLog([{ pegs: wrongTry, t: 1000 }]));
  ok(!!v1 && v1.type === "codebreaker" && v1.marks.length === 1 && v1.code === undefined && !v1.cracked, "the live check answers marks only for a try that misses");
  const outLog = encodeCodebreakerLog(Array.from({ length: p.tries }, (_, i) => ({ pegs: wrongTry, t: (i + 1) * 1000 })));
  const vRoom = await checkPuzzleMoves(p as PuzzleData, outLog);
  const vPractice = await checkPuzzleMoves(p as PuzzleData, outLog, { practice: true });
  ok(!!vRoom && vRoom.type === "codebreaker" && vRoom.out && vRoom.code === undefined, "a room's live check never gives the code on a loss (others may still be playing it)");
  ok(!!vPractice && vPractice.type === "codebreaker" && vPractice.out && JSON.stringify(vPractice.code) === JSON.stringify(p.code), "practice's live check opens the lid on a loss");
  const vWin = await checkPuzzleMoves(p as PuzzleData, encodeCodebreakerLog([{ pegs: p.code!, t: 1000 }]));
  ok(!!vWin && vWin.type === "codebreaker" && vWin.cracked && JSON.stringify(vWin.code) === JSON.stringify(p.code), "a crack's live check shows the code the player just found");
  const direct = checkCodebreakerMoves(p, outLog, { revealOnLoss: false });
  ok(direct.code === undefined, "checkCodebreakerMoves keeps the code on a room loss");
}

/* 8. Registered: rooms, practice and the Daily can deal it. */
{
  ok(isPlayable("codebreaker") && ACTIVE_PUZZLE_TYPES.includes("codebreaker") && puzzleInfo("codebreaker").category === "logic" && typesInCategory("logic").includes("codebreaker"), "Codebreaker is an active Logic game");
  let inRooms = 0;
  for (let s = 1; s <= 400; s++) if (pickRoundOrder({ categories: ["logic"], seed: s }).includes("codebreaker")) inRooms++;
  ok(inRooms > 0, `the room's selection draws it (${inRooms} of 400 seeds, Logic only)`);
  let daily: PuzzleData | null = null;
  for (let s = 1; s <= 800 && !daily; s++) {
    const d = dealDaily("puzzle", { seed: s * 977 });
    const at = d.roundOrder.indexOf("codebreaker");
    if (at >= 0) daily = d.puzzles[at]!;
  }
  ok(daily !== null, "the Daily Puzzle's draw deals it for some seeds");
  if (daily && isCodebreakerPuzzle(daily)) {
    const { answer, last } = oracleLog(daily, "normal");
    const g = roomGrade(daily, answer, last);
    ok(daily.level === undefined && is200(g), `the Daily's deal is Normal and reaches 200 (${g.score})`);
  }
  const practice = generatePuzzle("codebreaker", {});
  ok(isCodebreakerPuzzle(practice) && practice.codebreakerRev === 1 && !!practice.code, "practice deals it (no room seed)");
}

console.log(`proof: ${proof.join(" · ")}`);
if (failures.length) {
  console.log(`\nFAIL codebreaker-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`codebreaker-check: all passed (${assertions} assertions)`);
process.exit(0);

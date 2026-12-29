/** The rounds scripts/shots/looks-word-b.ts draws: one real deal a level, with the stage state of each moment. */
import type { Page } from "playwright";
import { checkLetterWheelWord, lwEncodeLog, lwSlotCells } from "../../src/lib/duel/letterWheel";
import type { LetterWheelPuzzleData, PuzzleData, PuzzleType, WordSearchPuzzleData, WordsmithPuzzleData } from "../../src/lib/duel/types";
import { checkWordSearchPath, wsRowsOf } from "../../src/lib/duel/wordSearch";
import { isWord } from "../../src/lib/duel/dictionary.server";
import { checkLookoutSpacing, encodeLookout, gapsOf, LOOKOUT_PLAY, LOOKOUT_SPACE } from "../../src/lib/duel/wordPlay/lookout";
import { dealLookoutPlay } from "../../src/lib/duel/wordPlay/lookout.server";
import { ROUNDABOUT_PLAY } from "../../src/lib/duel/wordPlay/roundabout";
import { dealRoundaboutPlay } from "../../src/lib/duel/wordPlay/roundabout.server";
import { NUCLEUS_PLAY, nucleusPrice, runNucleus } from "../../src/lib/duel/wordPlay/nucleus";
import { checkNucleusWord, dealNucleusPlay } from "../../src/lib/duel/wordPlay/nucleus.server";
import { THIEF_PLAY } from "../../src/lib/duel/wordPlay/thief";
import { dealThiefPlay } from "../../src/lib/duel/wordPlay/thief.server";
import { encodeThiefLog, type ThiefMove, type WordThiefPuzzleData } from "../../src/lib/duel/wordThief";
import { replayAnswer, thiefDealProof } from "../../src/lib/duel/wordThief.server";
import { stampLevel, type Level } from "../../src/lib/levels/levels";
import type { LookRound } from "./looks-word-b-page";

export interface LooksShot {
  name: string;
  round: LookRound;
  reduced?: boolean;
  act?: (page: Page) => Promise<void>;
}

/** The server's word check, as practiceCheckWordFn runs it. */
export function wordCheckFor(p: PuzzleData, word: string, found: string[], path: number[]): unknown {
  if (p.type === "wordsearch") return word === LOOKOUT_SPACE ? checkLookoutSpacing(p, found, path) : checkWordSearchPath(p.placements ?? [], p.size, path, found, p.bonus, wsRowsOf(p));
  if (p.type === "letterwheel") return checkLetterWheelWord(p.words ?? [], word.toLowerCase(), found, word.length >= 3 && isWord(word.toLowerCase()));
  if (p.type === "wordsmith") return checkNucleusWord(p, word, found);
  return null;
}

type Outcome = { result: "win" } | { result: "loss"; cause: string };
type Values = { score: number; parts: [string, number | string, number | null][]; line: string };
const WIN: Outcome = { result: "win" };
const CLOCK: Outcome = { result: "loss", cause: "clock" };

const boxOf = (outcome: Outcome, v: Values, k = 1): NonNullable<LookRound["box"]> => ({
  outcome,
  score: { shown: Math.round(v.score * k), value: v.score, max: 200, text: String(Math.round(v.score * k)), pending: false },
  // As boxValues gives them: a stored figure, or (a loss, which stores one part) the time as words.
  parts: v.parts.map(([name, value, max]) => (typeof value === "string" ? { name, shown: null, value: null, max, text: value } : { name, shown: value, value, max, text: String(value) })),
  line: v.line,
  button: true,
});

/** Each game's finishes and boxes from the two boards they end on. */
function endings(base: LookRound, won: Partial<LookRound>, lost: Partial<LookRound>, ms: { win: number; loss: number }, values: { win: Values; loss: Values }, peak = { win: 0.5, loss: 0.5 }): LooksShot[] {
  const out: LooksShot[] = [];
  for (const [kind, outcome, board, v] of [["win", WIN, won, values.win], ["lose", CLOCK, lost, values.loss]] as const) {
    const run = kind === "win" ? ms.win : ms.loss;
    const round: LookRound = { ...base, ...board, locked: true };
    const at = (t: number, still = false) => ({ phase: "finish" as const, outcome, ms: run, at: t, still });
    out.push({ name: `${kind}-0-last`, round: { ...base, ...board } });
    out.push({ name: `${kind}-1-peak`, round: { ...round, moment: at(kind === "win" ? peak.win : peak.loss) } });
    out.push({ name: `${kind}-2-settle`, round: { ...round, moment: at(1) } });
    out.push({ name: `box-${kind}`, round: { ...round, moment: { phase: "box", outcome, ms: 0, at: 1, still: true }, box: boxOf(outcome, v) } });
  }
  return out;
}

function lookout(level: Level, seed: number): LooksShot[] {
  const p = dealLookoutPlay(level, seed) as WordSearchPuzzleData;
  const limitMs = LOOKOUT_PLAY[level].timeLimitMs;
  const words = p.placements ?? [];
  const gaps = gapsOf(p.messages?.[0] ?? "");
  const found = (n: number) => ({ wsSelections: words.slice(0, n).map((x) => x.cells), wsFound: words.slice(0, n) });
  const base: LookRound = { type: "wordsearch", view: "play", puzzle: p, state: found(Math.ceil(words.length / 2)), msLeft: limitMs * 0.7, limitMs };
  const full = { state: { ...found(words.length), wsGaps: gaps, wsCursor: gaps[0], wsRead: true }, msLeft: limitMs * 0.6 };
  const n = words.length;
  const missed = n - (level === "easy" ? 1 : 2);
  const answer = encodeLookout(words.map((x) => x.cells), [gaps]);
  return [
    { name: "play-start", round: { ...base, state: found(0) } },
    { name: "play-mid", round: base },
    { name: "full-first", round: { ...base, ...full, state: { ...found(n), wsGaps: gaps.slice(0, 1), wsCursor: gaps[0] } } },
    { name: "full", round: { ...base, ...full } },
    ...endings(base, full, { state: found(missed), msLeft: 900 }, { win: 3900, loss: 3500 }, {
      win: { score: 185, parts: [["Finish", 150, 150], ["Speed", 15, 30], ["Message", 20, 20]], line: `${n} routes · Message read` },
      loss: { score: Math.round((149 * missed) / n), parts: [["Progress", Math.round((149 * missed) / n), 149], ["Time", `${limitMs / 1000} s of ${limitMs / 1000}`, null]], line: `${missed} of ${n} routes traced` },
    }),
    // Practice and the Daily, whose finish has the answers: the bands over the missed words. In a room there are none.
    { name: "lose-1-peak-known", round: { ...base, state: found(missed), msLeft: 900, locked: true, knows: true, moment: { phase: "finish", outcome: CLOCK, ms: 3500, at: 0.5, still: false } } },
    { name: "lose-2-settle-known", round: { ...base, state: found(missed), msLeft: 900, locked: true, knows: true, moment: { phase: "finish", outcome: CLOCK, ms: 3500, at: 1, still: false } } },
    { name: "reveal-win", round: { ...base, view: "reveal", reveal: { answer, correct: true, msRemaining: 60_000, extra: null } } },
    { name: "reveal-loss", round: { ...base, view: "reveal", reveal: { answer: encodeLookout(words.slice(0, missed).map((x) => x.cells), []), correct: false, msRemaining: 0, extra: null } } },
    { name: "intro", round: { ...base, view: "intro" } },
  ];
}

function roundabout(level: Level, seed: number): LooksShot[] {
  const p = dealRoundaboutPlay(level, seed) as LetterWheelPuzzleData;
  const limitMs = ROUNDABOUT_PLAY[level].timeLimitMs;
  const words = p.words ?? [];
  const n = words.length;
  const filled = (count: number) => ({ lwFilled: words.map((w, i) => (i < count ? w : undefined)), lwLog: words.slice(0, count) });
  const some = Math.floor(n * 0.4);
  const base: LookRound = { type: "letterwheel", view: "play", puzzle: p, state: filled(some), msLeft: limitMs * 0.7, limitMs };
  // Pick the longest open slot, then hold a trace of its first three letters.
  const at = words.reduce((best, w, i) => (i >= some && w.length > (words[best]?.length ?? 0) ? i : best), some);
  const act = async (pg: Page) => {
    const slot = p.slots[at]!;
    const cells = lwSlotCells(slot, p.cols);
    const own = cells.find((c) => p.slots.filter((x) => lwSlotCells(x, p.cols).includes(c)).length === 1) ?? cells[0]!;
    await pg.locator(`[data-lw-cell="${own}"]`).click();
    const used: number[] = [];
    for (const ch of words[at]!.slice(0, 3)) used.push([...p.letters].findIndex((l, i) => l === ch && !used.includes(i)));
    const discs = await pg.locator("[data-lw-wheel] .letter-shuffle-tile").all();
    for (const [k, i] of used.entries()) {
      const b = (await discs[i]!.boundingBox())!;
      await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
      if (!k) await pg.mouse.down();
    }
    await pg.waitForTimeout(150);
  };
  const done = Math.floor(n * 0.6);
  const part = Math.round((130 * done) / n);
  return [
    { name: "play-start", round: { ...base, state: filled(0) } },
    { name: "play-mid", round: base, act },
    ...endings(base, { state: filled(n), msLeft: limitMs * 0.4 }, { state: filled(done), msLeft: 900 }, { win: 3900, loss: 3400 }, {
      win: { score: 185, parts: [["Finish", 150, 150], ["Speed", 15, 30], ["Accuracy", 20, 20]], line: `All ${n} slots filled` },
      loss: { score: part, parts: [["Progress", part, 130], ["Time", `${limitMs / 1000} s of ${limitMs / 1000}`, null]], line: `${done} of ${n} slots filled` },
    }, { win: 0.38, loss: 0.5 }),
    { name: "reveal-win", round: { ...base, view: "reveal", reveal: { answer: lwEncodeLog(words), correct: true, msRemaining: 60_000, extra: { misses: 0 } } } },
    { name: "reveal-loss", round: { ...base, view: "reveal", reveal: { answer: lwEncodeLog(words.slice(0, done)), correct: false, msRemaining: 0, extra: { misses: 2 } } } },
    { name: "intro", round: { ...base, view: "intro" } },
  ];
}

function nucleus(level: Level, seed: number): LooksShot[] {
  const p = dealNucleusPlay(level, seed) as WordsmithPuzzleData;
  const limitMs = NUCLEUS_PLAY[level].timeLimitMs;
  const target = p.target ?? 0;
  const pool = (p.words ?? []).map((w) => w.word);
  // Everyday words that fit, the dearest for its uses first, until the target.
  type Fit = { w: string; price: { value: number; uses: number | null } };
  const perUse = (x: Fit) => x.price.value / (x.price.uses || 1);
  const orders: ((a: Fit, b: Fit) => number)[] = [
    (a, b) => Number(a.price.value > target / 3) - Number(b.price.value > target / 3) || perUse(b) - perUse(a),
    (a, b) => perUse(b) - perUse(a),
    (a, b) => b.price.value - a.price.value,
    (a, b) => (a.price.uses ?? 0) - (b.price.uses ?? 0),
  ];
  const plan = (order: (a: Fit, b: Fit) => number) => {
  const win: string[] = [];
  for (let guard = 0; guard < 40 && !runNucleus(p, win).reached; guard += 1) {
    const run = runNucleus(p, win);
    const next = pool
      .filter((w) => !win.includes(w) && w.length < p.letters.length)
      .map((w) => ({ w, price: nucleusPrice(p, run.state, w) }))
      .filter((x) => x.price.uses !== null)
      .sort(order)[0];
    if (!next) break;
    win.push(next.w);
  }
  return win;
  };
  const plans = orders.map(plan);
  const win = plans.find((w) => runNucleus(p, w).reached);
  if (!win) throw new Error(`Nucleus ${level}: no plan reaches the target of seed ${seed}`);
  const state = (words: string[]) => ({ wordsmithFound: [...runNucleus(p, words).words].reverse() });
  const mid = win.slice(0, Math.max(1, Math.floor(win.length * 0.6)));
  const base: LookRound = { type: "wordsmith", view: "play", puzzle: p, state: state(mid), msLeft: limitMs * 0.7, limitMs };
  const pick = (played: string[]) => async (pg: Page) => {
    const run = runNucleus(p, played);
    const word = pool.find((w) => !played.includes(w) && w.length === Math.max(5, NUCLEUS_PLAY[level].minLength) && nucleusPrice(p, run.state, w).uses !== null) ?? win.at(-1)!;
    const used: number[] = [];
    for (const ch of word) {
      const i = p.letters.map((l, k) => ({ l: l.toUpperCase(), k, left: k === 4 ? 9 : (run.state.charges[k] ?? 0) })).filter((t) => t.l === ch && !used.includes(t.k)).sort((a, b) => b.left - a.left)[0]!.k;
      used.push(i);
      await pg.locator(`[data-wordsmith-tile="${i}"]`).first().click();
    }
    await pg.waitForTimeout(150);
  };
  const lost = win.slice(0, Math.max(1, Math.floor(win.length * 0.75)));
  const value = runNucleus(p, lost).value;
  const part = Math.round((130 * value) / target);
  const uses = runNucleus(p, win).uses;
  // The every-tile word on its own: the refill used, the bead beside the count empty.
  const every = pool.find((w) => w.length === p.letters.length && !runNucleus(p, [w]).reached);
  return [
    { name: "play-start", round: { ...base, state: state([]) } },
    { name: "play-mid", round: base, act: pick(mid) },
    ...(every ? [{ name: "play-refilled", round: { ...base, state: state([every]) } }] : []),
    ...endings(base, { state: state(win), msLeft: limitMs * 0.4 }, { state: state(lost), msLeft: 900 }, { win: 3700, loss: 3400 }, {
      win: { score: 185, parts: [["Finish", 150, 150], ["Speed", 15, 30], ["Letters", 20, 20]], line: `Target met in ${uses} charges` },
      loss: { score: part, parts: [["Progress", part, 130], ["Time", `${limitMs / 1000} s of ${limitMs / 1000}`, null]], line: `${value} of ${target} banked` },
    }),
    { name: "reveal-win", round: { ...base, view: "reveal", reveal: { answer: win.join(","), correct: true, msRemaining: 40_000, extra: { points: target, uses } } } },
    { name: "reveal-loss", round: { ...base, view: "reveal", reveal: { answer: lost.join(","), correct: false, msRemaining: 0, extra: null } } },
    { name: "intro", round: { ...base, view: "intro" } },
  ];
}

function thief(level: Level, seed: number): LooksShot[] {
  const p = dealThiefPlay(level, seed) as WordThiefPuzzleData;
  const limitMs = THIEF_PLAY[level].timeLimitMs;
  const proof = thiefDealProof(p).moves;
  const played = (n: number, ms = limitMs) => ({ played: encodeThiefLog(proof.slice(0, n).map((m): ThiefMove => ({ ...m, ms: Math.min(m.ms, ms) }))), state: {} });
  const run = (n: number) => replayAnswer(p, encodeThiefLog(proof.slice(0, n)), limitMs);
  // Held on the grow with the most words already banked before the goal.
  const grows = proof.flatMap((m, i) => (m.slot !== null && i > 0 && run(i).points < p.goal ? [i] : []));
  const at = grows.at(-1) ?? Math.min(2, proof.length - 1);
  const next = proof[at]!;
  const base: LookRound = { type: "wordthief", view: "play", puzzle: p, ...played(at), msLeft: limitMs - next.ms - 200, limitMs };
  const act = async (pg: Page) => {
    await pg.waitForTimeout(900);
    const from = next.slot === null ? "" : run(at).bank[next.slot]!;
    if (next.slot !== null) await pg.locator("[data-thief-bank] [data-thief-word]").nth(next.slot).click();
    const held = [...from];
    for (const ch of next.word) {
      const pos = held.indexOf(ch);
      if (pos >= 0) held[pos] = "";
      const tile = pos >= 0 ? pg.locator(`[data-thief-tile="word-${next.slot}-${pos}"]`) : pg.locator("[data-thief-pool] [data-thief-tile]:not([disabled])").filter({ hasText: ch }).first();
      await tile.click();
    }
    await pg.waitForTimeout(150);
  };
  const settle = (pg: Page) => pg.waitForTimeout(700);
  let short = proof.length;
  while (short > 1 && run(short).points >= p.goal) short -= 1;
  const won = run(proof.length);
  const lost = run(short);
  const part = Math.round((130 * lost.points) / p.goal);
  const over = Math.max(0, won.points - p.goal);
  return [
    { name: "play-start", round: { ...base, ...played(0), msLeft: limitMs - 12_000 }, act: settle },
    { name: "play-mid", round: base, act },
    { name: "play-goal", round: { ...base, ...played(proof.length), msLeft: 6_000 }, act: settle },
    ...endings(base, { ...played(proof.length), msLeft: Math.max(4_000, limitMs - proof.at(-1)!.ms - 300) }, { ...played(short), msLeft: 3_000 }, { win: 3800, loss: 3500 }, {
      win: { score: 190, parts: [["Finish", 150, 150], ["Speed", 20, 30], ["Extra points", 20, 20]], line: `${won.points} banked · ${over} over target` },
      loss: { score: part, parts: [["Progress", part, 130], ["Time", `${limitMs / 1000} s of ${limitMs / 1000}`, null]], line: `${lost.points} of ${p.goal} banked` },
    }, { win: 0.42, loss: 0.42 }).map((s) => ({ ...s, act: settle })),
    ...([["win", won, true], ["loss", lost, false]] as const).map(([name, r, correct]) => ({ name: `reveal-${name}`, round: { ...base, view: "reveal" as const, reveal: { answer: "", correct, msRemaining: 0, extra: { words: r.bank, points: r.points, net: r.points, goal: p.goal, extraPoints: over, rejects: 1, longest: r.bank.reduce((a, w) => (w.length > a.length ? w : a), ""), reachedMs: r.reachedMs, chain: [], couldChain: [], couldHave: won.bank.slice(0, 4) } } } })),
    { name: "intro", round: { ...base, view: "intro" } },
  ];
}

export function looksRounds(type: PuzzleType, level: Level, seed: number): LooksShot[] {
  // The generator stamps a deal's level on it; these come straight from the dealers.
  return roundsFor(type, level, seed).map((s) => ({ ...s, round: { ...s.round, puzzle: stampLevel(s.round.puzzle, level) } }));
}

function roundsFor(type: PuzzleType, level: Level, seed: number): LooksShot[] {
  switch (type) {
    case "wordsearch": return lookout(level, seed);
    case "letterwheel": return roundabout(level, seed);
    case "wordsmith": return nucleus(level, seed);
    case "wordthief": return thief(level, seed);
    default: throw new Error(`no rounds for ${type}`);
  }
}

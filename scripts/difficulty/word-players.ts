/**
 * The Word games' people on today's stamps (2 Jan 2027, scripts/difficulty/measure.ts): Nucleus 8, Forage 7, Roundabout 7 and
 * Lookout 9. The people are word-human.ts's (what they know by word length, 1.6 x the find time a letter past four, entry at
 * the human limits), with a beginner added. What is new is what they play for: Nucleus's uses, Forage's target and then its
 * dark tiles, Roundabout's crossings, Lookout's message. Script-only; the server grades every run.
 */
import { isEverydayWord } from "../../src/lib/duel/dictionary.server";
import { lwEncodeLog, lwSlotCells } from "../../src/lib/duel/letterWheel";
import type { LetterWheelPuzzleData, WordHuntPuzzleData, WordSearchPuzzleData, WordsmithPuzzleData } from "../../src/lib/duel/types";
import { wsRowsOf } from "../../src/lib/duel/wordSearch";
import { forageWorth } from "../../src/lib/duel/wordPlay/forage";
import { encodeLookoutClues, type LookoutCheck } from "../../src/lib/duel/wordPlay/lookoutClues";
import { gapsOf } from "../../src/lib/duel/wordPlay/lookout";
import { nucleusPrice, runNucleus } from "../../src/lib/duel/wordPlay/nucleus";
import { nucleusWords } from "../../src/lib/duel/wordPlay/nucleus.server";
import { thinkMs, type Rng, type Skill, type Step } from "../puzzle-fairness/kit";
import { entryMs, findSeconds, knows, type WordPerson } from "../word-human";

/** How much a person plays for the score rather than the first word seen: 0 the first word, 1 the best-paying word. */
const aim = (p: WordPerson) => (p.findS <= 1.5 ? 1 : p.findS <= 4 ? 0.65 : 0.15);
const spread = (rng: Rng, sd = 0.35) => Math.exp(rng.normal(0, sd));

/**
 * Nucleus: the next word is the one that pays best for the time it takes to see and the letter uses it costs (weighed by
 * `aim`; a beginner takes the easiest to see). Words the ring can't pay for are left. Slips are refused words: time only.
 */
export function playNucleusTarget(d: WordsmithPuzzleData, p: WordPerson, rng: Rng, limitMs: number): Step[] {
  const pool = nucleusWords(d.letters, d.minLength ?? 4).filter((w) => w.length < d.letters.length && knows(p, w, isEverydayWord(w)));
  const spot = new Map(pool.map((w) => [w, findSeconds(p, w.length) * spread(rng, 0.45)]));
  const made: string[] = [];
  const steps: Step[] = [];
  const target = d.target ?? 1;
  let t = 0;
  let run = runNucleus(d, made);
  while (!run.reached) {
    const left = target - run.value;
    const uses = run.state.charges.reduce((a, c) => a + Math.max(0, c), 0);
    const open = pool.filter((w) => !made.includes(w)).map((w) => ({ w, price: nucleusPrice(d, run.state, w) })).filter((x) => x.price.uses !== null);
    if (!open.length) break;
    const value = (x: (typeof open)[number]) => Math.min(left, x.price.value);
    // What the rest of the run must average a use: a word well under it costs the finish.
    const need = left / Math.max(1, uses);
    const key = (x: (typeof open)[number]) => {
      const thrift = Math.min(1.6, value(x) / Math.max(1, x.price.uses!) / Math.max(0.01, need * 1.25));
      return -Math.log(spot.get(x.w)!) * (1 - 0.55 * aim(p)) + 2.4 * aim(p) * Math.log(Math.max(0.05, thrift)) + 0.5 * aim(p) * Math.log(value(x));
    };
    const next = open.sort((a, b) => key(b) - key(a))[0]!;
    while (rng.chance(p.slip)) t += p.slipS * 1000 * spread(rng, 0.3);
    t += findSeconds(p, next.w.length) * spread(rng) * 1000 * (1 + (p.depletion * made.length) / 12) + entryMs(next.w.length + 1);
    if (t > limitMs) break;
    made.push(next.w);
    run = runNucleus(d, made);
    steps.push({ answer: made.join(","), atMs: Math.round(t) });
  }
  return steps;
}

/** Forage: words by what they pay for the time, then, the target met, by the dark tiles they light. */
export function playForageTarget(d: WordHuntPuzzleData, p: WordPerson, rng: Rng, limitMs: number): Step[] {
  const min = (d as { minLength?: number }).minLength ?? 4;
  const pool = (d.words ?? []).filter((w) => w.word.length >= min && knows(p, w.word, isEverydayWord(w.word))).map((w) => ({ ...w, s: findSeconds(p, w.word.length) * (0.9 / 0.8) * spread(rng, 0.45) }));
  const lit = new Set<number>();
  const made: string[] = [];
  const steps: Step[] = [];
  let value = 0;
  let t = 0;
  const all = pool.length;
  while (pool.length) {
    const reached = value >= (d.target ?? Infinity);
    const key = (w: (typeof pool)[number]) => {
      const worth = reached ? 0.3 + 3 * w.path.filter((c) => !lit.has(c)).length : forageWorth(d.grid, w.path, d.golden).value;
      return aim(p) * Math.log(worth) - Math.log(w.s);
    };
    pool.sort((a, b) => key(b) - key(a));
    const w = pool.shift()!;
    while (rng.chance(p.slip)) t += p.slipS * 1000 * spread(rng, 0.3);
    t += findSeconds(p, w.word.length) * (0.9 / 0.8) * spread(rng) * 1000 * (1 + (p.depletion * made.length) / Math.max(12, all)) + entryMs(w.path.length);
    if (t > limitMs) break;
    made.unshift(`${w.word.toUpperCase()}:${w.path.join("-")}`);
    w.path.forEach((c) => lit.add(c));
    value += forageWorth(d.grid, w.path, d.golden).value;
    steps.push({ answer: made.join(","), atMs: Math.round(t) });
  }
  return steps;
}

/**
 * Roundabout: the slots are its everyday words; each letter a crossing shows makes the word quicker to see (up to four times
 * as quick with every letter but one), and a word the person wouldn't think of comes once over half of it shows. A slip is half
 * the time a word that isn't real (traced, 2 points), else a real one that isn't in the crossword (time only).
 */
export function playRoundaboutSlots(d: LetterWheelPuzzleData, p: WordPerson, rng: Rng, limitMs: number): Step[] {
  const words = (d.words ?? []).map((w) => w.toUpperCase());
  const own = words.map(() => spread(rng, 0.45));
  const shown = new Set<number>();
  const done = new Set<number>();
  const traces: string[] = [];
  const steps: Step[] = [];
  let t = 0;
  while (done.size < words.length) {
    const open = words.map((w, i) => ({ w, i })).filter(({ i }) => !done.has(i)).map(({ w, i }) => {
      const cells = lwSlotCells(d.slots[i]!, d.cols);
      const share = cells.filter((c) => shown.has(c)).length / cells.length;
      const sees = knows(p, w, true) || share >= 0.5;
      // The wheel shows every letter and the slot its length: a little quicker than Nucleus's open ring.
      return { w, i, s: (sees ? 1 : 2.5) * 0.8 * findSeconds(p, Math.max(3, w.length)) * own[i]! * (1 - 0.75 * share) * (1 + 0.5 * (done.size / words.length)) };
    });
    const next = open.sort((a, b) => a.s - b.s)[0]!;
    while (rng.chance(p.slip)) {
      t += p.slipS * 1000 * spread(rng, 0.3);
      if (rng.chance(0.5)) traces.push(next.w.slice(1) + next.w[0]);
    }
    t += (next.s / own[next.i]!) * spread(rng) * 1000 + entryMs(next.w.length);
    if (t > limitMs) break;
    traces.push(next.w);
    done.add(next.i);
    lwSlotCells(d.slots[next.i]!, d.cols).forEach((c) => shown.add(c));
    words.forEach((_, i) => { if (lwSlotCells(d.slots[i]!, d.cols).every((c) => shown.has(c))) done.add(i); });
    steps.push({ answer: lwEncodeLog(traces), atMs: Math.round(t) });
  }
  return steps;
}

/**
 * Lookout: 9 s to spot a word on a 10 x 10 (the kit's rate), by the grid's area, a fifth quicker with no diagonals. Once the
 * search is two thirds lit a good player reads the message (0.5 s a letter, a wrong Check at the slip rate), a master once half
 * is; a beginner tries it only when everything is lit and there is time.
 */
export function playLookoutClues(d: WordSearchPuzzleData, skill: Skill, rng: Rng, limitMs: number): Step[] {
  const places = rng.shuffle(d.placements ?? []);
  const line = d.messages?.[0] ?? "";
  const gaps = gapsOf(line);
  const straight = places.every((x) => Math.abs(x.cells[1]! - x.cells[0]!) === 1 || Math.abs(x.cells[1]! - x.cells[0]!) === d.size);
  const base = ((9 * d.size * wsRowsOf(d)) / 100) * (straight ? 0.8 : 1) * (1 + 0.05 * Math.max(0, places.length - 6));
  const readAt = skill.pace <= 0.6 ? 0.5 : skill.pace <= 1.2 ? 0.67 : 2;
  const drags: number[][] = [];
  const checks: LookoutCheck[] = [];
  const steps: Step[] = [];
  let t = 0;
  let found = 0;
  let uncovered: string | null = null;
  let read = false;
  const push = () => steps.push({ answer: encodeLookoutClues(drags, checks), atMs: Math.round(t) });
  const readIt = () => {
    read = true;
    t += thinkMs(rng, 2 + 0.35 * line.length + 0.5 * gaps.length, skill);
    if (rng.chance(Math.min(0.8, skill.err * 2))) {
      checks.push({ after: drags.length, gaps: gaps.map((g, i) => (i === 0 ? g + 1 : g)) });
      push();
      t += thinkMs(rng, 3, skill);
    }
    checks.push({ after: drags.length, gaps });
    const left = places.slice(found).sort((a, b) => a.cells.length - b.cells.length);
    const first = (d.placements ?? []).filter((x) => left.includes(x)).sort((a, b) => a.cells.length - b.cells.length)[0];
    uncovered = first?.word ?? null;
    push();
  };
  for (const [i, x] of places.entries()) {
    if (!read && found / places.length >= readAt && i < places.length) readIt();
    if (x.word === uncovered) { found++; continue; }
    if (rng.chance(skill.err)) t += thinkMs(rng, base * 0.5, skill);
    t += thinkMs(rng, base, skill);
    drags.push([...x.cells]);
    found++;
    push();
  }
  if (!read && t < limitMs) readIt();
  return steps;
}

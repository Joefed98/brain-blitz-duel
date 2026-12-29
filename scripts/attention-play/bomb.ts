/** Bomb Defusal bombVersion 4 (docs/gameplay/games/bomb.md): one order on a changing panel, failed attempts, and 200 on every deal. */
import {
  BOMB_PLAY_LEVELS,
  BOMB_VERSION_PLAY,
  bombFirstBreak,
  bombPlay,
  bombPlayClues,
  bombSolutions,
  decodeBombLog,
  encodeBombLog,
} from "../../src/lib/duel/attentionPlay/bombDefusal";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { BombPuzzleData } from "../../src/lib/duel/types";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

/** The page's table: wires, steps, seconds, cuts that change the panel. */
const WANT = { easy: [5, 4, 90, 1], normal: [7, 6, 75, 1], hard: [7, 6, 72, 2], expert: [7, 6, 64, 2] } as const;

/**
 * The page's rules read a second way, from the cards' ids alone and whole orders only (nothing shared with the game's
 * own reader): every order of the panel's actions that fits every card.
 */
function ordersThatFit(p: BombPuzzleData): string[] {
  const cards = p.rules.map((r) => r.id.split(":"));
  const actions = [...p.wires.map((_, i) => `w${i}`), "bA", "bB"];
  const fits = (seq: string[]) => {
    const panelAt = (n: number) => {
      let sw: string = p.switchPosition;
      const wires: string[] = [...p.wires];
      for (const a of seq.slice(0, n)) for (const [k, by, x, y] of cards) {
        if (by !== a) continue;
        if (k === "move") sw = x!;
        if (k === "turn") wires[Number(x)] = y!;
      }
      return { sw, wires };
    };
    const at = (a: string) => seq.indexOf(a);
    const cut = seq.filter((a) => a[0] === "w");
    return cards.every(([k, a, b, c]) => {
      if (k === "move" || k === "turn") return true;
      if (k === "step") return seq[Number(a) - 1] === b;
      if (k === "before") return at(a!) >= 0 && at(b!) > at(a!);
      if (k === "next") return at(a!) >= 0 && at(b!) === at(a!) + 1;
      if (k === "no") return at(a!) < 0;
      if (k === "cuts") return cut.length === Number(a);
      if (k === "both-buttons") return at("bA") >= 0 && at("bB") >= 0;
      if (k === "every") return p.wires.every((w, i) => w !== a || at(`w${i}`) >= 0);
      if (k === "none") return p.wires.every((w, i) => w !== a || at(`w${i}`) < 0);
      if (k === "when") return at(a!) >= 0 && panelAt(at(a!)).sw === b;
      if (k === "whenwire") return at(a!) >= 0 && panelAt(at(a!)).wires[Number(b)] === c;
      return false;
    });
  };
  const out: string[] = [];
  const seq: string[] = [];
  const walk = () => {
    if (seq.length === p.stepCount) {
      if (fits(seq)) out.push(seq.join(","));
      return;
    }
    for (const a of actions) if (!seq.includes(a)) { seq.push(a); walk(); seq.pop(); }
  };
  walk();
  return out;
}

/** Someone who reads no clue and only learns which step broke: whether they defuse before the buzzer, at 0.2 s a tap. */
function blindGuess(p: BombPuzzleData, limitMs: number, restoreMs: number, checks: boolean, rand: () => number): boolean {
  const clues = bombPlayClues(p)!;
  const actions = [...p.wires.map((_, i) => `w${i}`), "bA", "bB"].sort(() => rand() - 0.5);
  const bad = new Set<string>();
  let t = 0;
  const next = (): string[] => {
    // The first untried order: every prefix known to break is skipped, and a prefix with nothing left after it breaks too.
    const seq: string[] = [];
    const go = (): boolean => {
      if (seq.length === p.stepCount) return !bad.has(seq.join());
      for (const a of actions) {
        if (seq.includes(a) || bad.has([...seq, a].join())) continue;
        seq.push(a);
        if (go()) return true;
        bad.add(seq.join());
        seq.pop();
      }
      return false;
    };
    go();
    return seq;
  };
  for (;;) {
    const seq = next();
    const broke = bombFirstBreak(p, clues, seq);
    t += 200 * ((broke && checks ? Math.min(broke.step + 1, seq.length) : seq.length) + 1);
    if (t > limitMs) return false;
    if (!broke) return true;
    bad.add(seq.slice(0, broke.step + 1).join());
    t += restoreMs;
  }
}

export function checkBomb(fail: Fail): string {
  let deals = 0;
  let enumerated = 0;
  const blind: string[] = [];
  for (const level of LEVELS) {
    const [wires, steps, secs, changes] = WANT[level];
    const row = BOMB_PLAY_LEVELS[level];
    const n = dealsPerLevel(60, 400);
    let guessed = 0;
    for (let i = 0; i < n; i++) {
      const seed = 5_501 + i * 37;
      const p = dealAt("bomb", level, seed) as BombPuzzleData;
      const tag = `bomb ${level} seed ${seed}`;
      deals++;
      const rules = bombPlay(p);
      const limit = puzzleTimeLimitMs(p);
      if (p.bombVersion !== BOMB_VERSION_PLAY || !rules || p.bombInstant) { fail(`${tag}: version ${p.bombVersion}, play ${norm(rules)}`); continue; }
      if (p.wires.length !== wires || p.stepCount !== steps || limit !== secs * 1000 || !!rules.checks !== (level === "expert")) fail(`${tag}: ${p.wires.length} wires, ${p.stepCount} steps, ${limit} ms`);
      const clues = bombPlayClues(p);
      const plan = p.sequence!.split(",");
      if (!clues || p.rules.some((r) => !r.text)) { fail(`${tag}: a card doesn't read`); continue; }
      const moved = clues.filter((c) => c.kind === "move" || c.kind === "turn");
      if (moved.length !== changes || (level === "expert") !== clues.some((c) => c.kind === "turn")) fail(`${tag}: ${moved.length} changes`);

      // One order, and every clue needed for it.
      const found = bombSolutions(p, clues, 3);
      if (found.length !== 1 || found[0]!.join() !== p.sequence) fail(`${tag}: ${found.length} orders fit`);
      if (i < (level === "easy" ? 60 : 6)) {
        const all = ordersThatFit(p);
        enumerated++;
        if (all.length !== 1 || all[0] !== p.sequence) fail(`${tag}: ${all.length} orders fit when every one is read whole`);
      }
      clues.forEach((c, k) => {
        const without = bombSolutions(p, clues.filter((_, j) => j !== k), 2);
        const change = c.kind === "move" || c.kind === "turn";
        if (change ? without.length === 1 && without[0]!.join() === p.sequence : without.length < 2) fail(`${tag}: "${p.rules[k]!.text}" isn't needed`);
      });
      const pub = splitPuzzle(p).pub as BombPuzzleData;
      if (pub.sequence || pub.required || pub.constraints) fail(`${tag}: the phone gets the order`);

      // 200 for the order sent inside the full-speed time, 170 on the bell, 5 off a failed attempt that no Reset clears.
      const right = encodeBombLog({ attempts: [plan], draft: [] });
      const best = gradeAnswer(p, right, limit - row.fullByS * 1000);
      if (best.score !== 200 || !best.isCorrect) fail(`${tag}: the order scores ${best.score}`);
      if (gradeAnswer(p, right, 0).score !== 170) fail(`${tag}: a defuse on the bell isn't 150 + 20`);
      const wrong = [plan[1]!, plan[0]!, ...plan.slice(2)];
      if (!bombFirstBreak(p, clues, wrong)) fail(`${tag}: a swapped order breaks nothing`);
      for (const fails of [1, 3, 6]) {
        const log = encodeBombLog({ attempts: [...Array.from({ length: fails }, () => wrong), plan], draft: [] });
        const g = gradeAnswer(p, log, limit - row.fullByS * 1000);
        if (g.score !== 200 - Math.min(20, 5 * fails) || extraOf(g)["fails"] !== fails) fail(`${tag}: ${fails} failed attempts score ${g.score}`);
      }
      // More failures than their holds leave room for were never played.
      if (gradeAnswer(p, encodeBombLog({ attempts: [wrong, wrong, plan], draft: [] }), limit - 2 * rules.restoreMs + 1_000).isCorrect) fail(`${tag}: two failures inside one hold defuse it`);
      // Unfinished: the best right start less one a failure, over the steps; the order entered but never sent is no defuse.
      const at = (attempts: string[][], draft: string[]) => gradeAnswer(p, encodeBombLog({ attempts, draft }), 0);
      const share = (k: number) => Math.round((130 * k) / steps);
      if (at([], plan.slice(0, 3)).score !== share(3) || at([], []).score !== 0 || gradeAnswer(p, "", 0).score !== 0) fail(`${tag}: three right steps score ${at([], plan.slice(0, 3)).score}`);
      if (at([], plan).isCorrect || at([], plan).score !== 130) fail(`${tag}: the order never sent scores ${at([], plan).score}`);
      const offAtFour = [...plan.slice(0, 3), ...[plan[0]!]];
      if (at([offAtFour], plan.slice(0, 1)).score !== share(2) || at([wrong, wrong], [plan[0]!]).score !== 0) fail(`${tag}: a failure's step isn't taken off`);
      // The page's example: the same clue named every time, and no failure without one.
      const broke = bombFirstBreak(p, clues, wrong)!;
      if (broke.rule < 0 || !p.rules[broke.rule]!.text) fail(`${tag}: the failure names no clue`);
      if (encodeBombLog(decodeBombLog(right)) !== right) fail(`${tag}: the log doesn't read back`);
      let s = seed;
      if (blindGuess(p, limit, rules.restoreMs, !!rules.checks, () => ((s = (s * 48_271) % 2_147_483_647) / 2_147_483_647))) guessed++;
    }
    // Trying orders without reading a clue is a losing plan (Easy's few actions leave the most to luck).
    if (guessed / n > (level === "easy" ? 0.5 : 0.25)) fail(`bomb ${level}: a blind guesser defuses ${guessed} of ${n}`);
    blind.push(`${level} ${guessed}/${n}`);
  }
  return `bomb: ${deals} deals reach 200 with one order each (${enumerated} read again by whole-order enumeration); a guesser who reads no clue defuses ${blind.join(", ")}`;
}

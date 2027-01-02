/**
 * live-thief-check (docs/live/versus/thief.md): Word Thief live's rules, then the live games' standard proof (live-field-prove.ts).
 *
 *  1. The fingerprints are the solo game's own words, no more and no fewer, and no word can be read in them.
 *  2. The letters: what a level may deal, never more than the middle holds, and always something to make.
 *  3. No seat has an edge: every tick of whole matches with the seats swapped is the same tick.
 *  4. Each rule on its own: making, stealing, growing, refusals, too late, two at once, the end.
 *  5. Played online over bad lines, both phones, the server and the app's replay agree.
 *
 *   bun scripts/live-thief-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { thiefPoints, THIEF_MAX_LEN } from "../src/lib/duel/wordThief";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { THIEF_LIVE_WORD, thiefInput, thiefLiveGame as game, thiefLiveTurn, thiefLiveWith, thiefSpelt, type ThiefLiveState, type ThiefWordOn } from "../src/lib/live/games/thief/game";
import { thiefSpec } from "../src/lib/live/games/thief/spec";
import { THIEF_LIVE_TUNING as T, THIEF_LONGEST, THIEF_WORTH } from "../src/lib/live/games/thief/tuning";
import { thiefKnows } from "../src/lib/live/games/thief/words";
import { LEVELS } from "../src/lib/levels/levels";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";
import { THIEF_EVEN, THIEF_MASH, THIEF_WEAK, ThiefLiveBot, ThiefMind, thiefPlans, type ThiefSkill } from "./live-thief-bot";
import { THIEF_BOT_WORDS as WORDS } from "./live-thief-vocab";
import { thiefPrintsFile, thiefPrintsSaved } from "./live-thief-words";

type S = ThiefLiveState;
const check = checker("live-thief-check");
const word = (s: S, w: string, of = 0): ArcadeInputEvent => {
  const [a, b, c] = thiefInput(w, of);
  return { t: s.tick + 1, k: THIEF_LIVE_WORD, a: a!, b: b!, c: c!, d: 0 };
};

/* 1. */
{
  check(thiefPrintsSaved() === thiefPrintsFile(), "words: the fingerprints are those of the solo game's own list (bun scripts/live-thief-words.ts)");
  check(WORDS.length > 5_000 && WORDS.every(thiefKnows), `words: all ${WORDS.length} of them count`);
  const all = new Set(WORDS);
  let wrong = 0;
  let tried = 0;
  for (const w of WORDS) for (const x of [w.slice(1), `${w}S`, `${w}ED`, [...w].reverse().join(""), w.slice(0, -1)]) if (x.length >= 3 && x.length <= 7 && !all.has(x)) tried++, (wrong += thiefKnows(x) ? 1 : 0);
  check(wrong === 0, `words: of ${tried} that look like words but are not on the list none counts (${wrong} did)`);
  check(!["CAT", "TRACE", "LIGHT", "FLOWER"].some((w) => thiefPrintsSaved().includes(w)) && thiefPrintsSaved().length < 26_000, "words: none is written in the file the phone gets");
  check(WORDS.every((w) => { const [a, b] = thiefInput(w, 0); return thiefSpelt(a!, b!) === w; }) && thiefSpelt(27, 0) === "" && thiefSpelt(0, 5) === "", "words: an input spells each of them, and a broken one spells nothing");
  check(THIEF_LONGEST === THIEF_MAX_LEN && THIEF_WORTH.every((n, i) => n === thiefPoints("X".repeat(i))), "words: worth what they are in the solo game");
}

/* 2. */
const none = [null, null] as const;
const on = (s: S, until: number): S => {
  while (s.tick < until) s = game.step(s, none);
  return s;
};
{
  let bad = 0;
  let empty = 0;
  let stuck = 0;
  const open: number[] = [];
  for (const level of LEVELS)
    for (let seed = 1; seed <= 12; seed++) {
      let s = game.init(seed * 7919, { ...FIELD_SETUP, level });
      if (s.pool.length !== T.start) bad++;
      for (let t = 0; t < T.seconds * 60; t++) {
        s = game.step(s, none);
        if (s.pool.length > T.most || s.pool.some((l) => T.without[level].includes(l.c))) bad++;
        if (t % 900 !== 60) continue;
        const n = new Set(thiefPlans(s, WORDS, T.least[level]).map((p) => p.w)).size;
        open.push(n);
        if (n === 0) empty++;
      }
      if (s.letters !== T.start + Math.floor((T.seconds * 60 - T.first) / T.every)) stuck++;
    }
  check(bad === 0 && stuck === 0, "letters: one every two seconds, at most fourteen in the middle, and only those the level may have");
  open.sort((a, b) => a - b);
  check(empty === 0, `letters: with nobody playing there is always a word to make (between ${open[0]} and ${open.at(-1)}, half the time over ${open[open.length >> 1]})`);
}

/* 3. */
const play = (seed: number, a: ThiefSkill, b: ThiefSkill, flip = false, each?: (was: S, now: S, inputs: (ArcadeInputEvent | null)[]) => void): S => {
  const minds = [new ThiefMind(seed, a), new ThiefMind(seed + 500, b)];
  let s = game.init(seed * 7919, FIELD_SETUP);
  while (!game.isOver(s)) {
    const inputs = [0, 1].map((seat) => {
      const plan = minds[flip ? 1 - seat : seat]!.think(s, seat);
      return plan && word(s, plan.w, plan.of);
    });
    const next = game.step(s, inputs);
    each?.(s, next, inputs);
    s = next;
  }
  return s;
};
{
  let turned = true;
  const wins = [0, 0];
  let alike = 0;
  let steals = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const end = play(seed, THIEF_EVEN, THIEF_EVEN, false, (s, next, inputs) => {
      for (const k of [0, 1] as const) if (next.news[k].made !== s.news[k].made && next.news[k].made!.of && next.news[k].made!.of!.by !== k + 1) steals++;
      if (seed <= 6 && !same(thiefLiveTurn(next), game.step(thiefLiveTurn(s), [inputs[1]!, inputs[0]!]))) turned = false;
    });
    const w = game.standing(end).winner;
    if (w !== null) wins[w]!++;
    if (same(play(seed, THIEF_EVEN, THIEF_EVEN, true).points, [...end.points].reverse())) alike++;
  }
  check(turned, "rules: every tick of 6 whole matches with the seats swapped is the same tick of the swapped match");
  check(alike === 20, `rules: the same two players in each other's seats play the same match, each with their own points (${alike} of 20)`);
  check(steals >= 20, `rules: there is stealing in it (${steals} in 20 matches)`);
  check.note(`even scripted players, 20 matches: seat 1 won ${wins[0]}, seat 2 won ${wins[1]}`);
  const mash = Array.from({ length: 10 }, (_, i) => play(i + 1, THIEF_WEAK, THIEF_MASH).points);
  check(mash.filter(([a, m]) => a > m).length >= 8, `rules: typing whatever is there loses to a slow player with few words (${mash.map((p) => p.join("–")).join(" ")})`);
}

/* 4. */
{
  const laid = (pool: string, words: readonly (readonly [string, 1 | 2])[] = []): S => {
    const on0: ThiefWordOn[] = words.map(([w, by], i) => ({ id: i + 1, w, by, t: -200 }));
    const points = [1, 2].map((by) => on0.reduce((n, x) => n + (x.by === by ? THIEF_WORTH[x.w.length]! : 0), 0)) as [number, number];
    return { ...on(game.init(3, FIELD_SETUP), 61), pool: [...pool].map((c, i) => ({ id: i + 1, c, t: 0 })), words: on0, made: on0.map((x) => x.w), points };
  };
  let s = laid("CATRE");
  check(game.step(game.init(3, FIELD_SETUP), [word(s, "CAT"), null]).news[0].bad === null, "rules: nothing counts before the letters are out");
  let n = game.step(s, [word(s, "CAT"), null]);
  check(same(n.points, [1, 0]) && n.pool.map((l) => l.c).join("") === "RE" && n.words[0]!.by === 1, "rules: a word from the middle is yours, and its letters are gone from there");
  n = game.step(n, [null, word(n, "CART", 1)]);
  check(same(n.points, [0, 2]) && same(n.words.map((w) => [w.w, w.by]), [["CART", 2]]) && n.news[1].made?.of?.w === "CAT", "rules: all its letters and one more, mixed up, and it is theirs");
  const grown = game.step(n, [null, word(n, "TRACE", 2)]);
  check(same(grown.points, [0, 4]) && grown.news[1].made!.points === 2, "rules: your own can be grown the same way");
  s = laid("DRSXE", [["TRACE", 2], ["CAT", 1], ["REACTOR", 2]]);
  const no = (w: string, of = 0) => game.step(s, [word(s, w, of), null]);
  check(no("TRACED", 1).news[0].bad?.why === "end" && no("TRACED", 1).locked[0] === s.tick + 1 + T.lock && same(no("TRACED", 1).points, s.points), "rules: only adding on the end is refused, and locks Enter for a second and a half at no cost in points");
  check(no("RED").news[0].bad === null && no("XED").news[0].bad?.why === "word" && no("DOG").news[0].bad?.why === "letters" && no("DRESS").news[0].bad?.why === "letters" && no("RED", 2).news[0].bad?.why === "letters" && no("RE").news[0].bad?.why === "short", "rules: no word, letters that aren't there, letters of the word left out, too short: all refused");
  check(no("CAT", 2).news[0].bad?.why === "letters" && game.step({ ...s, pool: laid("CAT").pool }, [word(s, "CAT"), null]).news[0].bad?.why === "again", "rules: no word is made twice in a match");
  const hard = { ...laid("CATE"), level: LEVELS.indexOf("hard") };
  check(game.step(hard, [word(hard, "CAT"), null]).news[0].bad?.why === "short", "rules: on Hard a word has four letters or more");
  const out = no("XED");
  check(same(game.step(out, [word(out, "RED"), null]).points, out.points) && game.step(on(out, out.tick + T.lock), [word(out, "RED"), null]).points[0] === out.points[0] + 1, "rules: locked out, nothing counts; a second and a half later it does");
  s = laid("CATRE", [["TEN", 2]]);
  n = game.step(s, [word(s, "CAT"), null]);
  const late = game.step(n, [null, word(n, "CARE")]);
  check(late.news[1].late?.w === "CARE" && !late.locked[1], "rules: letters the other just used: late, and nothing is locked");
  n = game.step(s, [word(s, "RENT", 1), null]);
  check(game.step(n, [null, word(n, "TNEAC", 1)]).news[1].bad?.why === "word" && game.step(n, [null, word(n, "EATEN", 1)]).news[1].late?.w === "EATEN", "rules: a word that was just taken: late as well");
  // Both on one tick.
  s = laid("CATDOG");
  n = game.step(s, [word(s, "CAT"), word(s, "DOG")]);
  check(same(n.points, [1, 1]) && n.pool.length === 0, "two at once: letters for both, and both stand");
  s = laid("CATRE");
  n = game.step(s, [word(s, "CAT"), word(s, "TRACE")]);
  check(same(n.points, [0, 4]) && n.news[0].late?.w === "CAT", "two at once: not enough for both, and the longer word has it");
  const behind = { ...s, points: [5, 2] as const };
  n = game.step(behind, [word(s, "CAT"), word(s, "TEA")]);
  check(n.words.length === 1 && n.words[0]!.by === 2, "two at once: as long, and whoever is behind has it");
  n = game.step(s, [word(s, "CAT"), word(s, "TEA")]);
  check(n.words.length === 0 && n.pool.length === 5 && !n.locked.some(Boolean) && !!n.news[0].late && !!n.news[1].late, "two at once: level on points too, and neither has it");
}
{
  const end = (points: [number, number], decider: number, tick = T.seconds * 60): S => ({ ...game.init(1, FIELD_SETUP), tick, points, decider });
  check(game.isOver(end([T.target, 3], 0, 600)) && !game.isOver(end([T.target - 1, 3], 0, 600)) && game.standing(end([T.target, 3], 0)).winner === 0, "rules: 24 points win at once");
  check(game.isOver(end([5, 5], 0)) && game.standing(end([5, 5], 0)).winner === null, "rules: level at 90 seconds is a draw");
  check(!game.isOver(end([5, 5], 1)) && game.isOver(end([5, 6], 1, T.seconds * 60 + 9)) && game.isOver(end([5, 5], 1, game.runTicks)), "rules: level in a decider plays on, the first ahead wins, and 30 seconds more is the end of it");
  const score = (a: number, b: number) => [0, 1].map((seat) => game.score({ points: [a, b], winner: null, endTick: 1, left: [] } as never, seat));
  check(same(score(24, 12), [200, 100]) && same(score(30, 3), [200, 25]), "score: 24 points is 200, the rest in proportion");
  check(thiefSpec.target === T.target && thiefSpec.seconds === T.seconds, "screens: they say the rules' own numbers");
}

/* 5. */
await proveFieldGame(check, { game, bot: (_, seed) => new ThiefLiveBot(seed), at: 9_000 });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const short = thiefLiveWith({ ...T, seconds: 1 });
  const line = { ms: 40, jitter: 10 };
  const r = await playSim({ game: short, bots: [new ThiefLiveBot(1, undefined, short), new ThiefLiveBot(2, undefined, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a level decider", short, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 60, "a level decider: played on past the time to the next word, online");
}
check.report();
process.exit(0);

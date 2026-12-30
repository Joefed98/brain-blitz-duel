/**
 * True Colours (Speed, new, 18 Dec 2026; the signed round-3 mockup in #752,
 * docs/mockups/new-games-dec-2026/games/truecolours.md): a card flips; grab the object shown on it in its true colour
 * or, if none is, the one object that shares neither shape nor colour with the card. Twenty cards a round.
 *
 * Shared by the server (deal, grade) and the phone (stage, reveal): the deal, the tap log, the replay of the round's
 * timeline from the log, and the score. Born at `trueColoursRev` 1 on the puzzle standard's shape.
 *
 * Both sides replay the timeline from the taps alone. Card 0's timer starts at TC_FIRST_MS and in rev 3 a player
 * may grab it during orientation. A right grab turns the next card in TC_FLIP_MS. A lost card stays up for TC_LOCK_MS
 * from rev 2. In rev 1 wrong grabs do not advance the card and the third strike ends play. Ignore taps before a
 * face lands, in the lock and under TC_MIN_REACTION_MS after the face lands.
 */
import { saltSeed, seededRng } from "./seededRng";
import { fullOnlyWhenEarned } from "./speedGameplay";
import { STANDARD_UNFINISHED_CAP, cleanPoints, standardFinish, standardUnfinished, type StandardScore } from "./standard/shape";

export const TRUE_COLOURS_REV = 1;
/**
 * trueColoursRev 2 (22 Dec 2026, docs/gameplay/games/truecolours.md): the same decks with no streak and no third-error
 * end. A wrong grab locks taps and loses the card, as a card that runs out does; the run is 20 cards, 18 right finish it.
 */
export const TRUE_COLOURS_REV_AGREED = 2;
/** Distinct cards, a mix of rules throughout the deck and an early first flip. */
export const TRUE_COLOURS_REV_MIX = 3;
export type TrueColoursLevel = "easy" | "normal" | "hard" | "expert";
export const TRUE_COLOURS_LEVELS: readonly TrueColoursLevel[] = ["easy", "normal", "hard", "expert"];

/**
 * The seven objects, each with its one true colour (index = object = colour). The signed December 2026 set (Joe, 24 Dec
 * 2026): names for the words and the drawings only. A card stores indices, so the deal, the log and the score never see them.
 */
export const TC_OBJECTS = [
  { id: "gem", name: "gem", colName: "red" },
  { id: "boot", name: "boot", colName: "blue" },
  { id: "key", name: "key", colName: "green" },
  { id: "lamp", name: "lamp", colName: "yellow" },
  { id: "shell", name: "shell", colName: "white" },
  { id: "mug", name: "mug", colName: "purple" },
  { id: "flask", name: "flask", colName: "orange" },
] as const;
/** The set rounds before trueColoursRev 2 were drawn with (their own table and reveal still are, src/puzzles/trueColours.tsx). */
export const TC_OBJECTS_FIRST = [
  { id: "kite", name: "kite", colName: "red" },
  { id: "boot", name: "boot", colName: "blue" },
  { id: "key", name: "key", colName: "green" },
  { id: "lamp", name: "lamp", colName: "yellow" },
  { id: "shell", name: "shell", colName: "white" },
  { id: "umbrella", name: "umbrella", colName: "purple" },
  { id: "fish", name: "fish", colName: "pink" },
] as const;

export interface TrueColoursLevelRule {
  /** Objects on the table. */
  n: number;
  /** Objects on a card. */
  k: number;
  /** How long a card stays up (ms). */
  windowMs: number;
  /** Reaction points are full at or under this (ms). */
  fullByMs: number;
  /** Share of cards with an upside-down item (Hard, Expert) and with a word (Expert). */
  flip: number;
  word: number;
}
export const TRUE_COLOURS_LEVEL_RULES: Readonly<Record<TrueColoursLevel, TrueColoursLevelRule>> = {
  easy: { n: 5, k: 2, windowMs: 3000, fullByMs: 900, flip: 0, word: 0 },
  normal: { n: 5, k: 2, windowMs: 2400, fullByMs: 700, flip: 0, word: 0 },
  hard: { n: 6, k: 3, windowMs: 2000, fullByMs: 800, flip: 0.3, word: 0 },
  expert: { n: 7, k: 3, windowMs: 1600, fullByMs: 700, flip: 0.2, word: 0.25 },
};

export const TC_CARDS = 20;
export const TC_TIME_MS = 60_000;
/** Start of the first timed window. In rev 1 and 2 this is also the end of the opening flip. */
export const TC_FIRST_MS = 1500;
/** After a right grab or a timed-out card, the next card's face lands this much later. */
export const TC_FLIP_MS = 250;
export const TC_LOCK_MS = 600;
export const TC_MIN_REACTION_MS = 200;
export const TC_STRIKES = 3;
export const TC_WRONG_COST = 5;
export const TC_REACTION_PER_CARD = 1.5;
export const TC_REACTION_MAX = 30;
export const TC_STREAK_MAX = 20;
/** A perfect round's multiplier sum: 1 + 1 + 2 + 2 + 2 + 3 × 15. */
export const TC_STREAK_PERFECT = 53;
export const TC_UNFINISHED_PER_RIGHT = 5;
/** trueColoursRev 2's trial values: the right grabs a finish needs, and what each lost card takes off the accuracy bonus. */
export const TC_AGREED_GOAL = 18;
export const TC_AGREED_ACCURACY_MAX = 20;
export const TC_AGREED_MISS_COST = 4;
/** After a lost card its right object stays marked this long before the next face lands (a wrong grab's lock is as long). */
export const TC_AGREED_MISS_MS = TC_LOCK_MS;
export const TC_LOG_PREFIX = "tc1:";
export const TC_EVENT_MAX = 200;
export const TC_TOLERANCE_MS = 1_500;
export const TC_INTRO_SEED = 20261219;

/** An item on a card: `o` the object's shape, `c` the colour (an object's index), upside down, or written as a word. */
export interface TrueColoursItem {
  o: number;
  c: number;
  flip?: true;
  word?: true;
}
export interface TrueColoursCard {
  items: TrueColoursItem[];
}
export interface TrueColoursPuzzleData {
  type: "truecolours";
  trueColoursRev: number;
  level?: TrueColoursLevel;
  timeLimitMs: number;
  cards: TrueColoursCard[];
  /** Server-only until the reveal: each card's one right grab. */
  answers?: number[];
}

export function trueColoursLevelOf(p: Pick<TrueColoursPuzzleData, "level">): TrueColoursLevel {
  return p.level ?? "normal";
}
export function trueColoursRule(p: Pick<TrueColoursPuzzleData, "level">): TrueColoursLevelRule {
  return TRUE_COLOURS_LEVEL_RULES[trueColoursLevelOf(p)];
}

/** Does this round use the agreed rules of 22 Dec 2026 (rev 2 onwards)? */
export function tcAgreed(p: { trueColoursRev?: number }): boolean {
  return (p.trueColoursRev ?? TRUE_COLOURS_REV) >= TRUE_COLOURS_REV_AGREED;
}

/** The streak's multiplier: ×1 for the first two right in a row, ×2 from the third, ×3 from the sixth. */
export function tcMultiplier(streak: number): number {
  return streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
}

/** The card's right grabs by the rule (the deal keeps only cards with exactly one). */
export function tcAnswers(items: readonly TrueColoursItem[], n: number): { kind: "true" | "none"; set: number[] } {
  const eff = items.filter((it) => !it.flip);
  const hit = eff.filter((it) => it.o === it.c).map((it) => it.o);
  if (hit.length) return { kind: "true", set: [...new Set(hit)] };
  const set: number[] = [];
  for (let j = 0; j < n; j++) if (!eff.some((it) => it.o === j || it.c === j)) set.push(j);
  return { kind: "none", set };
}

/** The first flip begins on Go. A player can answer as soon as the card lands.
 * The old first deadline and quick time stay put, giving a newcomer time to look round. */
export function tcFirstFace(p: { trueColoursRev?: number }): number {
  return (p.trueColoursRev ?? 1) >= TRUE_COLOURS_REV_MIX ? TC_FLIP_MS : TC_FIRST_MS;
}

/** Exhaustive tail for the at most six unused shapes. Even if every shuffle
 * repeats, the deal cannot be stranded by a run of unlucky draws. */
function* arrangements(pool: number[]): Generator<number[]> {
  if (pool.length < 2) yield pool;
  else for (const x of pool) {
    for (const tail of arrangements(pool.filter((o) => o !== x))) yield [x, ...tail];
  }
}

/** Plan the decisions before drawing the pictures. A flipped item must be on
 * a match card: two live clues cannot exclude five or six other objects. */
function mixedDeck(seed: number, level: TrueColoursLevel): TrueColoursPuzzleData {
  const { n, k, flip, word } = TRUE_COLOURS_LEVEL_RULES[level];
  const rng = seededRng(saltSeed(seed, `truecolours:mix:${level}`));
  const all = Array.from({ length: n }, (_, i) => i);
  const alternating = Array.from({ length: TC_CARDS }, (_, i) => i % 2 === 0);
  let plan = alternating;
  for (let attempt = 0; attempt < 64; attempt++) {
    const trial = rng.shuffle(alternating);
    if (level === "easy" && !trial[0]) continue;
    if (trial[0] === trial[1] && trial[1] === trial[2]) continue;
    if (trial.some((x, i) => x === trial[i - 1] && x === trial[i - 2] && x === trial[i - 3])) continue;
    plan = trial;
    break;
  }
  const slots = (match: boolean) => rng.shuffle(plan.flatMap((x, i) => x === match && i > 0 ? [i] : []));
  const matches = slots(true);
  const inverted = new Set(flip ? matches.slice(0, 3) : []);
  // Expert includes a word with an inverted decoy. Words teach both rules.
  const written = new Set(word ? [matches[0]!, matches[3]!, ...slots(false).slice(0, 3)] : []);
  const used = new Set<string>();
  const counts = all.map(() => 0);
  const answers: number[] = [];
  const cards = plan.map((match, i): TrueColoursCard => {
    // At most two grabs separate the busiest and quietest disc. No adjacent repeat.
    const min = Math.min(...counts);
    const answer = rng.pick(all.filter(o => o !== answers.at(-1) && counts[o]! < min + 2));
    const rest = all.filter(o => o !== answer);
    answers.push(answer);
    counts[answer]!++;
    // A given disc appears at most five times. Even the smallest pool has
    // twelve distinct cards per decision. In the exhaustive tail, rotate
    // colours by one place so no other live picture can match.
    const fallback = arrangements(rest);
    for (let attempt = 0; ; attempt++) {
      const random = attempt < 128;
      const bag: number[] | undefined = random ? rng.shuffle(rest) : fallback.next().value;
      if (!bag) throw new Error(`truecolours: no distinct ${level} card ${i} for ${seed}`);
      let items: TrueColoursItem[];
      if (match) {
        const colours = random ? rng.shuffle(rest) : [...bag.slice(1), bag[0]!];
        items = [{ o: answer, c: answer }, ...bag.slice(0, k - 1).map((o, j) => ({ o, c: colours[j]! }))];
        if (inverted.has(i)) {
          // A boot, lamp, mug or flask has an unambiguous up direction.
          if (![1, 3, 5, 6].includes(items[1]!.o)) continue;
          items[1]!.flip = true;
        }
        if (items.some((x, j) => j && !x.flip && x.o === x.c)) continue;
      } else {
        // Partition the other objects between shapes and inks. With six objects
        // the middle one is both a shape and a different object's ink.
        items = bag.slice(0, k).map((o, j) => ({ o, c: bag[bag.length - k + j]! }));
      }
      if (written.has(i)) rng.pick(items.filter(x => !x.flip)).word = true;
      const key = items.map(x => JSON.stringify(x)).sort().join("|");
      if (used.has(key)) continue;
      used.add(key);
      const rule = tcAnswers(items, n);
      if (rule.set.length !== 1 || rule.set[0] !== answer) throw new Error("Ambiguous True Colours card");
      return { items: rng.shuffle(items) };
    }
  });
  return { type: "truecolours", trueColoursRev: TRUE_COLOURS_REV_MIX, ...(level === "normal" ? {} : { level }), timeLimitMs: TC_TIME_MS, cards, answers };
}

/** The original deal on the room's seeded rng. Exactly one answer a card, asserted. */
export function dealTrueColours(seed: number, level: TrueColoursLevel = "normal", rev: number = TRUE_COLOURS_REV): TrueColoursPuzzleData {
  if (rev === TRUE_COLOURS_REV_MIX) return mixedDeck(seed, level);
  const L = TRUE_COLOURS_LEVEL_RULES[level];
  const rng = seededRng(saltSeed(seed, `truecolours:${level}`));
  const r = rng.next;
  const pickK = (n: number, k: number) => {
    const a: number[] = [];
    while (a.length < k) {
      const v = Math.floor(r() * n);
      if (!a.includes(v)) a.push(v);
    }
    return a;
  };
  const cards: TrueColoursCard[] = [];
  const answers: number[] = [];
  let prev = -1;
  // The kinds first: exactly half the cards have an object in its true colour, half are odd-one-out cards.
  const plan = Array.from({ length: TC_CARDS }, (_, i) => i % 2 === 0);
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [plan[i], plan[j]] = [plan[j]!, plan[i]!];
  }
  let tries = 0;
  while (cards.length < TC_CARDS) {
    if (++tries > 20_000) throw new Error(`truecolours: no ${level} deal for seed ${seed}`);
    const wantTrue = plan[cards.length]!;
    const shapes = pickK(L.n, L.k);
    const cols = pickK(L.n, L.k);
    const card: { o: number; c: number; flip: boolean; word: boolean }[] = shapes.map((o, i) => ({ o, c: cols[i]!, flip: false, word: false }));
    if (wantTrue) {
      const i = Math.floor(r() * L.k);
      const j = cols.indexOf(card[i]!.o);
      if (j >= 0) card[j]!.c = card[i]!.c;
      card[i]!.c = card[i]!.o;
    }
    if (L.flip && r() < L.flip) {
      const i = Math.floor(r() * L.k);
      card[i]!.flip = true;
      if (r() < 0.7) {
        const j = card.findIndex((x, q) => q !== i && x.c === card[i]!.o);
        if (j >= 0) card[j]!.c = card[i]!.c;
        card[i]!.c = card[i]!.o;
      }
    } else if (L.word && r() < L.word) card[Math.floor(r() * L.k)]!.word = true;
    const items: TrueColoursItem[] = card.map((x) => ({ o: x.o, c: x.c, ...(x.flip ? { flip: true as const } : {}), ...(x.word ? { word: true as const } : {}) }));
    const okDistinct = new Set(items.map((x) => x.c)).size === L.k;
    const a = tcAnswers(items, L.n);
    if (!okDistinct || a.set.length !== 1 || a.kind !== (wantTrue ? "true" : "none") || a.set[0] === prev) continue;
    prev = a.set[0]!;
    cards.push({ items });
    answers.push(a.set[0]!);
  }
  // The one-answer check: every card dealt has exactly one right grab, or the deal throws.
  cards.forEach((c, i) => {
    const a = tcAnswers(c.items, L.n);
    if (a.set.length !== 1 || a.set[0] !== answers[i]) throw new Error(`truecolours: card ${i} has ${a.set.length} answers`);
  });
  return {
    type: "truecolours",
    trueColoursRev: rev,
    ...(level === "normal" ? {} : { level }),
    timeLimitMs: TC_TIME_MS,
    cards,
    answers,
  };
}

/* -------------------------------------------------------------------------- */
/*  The tap log                                                               */
/* -------------------------------------------------------------------------- */

export interface TrueColoursTap {
  /** The object tapped (its index on the table). */
  o: number;
  /** Round-clock ms. */
  t: number;
}

export function encodeTrueColours(taps: readonly TrueColoursTap[]): string {
  return TC_LOG_PREFIX + taps.map((e) => `${Math.trunc(e.o)}@${Math.max(0, Math.round(e.t))}`).join(",");
}

export interface TrueColoursDiag {
  received: number;
  dropped: number;
  clamped: number;
}
const INT = /^\d+$/;
/** Reads a log as the tap logs do: unreadable, late or over-cap taps dropped, out-of-order ones moved up. */
export function decodeTrueColours(answer: string, latestMs = Infinity): { taps: TrueColoursTap[]; diag: TrueColoursDiag } {
  const diag: TrueColoursDiag = { received: 0, dropped: 0, clamped: 0 };
  const raw = typeof answer === "string" ? answer : "";
  if (!raw.startsWith(TC_LOG_PREFIX)) {
    if (raw.length) diag.received = diag.dropped = 1;
    return { taps: [], diag };
  }
  const body = raw.slice(TC_LOG_PREFIX.length);
  const items = body.length ? body.split(",") : [];
  diag.received = items.length;
  const taps: TrueColoursTap[] = [];
  let previous = 0;
  items.forEach((item, index) => {
    const at = item.indexOf("@");
    const head = at < 0 ? "" : item.slice(0, at);
    const tail = at < 0 ? "" : item.slice(at + 1);
    if (index >= TC_EVENT_MAX || !INT.test(head) || !INT.test(tail)) {
      diag.dropped++;
      return;
    }
    let t = Number(tail);
    if (t > latestMs) {
      diag.dropped++;
      return;
    }
    if (t < previous) {
      t = previous;
      diag.clamped++;
    }
    previous = t;
    taps.push({ o: Number(head), t });
  });
  return { taps, diag };
}

/* -------------------------------------------------------------------------- */
/*  The replay                                                                */
/* -------------------------------------------------------------------------- */

export type TrueColoursOutcome = "ok" | "slip" | "bad" | "timeout";
export interface TrueColoursCardResult {
  /** Start of the timed window. Since rev 3 the first face is already playable during orientation. */
  start: number;
  /** The right grab's ms and reaction, or null (timed out, or the round ended first). */
  at: number | null;
  reaction: number | null;
  /** Wrong objects tapped on this card, in order. */
  wrong: number[];
  timedOut: boolean;
  /** The multiplier this card's right grab earned (0 when not grabbed). */
  mult: number;
}
export interface TrueColoursReplay {
  cards: TrueColoursCardResult[];
  /** The card up now (TC_CARDS when all are done). */
  current: number;
  right: number;
  strikes: number;
  /** All twenty grabbed right with fewer than three strikes (trueColoursRev 2: all twenty dealt with, 18 or more right). */
  finished: boolean;
  /** Ended by the third strike. */
  out: boolean;
  /** The round is over on the board: every card dealt with (right or lost), or the third strike. */
  done: boolean;
  /** When the round ended on the board (the last grab or the third strike), or null. */
  endedAt: number | null;
  streak: number;
  bestStreak: number;
  multSum: number;
  /** Taps that did nothing (before a face landed, in the lock, too fast, after the end). */
  ignored: number;
  tooFast: number;
  /** The lock's end (for the phone's dim), the last wrong object and its time. */
  lockUntil: number;
  /** The last wrong grab and the multiplier it broke (1 when no ×2 or ×3 was lost). */
  lastWrong: { o: number; t: number; card: number; lost: number } | null;
  /** The last card that ran out, and when. */
  lastTimeout: { card: number; t: number } | null;
  lastRight: { o: number; t: number; reaction: number; mult: number } | null;
}

/**
 * Replays the round from the taps up to round-clock `nowMs` (timeouts included): the same walk on the phone (its
 * clock) and the server (the round's end).
 */
export function replayTrueColours(p: Pick<TrueColoursPuzzleData, "cards" | "level" | "answers"> & { trueColoursRev?: number }, taps: readonly TrueColoursTap[], nowMs: number, answersOf?: readonly number[]): TrueColoursReplay {
  const L = trueColoursRule(p);
  // trueColoursRev 2: strikes are counted but never end the round, and a wrong grab loses the card.
  const agreed = tcAgreed(p);
  const maxStrikes = agreed ? Infinity : TC_STRIKES;
  const answers = answersOf ?? p.answers ?? p.cards.map((c) => tcAnswers(c.items, L.n).set[0] ?? -1);
  const cards: TrueColoursCardResult[] = [];
  let cur = 0;
  let start = TC_FIRST_MS;
  let strikes = 0;
  let streak = 0;
  let bestStreak = 0;
  let multSum = 0;
  let right = 0;
  let ignored = 0;
  let tooFast = 0;
  let lockUntil = 0;
  let endedAt: number | null = null;
  let lastWrong: TrueColoursReplay["lastWrong"] = null;
  let lastTimeout: TrueColoursReplay["lastTimeout"] = null;
  let lastRight: TrueColoursReplay["lastRight"] = null;
  const card = () => (cards[cur] ??= { start, at: null, reaction: null, wrong: [], timedOut: false, mult: 0 });
  const over = () => cur >= TC_CARDS || strikes >= maxStrikes;
  /** Times out every card whose window ends at or before `t`. */
  const advanceTo = (t: number) => {
    while (!over() && t >= start + L.windowMs) {
      const c = card();
      c.timedOut = true;
      strikes++;
      streak = 0;
      const end = start + L.windowMs;
      lastTimeout = { card: cur, t: end };
      if (strikes >= maxStrikes) {
        endedAt = end;
        break;
      }
      cur++;
      start = end + (agreed ? TC_AGREED_MISS_MS : TC_FLIP_MS);
      if (cur < TC_CARDS) card();
      else endedAt = end;
    }
  };
  if (p.cards.length) card();
  for (const tap of taps) {
    if (tap.t > nowMs) break;
    advanceTo(tap.t);
    if (over()) {
      ignored++;
      continue;
    }
    const c = card();
    const face = cur === 0 ? tcFirstFace(p) : start;
    if (tap.t < face || tap.t < lockUntil || !Number.isInteger(tap.o) || tap.o < 0 || tap.o >= L.n) {
      ignored++;
      continue;
    }
    if (tap.t - face < TC_MIN_REACTION_MS) {
      ignored++;
      tooFast++;
      continue;
    }
    if (tap.o === answers[cur]) {
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      const m = agreed ? 1 : tcMultiplier(streak);
      multSum += m;
      right++;
      c.at = tap.t;
      c.reaction = tap.t - face;
      c.mult = m;
      lastRight = { o: tap.o, t: tap.t, reaction: c.reaction, mult: m };
      cur++;
      start = tap.t + TC_FLIP_MS;
      if (cur >= TC_CARDS) endedAt = tap.t;
      else card();
    } else {
      c.wrong.push(tap.o);
      strikes++;
      lastWrong = { o: tap.o, t: tap.t, card: cur, lost: agreed ? 1 : tcMultiplier(streak) };
      streak = 0;
      lockUntil = tap.t + TC_LOCK_MS;
      if (agreed) {
        cur++;
        start = tap.t + TC_AGREED_MISS_MS;
        if (cur >= TC_CARDS) endedAt = tap.t;
        else card();
      } else if (strikes >= maxStrikes) endedAt = tap.t;
    }
  }
  advanceTo(nowMs);
  return {
    cards,
    current: Math.min(cur, TC_CARDS),
    right,
    strikes,
    finished: agreed ? cur >= TC_CARDS && right >= TC_AGREED_GOAL : right === TC_CARDS && strikes < TC_STRIKES,
    out: strikes >= maxStrikes,
    done: cur >= TC_CARDS || strikes >= maxStrikes,
    endedAt,
    streak,
    bestStreak,
    multSum,
    ignored,
    tooFast,
    lockUntil,
    lastWrong,
    lastTimeout,
    lastRight,
  };
}

/** A card's reaction points: 1.5 at or under the level's full-by time, falling to 0 at the end of its window. */
export function tcReactionPoints(reactionMs: number, rule: TrueColoursLevelRule): number {
  if (reactionMs <= rule.fullByMs) return TC_REACTION_PER_CARD;
  return TC_REACTION_PER_CARD * Math.max(0, Math.min(1, (rule.windowMs - reactionMs) / (rule.windowMs - rule.fullByMs)));
}

export interface TrueColoursScore extends StandardScore {
  finished: boolean;
  reaction: number;
  streakPoints: number;
  wrongCost: number;
}

/**
 * The score (puzzle standard shape): a finish is 150 + reaction (up to 30) + streak (the multiplier sum scaled from 53
 * to 20) − 5 a strike, never below 150; unfinished, 5 a right card + half the streak points (the multiplier sum, so
 * 14 points of streak add 7) − 5 a strike, at most 130.
 * The multiplier multiplies accuracy points only: reaction points are never multiplied.
 */
export function scoreTrueColours(p: Pick<TrueColoursPuzzleData, "level"> & { trueColoursRev?: number }, r: TrueColoursReplay): TrueColoursScore {
  const rule = trueColoursRule(p);
  // Keep actual face-to-grab times for the reveal and stats. Only the first
  // speed bonus allows for orientation, until the first timed window starts.
  const grace = TC_FIRST_MS - tcFirstFace(p);
  const reactionRaw = r.cards.reduce((a, c, i) => a + (c.reaction !== null ? tcReactionPoints(c.reaction - (i === 0 ? grace : 0), rule) : 0), 0);
  if (tcAgreed(p)) return scoreAgreed(r, reactionRaw);
  const reaction = Math.round(Math.min(TC_REACTION_MAX, reactionRaw));
  const streakPoints = Math.round(Math.min(TC_STREAK_MAX, (r.multSum * TC_STREAK_MAX) / TC_STREAK_PERFECT));
  const wrongCost = TC_WRONG_COST * r.strikes;
  if (r.finished) {
    // The cost comes off the streak first, then reaction; the finish never drops below 150.
    const bonus = streakPoints - wrongCost;
    const speed = bonus < 0 ? Math.max(0, reaction + bonus) : reaction;
    const s = standardFinish({ speed, bonus: Math.max(0, bonus), measure: "streak" });
    return { ...s, finished: true, reaction, streakPoints, wrongCost };
  }
  const s = standardUnfinished(TC_UNFINISHED_PER_RIGHT * r.right + r.multSum / 2 - wrongCost);
  return { ...s, finished: false, reaction, streakPoints, wrongCost };
}

/**
 * trueColoursRev 2: 18 right of the twenty dealt with is 150, plus up to 1.5 a right grab for speed and 20 less 4 a lost
 * card (a wrong grab or a card that ran out, never both). Unfinished: right grabs less wrong grabs against the 18.
 */
function scoreAgreed(r: TrueColoursReplay, reactionRaw: number): TrueColoursScore {
  const wrong = r.cards.reduce((a, c) => a + c.wrong.length, 0);
  const reaction = fullOnlyWhenEarned(reactionRaw, TC_REACTION_MAX);
  const wrongCost = TC_AGREED_ACCURACY_MAX - cleanPoints(TC_AGREED_ACCURACY_MAX, TC_AGREED_MISS_COST, r.strikes);
  if (r.finished) {
    const s = standardFinish({ speed: reaction, bonus: TC_AGREED_ACCURACY_MAX - wrongCost, measure: "clean" });
    return { ...s, finished: true, reaction, streakPoints: 0, wrongCost };
  }
  const s = standardUnfinished((STANDARD_UNFINISHED_CAP * Math.max(0, r.right - wrong)) / TC_AGREED_GOAL);
  return { ...s, finished: false, reaction, streakPoints: 0, wrongCost };
}

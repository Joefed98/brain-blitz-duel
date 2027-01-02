/** Word Thief for two on one table (docs/live/versus/thief.md). Whole numbers only, and nothing here knows one seat from the other. */
import { inputRange, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { LEVELS } from "@/lib/levels/levels";
import { fieldChecksum, type FieldGame, type FieldSetup } from "../../field/game";
import { THIEF_LIVE_TUNING, THIEF_LONGEST, THIEF_WORTH, type ThiefLiveTuning } from "./tuning";
import { thiefKnows } from "./words";

export const THIEF_LIVE_REV = 1;
/** A word: its first four letters, its last three, and the word it is made of (0: none). */
export const THIEF_LIVE_WORD = 1;
const SEED_MASK = 0x3fffffff;
const [HEAD, TAIL] = [27 ** 4, 27 ** 3];

const code = (word: string, from: number, to: number): number => {
  let n = 0;
  for (let i = from; i < to; i++) n = n * 27 + (i < word.length ? word.charCodeAt(i) - 64 : 0);
  return n;
};
export const thiefInput = (word: string, of: number): readonly number[] => [code(word, 0, 4), code(word, 4, THIEF_LONGEST), of];
/** The word an input spells, or "" for none. */
export function thiefSpelt(a: number, b: number): string {
  let out = "";
  let ended = false;
  for (const [n, size] of [[a, HEAD], [b, TAIL]] as const)
    for (let place = size / 27; place >= 1; place /= 27) {
      const c = Math.floor(n / place) % 27;
      if (c && ended) return "";
      if (c) out += String.fromCharCode(64 + c);
      else ended = true;
    }
  return out;
}

export interface ThiefLetter {
  id: number;
  c: string;
  t: number;
}
export interface ThiefWordOn {
  id: number;
  w: string;
  by: 1 | 2;
  t: number;
}
export type ThiefNo = "word" | "letters" | "end" | "again" | "short";
export interface ThiefNews {
  /** A word made; `of`: what it was, and whose. */
  made: { t: number; id: number; w: string; of: ThiefWordOn | null; points: number; letters: readonly number[] } | null;
  bad: { t: number; w: string; why: ThiefNo } | null;
  late: { t: number; w: string } | null;
}
export interface ThiefLiveState {
  tick: number;
  seed: number;
  decider: number;
  level: number;
  rng: number;
  /** Letters in the middle, the oldest first, and how many there have been. */
  pool: readonly ThiefLetter[];
  letters: number;
  vowels: number;
  words: readonly ThiefWordOn[];
  /** Every word made, in order. */
  made: readonly string[];
  /** What went lately: letters, and words by their number. */
  spent: readonly (readonly [c: string, tick: number])[];
  gone: readonly (readonly [id: number, w: string, tick: number])[];
  locked: readonly [number, number];
  points: readonly [number, number];
  news: readonly [ThiefNews, ThiefNews];
}

const WEIGHTS: readonly (readonly [string, number])[] = [["A", 9], ["E", 12], ["I", 9], ["O", 8], ["U", 4], ["B", 2], ["C", 3], ["D", 4], ["F", 2], ["G", 3], ["H", 3], ["J", 1], ["K", 1], ["L", 5], ["M", 3], ["N", 6], ["P", 3], ["Q", 1], ["R", 6], ["S", 4], ["T", 6], ["V", 1], ["W", 2], ["X", 1], ["Y", 2], ["Z", 1]];
const isVowel = (c: string): boolean => "AEIOU".includes(c);

/** The letters `word` needs from the middle beyond those of `old`, or null when it doesn't use all of old. */
export function thiefNeeds(word: string, old: string): string | null {
  let left = word;
  for (const c of old) {
    const i = left.indexOf(c);
    if (i < 0) return null;
    left = left.slice(0, i) + left.slice(i + 1);
  }
  return left;
}
/** Which of the middle's letters those are, the oldest first; null when they aren't there. */
function takeFrom(pool: readonly ThiefLetter[], need: string): number[] | null {
  const out: number[] = [];
  for (const c of need) {
    const l = pool.find((x) => x.c === c && !out.includes(x.id));
    if (!l) return null;
    out.push(l.id);
  }
  return out;
}

export function thiefLiveWith(T: ThiefLiveTuning): FieldGame<ThiefLiveState> {
  const endTick = T.seconds * TICKS_PER_SECOND;
  const runTicks = endTick + T.extraSeconds * TICKS_PER_SECOND;

  /** One more letter in the middle: two in five are vowels, and it never has more than three alike. */
  const arrive = (s: ThiefLiveState, tick: number): ThiefLiveState => {
    const without = T.without[LEVELS[s.level]!];
    const old = s.pool.filter((l) => isVowel(l.c)).length;
    const few = old * 3 < s.pool.length;
    const many = old * 2 > s.pool.length;
    let r = rngBelow(s.rng, 100);
    const vowel = few ? true : many ? false : r.value < 40;
    const open = WEIGHTS.filter(([c]) => isVowel(c) === vowel && !without.includes(c) && s.pool.filter((l) => l.c === c).length < (c === "E" ? 3 : 2));
    r = rngBelow(r.state, open.reduce((n, [, w]) => n + w, 0));
    let at = r.value;
    const [c] = open.find(([, w]) => (at -= w) < 0)!;
    const pool = [...s.pool, { id: s.letters + 1, c, t: tick }];
    return { ...s, rng: r.state, pool: pool.length > T.most ? pool.slice(1) : pool, letters: s.letters + 1, vowels: s.vowels + (vowel ? 1 : 0) };
  };
  const init = (rawSeed: number, { level, decider }: FieldSetup): ThiefLiveState => {
    const seed = rawSeed & SEED_MASK;
    const none: ThiefNews = { made: null, bad: null, late: null };
    let s: ThiefLiveState = { tick: 0, seed, decider: decider ? 1 : 0, level: LEVELS.indexOf(level), rng: seed ^ 0x2f6e2b1, pool: [], letters: 0, vowels: 0, words: [], made: [], spent: [], gone: [], locked: [0, 0], points: [0, 0], news: [none, none] };
    for (let i = 0; i < T.start; i++) s = arrive(s, 0);
    return s;
  };
  const isOver = ({ tick, points: [a, b], decider }: ThiefLiveState): boolean => (a !== b && Math.max(a, b) >= T.target) || (tick >= endTick && (a !== b || !decider)) || tick >= runTicks;

  /** What an input comes to on the table as it is: a word and its letters, a reason against it, or too late. */
  const judge = (s: ThiefLiveState, e: ArcadeInputEvent): { w: string; old: ThiefWordOn | null; letters: number[] } | { w: string; no: ThiefNo } | { w: string; late: true } | null => {
    const w = thiefSpelt(e.a, e.b);
    if (!w) return null;
    const least = T.least[LEVELS[s.level]!];
    const went = s.gone.find(([id]) => id === e.c);
    const old = e.c ? (s.words.find((x) => x.id === e.c) ?? null) : null;
    if (e.c && !old && !went) return null;
    const from = old?.w ?? went?.[1] ?? "";
    if (w.length < least) return { w, no: "short" };
    const need = thiefNeeds(w, from);
    if (need === null || (from && !need)) return { w, no: "letters" };
    const here = takeFrom(s.pool, need);
    if (!here) {
      // With what went a moment ago it would have been there.
      const lately: ThiefLetter[] = [...s.pool, ...s.spent.map(([c], i) => ({ id: -1 - i, c, t: 0 }))];
      return takeFrom(lately, need) ? { w, late: true } : { w, no: "letters" };
    }
    if (from && w.startsWith(from)) return { w, no: "end" };
    if (!thiefKnows(w)) return { w, no: "word" };
    if (went && !old) return { w, late: true };
    if (s.made.includes(w)) return s.words.some((x) => x.w === w && s.tick - x.t <= T.late) ? { w, late: true } : { w, no: "again" };
    return { w, old, letters: here };
  };

  const step = (was: ThiefLiveState, inputs: readonly (ArcadeInputEvent | null)[]): ThiefLiveState => {
    const tick = was.tick + 1;
    let s: ThiefLiveState = { ...was, tick };
    if (tick > T.first && (tick - T.first) % T.every === 0) s = arrive(s, tick);
    if (tick < T.first || (!inputs[0] && !inputs[1])) return s;
    const locked: [number, number] = [...s.locked];
    const news: [ThiefNews, ThiefNews] = [...s.news];
    let ready: { seat: 0 | 1; w: string; old: ThiefWordOn | null; letters: number[] }[] = [];
    for (const seat of [0, 1] as const) {
      const e = inputs[seat];
      if (!e || e.k !== THIEF_LIVE_WORD || tick <= locked[seat]) continue;
      const j = judge(s, e);
      if (!j) continue;
      if ("no" in j) {
        locked[seat] = tick + T.lock;
        news[seat] = { ...news[seat], bad: { t: tick, w: j.w, why: j.no } };
      } else if ("late" in j) news[seat] = { ...news[seat], late: { t: tick, w: j.w } };
      else ready.push({ seat, ...j });
    }
    if (ready.length === 2) {
      const [a, b] = ready as [(typeof ready)[0], (typeof ready)[0]];
      const wanted = [...thiefNeeds(a.w, a.old?.w ?? "")!, ...thiefNeeds(b.w, b.old?.w ?? "")!].join("");
      if (a.w === b.w || (a.old && a.old === b.old) || !takeFrom(s.pool, wanted)) {
        // Not enough for both: the longer word, then whoever is behind, then neither.
        const ahead = a.w.length - b.w.length || s.points[1] - s.points[0];
        for (const [x, lost] of [[a, ahead <= 0], [b, ahead >= 0]] as const) if (lost) news[x.seat] = { ...news[x.seat], late: { t: tick, w: x.w } };
        ready = ahead > 0 ? [a] : ahead < 0 ? [b] : [];
      }
    }
    for (const { seat, w, old } of ready) {
      const letters = takeFrom(s.pool, thiefNeeds(w, old?.w ?? "")!)!;
      const id = s.made.length + 1;
      const word: ThiefWordOn = { id, w, by: (seat + 1) as 1 | 2, t: tick };
      const spent = [...s.spent.filter(([, t]) => tick - t <= T.late), ...s.pool.filter((l) => letters.includes(l.id)).map((l) => [l.c, tick] as const)];
      // A word of your own grows where it lies; any other goes to the end.
      const grown = old?.by === word.by;
      const words = grown ? s.words.map((x) => (x.id === old.id ? word : x)) : [...s.words.filter((x) => x.id !== old?.id), word];
      const points = [0, 1].map((k) => words.reduce((n, x) => n + (x.by === k + 1 ? THIEF_WORTH[x.w.length]! : 0), 0)) as [number, number];
      news[seat] = { ...news[seat], made: { t: tick, id, w, of: old, points: THIEF_WORTH[w.length]! - (grown ? THIEF_WORTH[old.w.length]! : 0), letters } };
      s = { ...s, pool: s.pool.filter((l) => !letters.includes(l.id)), words, made: [...s.made, w], spent, gone: old ? [...s.gone.filter(([, , t]) => tick - t <= T.late), [old.id, old.w, tick] as const] : s.gone, points };
    }
    return { ...s, locked, news };
  };

  return {
    id: "thieflive", rev: THIEF_LIVE_REV, seats: 2, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 200,
    inputRanges: [inputRange(THIEF_LIVE_WORD, [0, HEAD - 1], [0, TAIL - 1], [0, 400])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    score: (result, seat) => Math.trunc((200 * Math.min(T.target, result.points[seat]!)) / T.target),
    sums: (s) => [s.tick, s.decider, s.seed, s.rng, ...s.points, ...s.locked, fieldChecksum(s.pool.flatMap((l) => [l.id, l.c.charCodeAt(0)])), fieldChecksum(s.words.flatMap((w) => [w.id, w.by, ...thiefInput(w.w, 0)])), s.made.length, s.letters, s.spent.length, s.gone.length],
  };
}
export const thiefLiveGame = thiefLiveWith(THIEF_LIVE_TUNING);

/** The same match from the other seat: only whose is whose changes. */
export function thiefLiveTurn(s: ThiefLiveState): ThiefLiveState {
  const turned = (w: ThiefWordOn): ThiefWordOn => ({ ...w, by: (3 - w.by) as 1 | 2 });
  const news = (n: ThiefNews): ThiefNews => (n.made?.of ? { ...n, made: { ...n.made, of: turned(n.made.of) } } : n);
  return { ...s, words: s.words.map(turned), locked: [s.locked[1], s.locked[0]], points: [s.points[1], s.points[0]], news: [news(s.news[1]), news(s.news[0])] };
}

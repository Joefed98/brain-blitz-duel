/**
 * Tempo beatRev 16 (22 Dec 2026; docs/gameplay/games/beat.md, docs/arcade-standard/beat.md "beatRev 16"): two original
 * tracks in place of the seeded beat, each with one chart a level (beatSongs.data.ts), and five choices of branch.
 *
 *  - The song: 75 seconds in six sections (intro, verse, build-up, chorus, instrumental, finale). The seed only names the
 *    track, so everyone on a track and level plays the same notes at the same ticks.
 *  - A choice in every section after the intro: for one bar nothing falls, blue is Standard on the left lanes and gold is
 *    Advanced on the right ones, and the first tap on a side takes it. The branch starts a bar later and both last the
 *    same bars. Nobody choosing plays Standard with one missed note.
 *  - Scoring: the shared bars pay up to 150 and each branch up to 6 (Standard) or 10 (Advanced), by the notes' timing
 *    (Perfect 100, Good 75, OK 25, a miss 0 per cent). Everything stays exact and is rounded down once.
 *  - Fever starts itself on a good run and pays nothing. No golden notes, streak points, Overcharge or lives.
 *
 * Judging is Tempo's own (`beatStep`): the same whole-tick windows, holds, swipes and double taps.
 */
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import {
  BEAT_INPUT_RELEASE,
  BEAT_INPUT_SWIPE,
  BEAT_INPUT_TAP,
  BEAT_JUDGE_GOOD,
  BEAT_JUDGE_MISS,
  BEAT_JUDGE_NONE,
  BEAT_JUDGE_PENDING,
  BEAT_JUDGE_PERFECT,
  BEAT_REV,
  BEAT_TALL_H,
  beatGame,
  beatStep,
  type BeatChart,
  type BeatState,
} from "./beat";
import { BEAT_SONGS_DATA } from "./beatSongs.data";
import { BEAT_CHARTS_17 } from "./beatSongs17.data";
import { SONG_ADVANCED, SONG_CARDS_BEFORE, SONG_CHOICE_MISS, SONG_FEVER, SONG_LEAD, SONG_LEVELS, SONG_SHARED, SONG_STANDARD, SONG_WORTH, SONG17_LEVELS, SONG17_WORTH, songTrackIndex } from "./beatSongTuning";
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { bandCurve, bandInit, bandStep, type BandParts } from "./scoreBands";
import type { Level } from "@/lib/levels/levels";

export const BEAT_REV_SONG = 16;
/** 2 Jan 2027, the difficulty pass: the same tracks and choices on charts that open plainer and end busier, and tighter timing. */
export const BEAT_REV_BUILD = 17;
/** The stamp rooms deal, and whether a stamp plays the song (16 on). */
export const BEAT_REV_DEALT = BEAT_REV_BUILD;
export const beatSongRev = (rev: number | null | undefined): rev is number => rev === BEAT_REV_SONG || rev === BEAT_REV_BUILD;
/** A stamp's windows and lanes at each level, and what each timing is worth. */
export const songLevelsOf = (rev: number) => (rev === BEAT_REV_BUILD ? SONG17_LEVELS : SONG_LEVELS);
export const songWorthOf = (rev: number): { perfect: number; good: number; ok: number; miss: number } => (rev === BEAT_REV_BUILD ? SONG17_WORTH : SONG_WORTH);
export const SONG_RUN_TICKS = 4500;

export const BEAT_SONG_STD: StdSpec = {
  field: "beatRev",
  rev: BEAT_REV_SONG,
  parts: [
    { key: "core", label: "Shared notes", max: SONG_SHARED, how: "every note outside the choices scores by its timing (Perfect all of it, Good three quarters, OK a quarter, a miss nothing), every one Perfect for all of it" },
    { key: "choices", label: "Choices", max: 5 * SONG_ADVANCED, how: `five choices, each up to ${SONG_STANDARD} on Standard (blue) or ${SONG_ADVANCED} on Advanced (gold), by the timing of its notes` },
  ],
};

export const BEAT_BUILD_STD: StdSpec = {
  ...BEAT_SONG_STD,
  rev: BEAT_REV_BUILD,
  parts: [
    { key: "core", label: "Shared notes", max: SONG_SHARED, how: "every note outside the choices scores by its timing (Perfect all of it, Good half, OK a tenth, a miss nothing), every one Perfect for all of it" },
    BEAT_SONG_STD.parts[1]!,
  ],
};

/** The shared notes' straight line (per mille of them, 0 to 150). */
export const BEAT_V16_BAND_CURVE = bandCurve([0, 1000], [0, SONG_SHARED]);

/* ------------------------------------------------------------------ the tracks */

export { songRotation, songTrackIndex } from "./beatSongTuning";

export type SongLevelName = keyof typeof SONG_LEVELS;
/** A choice: 0 not made yet, 1 Standard, 2 Advanced, 3 let go by (Standard, with a miss). */
export const SONG_OPEN = 0;
export const SONG_BLUE = 1;
export const SONG_GOLD = 2;
export const SONG_LET_GO = 3;

export interface SongFork {
  section: string;
  /** The choice takes a tap from `open` to `close`; the branch's bars run from `from` to `to` (ticks). */
  open: number;
  close: number;
  from: number;
  to: number;
}

export interface SongTrack {
  key: string;
  name: string;
  /** Its sound slot (fx/manifest.ts). */
  sound: string;
  /** Ticks a sixteenth. */
  step: number;
  sections: readonly { name: string; from: number }[];
  forks: readonly SongFork[];
}

export const SONG_TRACKS: readonly SongTrack[] = BEAT_SONGS_DATA;

export function songTrackOf(seed: number): SongTrack {
  return SONG_TRACKS[songTrackIndex(seed)]!;
}
/** Some of a chart's notes, in tick order. */
export interface SongNotes {
  ticks: number[];
  lanes: number[];
  holds: number[];
  swipes: number[];
  /** A double tap's second note: its first note's place in this list, else −1. */
  pairs: number[];
}

export interface SongChart {
  lanes: readonly [number, number];
  switchAt: number;
  shared: SongNotes;
  forks: { standard: SongNotes; advanced: SongNotes }[];
}

function parseNotes(text: string): SongNotes {
  const out: SongNotes = { ticks: [], lanes: [], holds: [], swipes: [], pairs: [] };
  if (!text) return out;
  for (const item of text.split(" ")) {
    const m = /^(\d+):(\d)(?:h(\d+)|([lrd]))?$/.exec(item);
    if (!m) throw new Error(`Tempo: a note reads "${item}"`);
    out.pairs.push(m[4] === "d" ? out.ticks.length - 1 : -1);
    out.ticks.push(Number(m[1]));
    out.lanes.push(Number(m[2]));
    out.holds.push(Number(m[3] ?? 0));
    out.swipes.push(m[4] === "l" ? -1 : m[4] === "r" ? 1 : 0);
  }
  return out;
}

const charts = new Map<string, SongChart>();
export function songChart(track: number, level: SongLevelName, rev: number = BEAT_REV_SONG): SongChart {
  const key = `${rev}/${track}/${level}`;
  let chart = charts.get(key);
  if (!chart) {
    const c = (rev === BEAT_REV_BUILD ? BEAT_CHARTS_17 : BEAT_SONGS_DATA)[track]!.charts[level];
    chart = {
      lanes: c.lanes,
      switchAt: c.switchAt,
      shared: parseNotes(c.shared),
      forks: c.forks.map((f) => ({ standard: parseNotes(f.standard), advanced: parseNotes(f.advanced) })),
    };
    charts.set(key, chart);
  }
  return chart;
}

/* ------------------------------------------------------------------- the state */

export interface BeatSongState {
  /** beatRev 17 on: the stamp, for its charts and worths (16 carries none). */
  rev?: number;
  track: number;
  level: SongLevelName;
  /** Each choice as made (SONG_OPEN … SONG_LET_GO). */
  picks: number[];
  /** The part each note of the chart belongs to: −1 the shared bars, else its choice. */
  parts: number[];
  /** Per cent earned and notes in the branch, for each choice; the shared bars' per cent and notes. */
  got: number[];
  of: number[];
  sharedGot: number;
  sharedOf: number;
}

export function songLanes(song: { track: number; level: SongLevelName; rev?: number }, tick: number): number {
  const c = songChart(song.track, song.level, song.rev);
  return c.switchAt && tick >= c.switchAt ? c.lanes[1] : c.lanes[0];
}

/** The choice whose cards are up at a tick, whether it takes a tap yet, or null. */
export function songForkAt(song: BeatSongState, tick: number): { index: number; fork: SongFork; open: boolean } | null {
  const forks = SONG_TRACKS[song.track]!.forks;
  for (let i = 0; i < forks.length; i++) {
    const f = forks[i]!;
    if (tick < f.open - SONG_CARDS_BEFORE || tick >= f.from) continue;
    return { index: i, fork: f, open: tick >= f.open && tick < f.close };
  }
  return null;
}

/** The side a lane is on: blue the left lanes, gold the right, the middle one of an odd number neither. */
export function songSide(lane: number, lanes: number): typeof SONG_BLUE | typeof SONG_GOLD | 0 {
  const half = Math.floor(lanes / 2);
  return lane < half ? SONG_BLUE : lane >= lanes - half ? SONG_GOLD : 0;
}

function init(seed: number, level: SongLevelName, rev: number): BeatState {
  const track = songTrackIndex(seed);
  const c = songChart(track, level, rev);
  const lv = songLevelsOf(rev)[level];
  const n = c.shared.ticks.length;
  const slots = Math.max(...c.lanes);
  return bandInit({
    ...beatGame.init(1),
    rev: BEAT_REV,
    rng: 0,
    worldH: BEAT_TALL_H,
    exp: 1,
    std: 1,
    // Its windows and fall; the lanes here only bound an input (the lanes on screen are songLanes').
    lv: { perfect: lv.perfect, good: lv.good, ok: lv.ok, fall: lv.fall, eighthPct: 100, chordPct: 100, lanes: slots },
    chart: { ticks: c.shared.ticks, lanes: c.shared.lanes, holds: c.shared.holds, swipes: c.shared.swipes, pairs: c.shared.pairs, golds: c.shared.ticks.map(() => 0) },
    judged: c.shared.ticks.map(() => BEAT_JUDGE_NONE),
    holding: new Array<number>(slots).fill(-1),
    holdStartErrors: new Array<number>(slots).fill(0),
    swipesHit: 0,
    swipesMissed: 0,
    meter: 0,
    fever: 0,
    fevers: 0,
    streak: 0,
    maxStreak: 0,
    doublesDone: 0,
    song: { ...(rev === BEAT_REV_SONG ? {} : { rev }), track, level, picks: [0, 0, 0, 0, 0], parts: c.shared.ticks.map(() => -1), got: [0, 0, 0, 0, 0], of: [0, 0, 0, 0, 0], sharedGot: 0, sharedOf: n },
  } as BeatState);
}

/** Puts a choice's branch into the chart, before the shared notes that follow it. */
function takeBranch(state: BeatState, index: number, pick: number): BeatState {
  const song = state.song!;
  const fork = SONG_TRACKS[song.track]!.forks[index]!;
  const branch = songChart(song.track, song.level, song.rev).forks[index]![pick === SONG_GOLD ? "advanced" : "standard"];
  const { ticks } = state.chart;
  let at = ticks.length;
  while (at > 0 && ticks[at - 1]! >= fork.from) at -= 1;
  const n = branch.ticks.length;
  const put = <T>(list: readonly T[], more: readonly T[]): T[] => [...list.slice(0, at), ...more, ...list.slice(at)];
  const zeros = branch.ticks.map(() => 0);
  const chart: BeatChart = {
    ticks: put(ticks, branch.ticks),
    lanes: put(state.chart.lanes, branch.lanes),
    holds: put(state.chart.holds, branch.holds),
    swipes: put(state.chart.swipes!, branch.swipes),
    golds: put(state.chart.golds!, zeros),
    pairs: put(state.chart.pairs!.map((p) => (p >= at ? p + n : p)), branch.pairs.map((p) => (p >= 0 ? p + at : -1))),
  };
  const picks = song.picks.slice();
  picks[index] = pick;
  const of = song.of.slice();
  of[index] = n + (pick === SONG_LET_GO ? SONG_CHOICE_MISS : 0);
  return {
    ...state,
    chart,
    judged: put(state.judged, zeros),
    song: { ...song, picks, of, parts: put(song.parts, branch.ticks.map(() => index)) },
  };
}

/** A judgement's worth, by its number (none, Perfect, Good, OK, a miss). */
const worthList = (w: ReturnType<typeof songWorthOf>): readonly number[] => [0, w.perfect, w.good, w.ok, w.miss];
const WORTH_16 = worthList(SONG_WORTH), WORTH_17 = worthList(SONG17_WORTH);

function step(before: BeatState, input: ArcadeInputEvent | null): BeatState {
  let state = before;
  const tick = state.tick + 1;
  if (tick > SONG_RUN_TICKS) return state;
  let given = input;
  let letGo = false;
  // A choice: the first tap on a side while it is open takes it; at its close Standard plays, with a miss.
  const at = songForkAt(state.song!, tick);
  if (at && state.song!.picks[at.index] === SONG_OPEN && tick >= at.fork.open) {
    if (!at.open) {
      state = takeBranch(state, at.index, SONG_LET_GO);
      letGo = true;
    } else if (input?.k === BEAT_INPUT_TAP) {
      const side = songSide(input.a, songLanes(state.song!, tick));
      if (side) {
        state = takeBranch(state, at.index, side);
        given = null;
      }
    }
  }
  const next = beatStep(state, given);
  let { meter = 0, fevers = 0, streak = 0, maxStreak = 0, doublesDone = 0 } = state;
  let fever = Math.max(0, (state.fever ?? 0) - 1);
  let song = next.song!;
  if (letGo) {
    next.misses += 1;
    next.combo = 0;
    next.lastJudge = BEAT_JUDGE_MISS;
    next.lastLane = 0;
    next.judgeAge = 0;
    streak = 0;
    meter = 0;
  }
  if (next.judged !== state.judged) {
    let { sharedGot } = song;
    const WORTH = song.rev === BEAT_REV_BUILD ? WORTH_17 : WORTH_16;
    const got = song.got.slice();
    for (let i = 0; i < next.judged.length; i++) {
      const was = state.judged[i]!;
      const now = next.judged[i]!;
      if (now === was || now === BEAT_JUDGE_PENDING || (was !== BEAT_JUDGE_NONE && was !== BEAT_JUDGE_PENDING)) continue;
      const part = song.parts[i]!;
      if (part < 0) sharedGot += WORTH[now]!;
      else got[part]! += WORTH[now]!;
      if (now === BEAT_JUDGE_MISS) {
        streak = 0;
        meter = 0;
        continue;
      }
      if (now === BEAT_JUDGE_PERFECT) {
        streak += 1;
        maxStreak = Math.max(maxStreak, streak);
        const first = state.chart.pairs![i]!;
        if (first >= 0 && next.judged[first] === BEAT_JUDGE_PERFECT) doublesDone += 1;
      } else streak = 0;
      if (fever === 0) meter = Math.min(SONG_FEVER.full, meter + (now === BEAT_JUDGE_PERFECT ? SONG_FEVER.perfect : now === BEAT_JUDGE_GOOD ? SONG_FEVER.good : 0));
    }
    song = { ...song, sharedGot, got };
  }
  // Fever starts by itself; it pays nothing.
  if (fever === 0 && meter >= SONG_FEVER.full) {
    meter = 0;
    fever = SONG_FEVER.ticks;
    fevers += 1;
  }
  return { ...next, song, meter, fever, fevers, streak, maxStreak, doublesDone };
}

/* --------------------------------------------------------------------- scoring */

const MICRO = 1_000_000;

/** What a choice pays at the most, by how it was made. */
export function songForkMax(pick: number): number {
  return pick === SONG_GOLD ? SONG_ADVANCED : SONG_STANDARD;
}

/** The score, exact in millionths and rounded down once: the shared bars, and the choices as the rest of the total. */
export function beatSongPoints(state: BeatState): { shared: number; choices: number; total: number } {
  const s = state.song!;
  const shared = Math.floor((SONG_SHARED * MICRO * s.sharedGot) / (SONG_WORTH.perfect * Math.max(1, s.sharedOf)));
  let all = shared;
  s.picks.forEach((pick, i) => {
    if (pick !== SONG_OPEN && s.of[i]) all += Math.floor((songForkMax(pick) * MICRO * s.got[i]!) / (SONG_WORTH.perfect * s.of[i]!));
  });
  // Each of the six shares lost less than a millionth to its own floor.
  const total = Math.floor((all + 6) / MICRO);
  const core = Math.floor((shared + 1) / MICRO);
  return { shared: core, choices: total - core, total };
}

export function beatSongParts(state: BeatState): StdPart[] {
  const s = state.song!;
  const spec = s.rev === BEAT_REV_BUILD ? BEAT_BUILD_STD : BEAT_SONG_STD;
  const p = beatSongPoints(state);
  const advanced = s.picks.filter((x) => x === SONG_GOLD).length;
  const missed = s.picks.filter((x) => x === SONG_LET_GO).length;
  const standard = s.picks.filter((x) => x === SONG_BLUE).length;
  return [
    stdPart(spec, "core", p.shared, `${Math.floor(s.sharedGot / Math.max(1, s.sharedOf))} % of ${s.sharedOf} notes`),
    stdPart(spec, "choices", p.choices, [`${advanced} Advanced`, `${standard} Standard`, ...(missed ? [`${missed} missed`] : [])].join(", ")),
  ];
}

export function beatSongBandParts(state: BeatState): BandParts {
  const p = beatSongPoints(state);
  const s = state.song!;
  return {
    units: Math.floor((1000 * s.sharedGot) / (SONG_WORTH.perfect * Math.max(1, s.sharedOf))),
    points: p.shared,
    bonus: p.choices,
    penalty: 0,
    finished: false,
    text: `${state.perfect} perfect · ${state.good} good · ${state.ok} OK · ${state.misses} missed`,
    bonusText: `Choices ${p.choices}`,
  };
}

/* ------------------------------------------------------------------- the games */

const games = new Map<string, ArcadeGame<BeatState, ArcadeInputEvent | null>>();
export function beatSongGame(level?: Level | null, rev: number = BEAT_REV_SONG): ArcadeGame<BeatState, ArcadeInputEvent | null> {
  const name = (level && level in SONG_LEVELS ? level : "normal") as SongLevelName;
  const key = `${rev}:${name}`;
  let game = games.get(key);
  if (!game) {
    const lanes = Math.max(songLevelsOf(rev)[name].lanes, songLevelsOf(rev)[name].later);
    game = {
      ...beatGame,
      runTicks: SONG_RUN_TICKS,
      init: (seed) => init(seed, name, rev),
      step: bandStep(step),
      score: (state) => stdScore(beatSongParts(state), Boolean(state.acted)),
      inputRanges: [inputRange(BEAT_INPUT_TAP, [0, lanes - 1]), inputRange(BEAT_INPUT_RELEASE, [0, lanes - 1]), inputRange(BEAT_INPUT_SWIPE, [0, lanes - 1], [0, 1])],
    };
    games.set(key, game);
  }
  return game;
}

/** The lead layer's level a frame later: down on a miss, back with the next hit, up in Fever (sound only). */
export function songLead(level: number, state: BeatState): number {
  const want = state.lastJudge === BEAT_JUDGE_MISS ? SONG_LEAD.miss : (state.fever ?? 0) > 0 ? SONG_LEAD.fever : SONG_LEAD.play;
  return want < level ? Math.max(want, level - SONG_LEAD.drop) : Math.min(want, level + SONG_LEAD.back);
}

/** The state's own numbers for its checkpoint, after every other. */
export function beatSongFold(song: BeatSongState): number[] {
  return [song.rev ?? BEAT_REV_SONG, song.track, ...song.picks, song.sharedGot, ...song.got];
}

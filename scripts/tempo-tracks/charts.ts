/**
 * Tempo's charts (beatRev 16): one a track and level, made from the track's own notes (tracks.ts), written as plain data
 * to src/lib/arcade/beatSongs.data.ts. Every chart has the shared bars and, at each of its five choices, a Standard and an
 * Advanced branch over the same bars.
 *
 *  - Which notes: the beat at Easy, eighths at Normal, sixteenths and the drums' beats at Hard, the drums' eighths as well at Expert; Advanced
 *    always reads one step deeper than the shared bars, Standard never does.
 *  - Which kind: a long note is a hold (its release is where the note stops), a repeated eighth a double tap, a lone note
 *    now and then a swipe, a downbeat two lanes at once; Hard's and Expert's Advanced hold a bass note under the tune.
 *  - Which lane: the pitch, high to the right, shared between two thumbs. A search keeps each thumb to one contact at a
 *    time and THUMB ticks between its notes, so there are never more than two contacts and no jump under 0.23 s.
 *
 *   bun scripts/tempo-tracks/charts.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";

import { drumBar, leadNotes, sectionsOf, TRACKS, type TrackSource } from "./tracks";

type Level = "easy" | "normal" | "hard" | "expert";
const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
/** Lanes: [to the Instrumental, from it]. */
const LANES: Record<Level, readonly [number, number]> = { easy: [3, 3], normal: [4, 5], hard: [5, 5], expert: [6, 6] };
/** Ticks a thumb needs from the end of one note to its next (the human limit is 9). */
const THUMB = 14;
/** Two notes in one lane, and the quiet either side of a swipe, in ticks. */
const SAME_LANE = 14;
const SWIPE_QUIET = 28;
/** The choice: open this long after its bar starts, shut this long before it ends (the widest OK window is 16). */
const CHOICE_EDGE = 20;

interface Note {
  at: number;
  hold: number;
  swipe: number;
  /** The second of a double tap. */
  second: boolean;
  /** 0 to 1, low to high. */
  want: number;
  weight: number;
  lane: number;
}

type Depth = 1 | 2 | 3;
interface Style {
  /** 3 the beats, 2 eighths, 1 sixteenths too. */
  depth: Depth;
  chords: "none" | "bar" | "half";
  /** Drum hits where the tune rests: none, on the beats, or on the eighths. */
  drums: 0 | 4 | 2;
  under: boolean;
}

function styleOf(level: Level, part: "shared" | "standard" | "advanced", section: number): Style {
  const adv = part === "advanced";
  const std = part === "standard";
  switch (level) {
    case "easy":
      return { depth: adv ? 2 : 3, chords: "none", drums: 0, under: false };
    case "normal":
      return { depth: adv ? 1 : 2, chords: adv ? "bar" : std || section < 3 ? "none" : "bar", drums: 0, under: false };
    case "hard":
      return { depth: std || (!adv && section < 2) ? 2 : 1, chords: adv ? "half" : std ? "none" : "bar", drums: std ? 0 : 4, under: adv };
    default:
      return { depth: std ? 2 : 1, chords: adv ? "half" : "bar", drums: std ? 4 : 2, under: adv };
  }
}

/**
 * beatRev 17 (2 Jan 2027, the difficulty pass): a song opens plainer than its level and ends busier. Sections count from the
 * intro (0) to the finale (5).
 */
function styleOf17(level: Level, part: "shared" | "standard" | "advanced", section: number): Style {
  const adv = part === "advanced";
  const std = part === "standard";
  const early = section < 2, late = section > 3;
  switch (level) {
    case "easy":
      return { depth: adv || (late && !std) ? 2 : 3, chords: "none", drums: 0, under: false };
    case "normal":
      return early && !adv ? { depth: std ? 3 : 2, chords: "none", drums: 0, under: false } : { depth: adv || (late && !std) ? 1 : 2, chords: adv || (!std && section > 2) ? "bar" : "none", drums: late && !std ? 4 : 0, under: false };
    case "hard":
      return early && !adv ? { depth: 2, chords: "none", drums: std ? 0 : 4, under: false } : { depth: std ? 2 : 1, chords: adv ? "half" : std ? "none" : late ? "half" : "bar", drums: std ? 0 : late ? 2 : 4, under: adv };
    default:
      return early && !adv ? { depth: 2, chords: std ? "none" : "bar", drums: 4, under: false } : { depth: std ? 2 : 1, chords: adv || (late && !std) ? "half" : "bar", drums: std ? 4 : 2, under: adv };
  }
}

function strength(step: number): Depth {
  return step % 4 === 0 ? 3 : step % 2 === 0 ? 2 : 1;
}

/** The notes of some bars in a style, before their lanes. */
function notesOf(track: TrackSource, bars: readonly number[], style: Style, swipeEvery: number): Note[] {
  const T = track.step;
  const sections = sectionsOf(track);
  const all = leadNotes(track);
  // The lanes run over the run's own pitches, lowest to highest.
  const used = all.filter((n) => bars.includes(n.bar)).map((n) => n.degree);
  const low = Math.min(...used);
  const wide = Math.max(1, Math.max(...used) - low);
  const out: Note[] = [];
  let lone = 0;
  bars.forEach((bar, k) => {
    const section = sections.find((s) => bar >= s.from && bar < s.from + s.bars)!;
    const lead = all.filter((n) => n.bar === bar && strength(n.at % 16) >= style.depth);
    // A bass note held under the tune (the second bar of an Advanced branch): the other thumb plays the eighths alone.
    const under = style.under && k === 1;
    const mine: Note[] = [];
    for (const n of lead) {
      if (under && strength(n.at % 16) < 2) continue;
      const long = n.len >= 4 && !under;
      mine.push({ at: n.at * T, hold: long ? (n.len - 1) * T : 0, swipe: 0, second: false, want: (n.degree - low) / wide, weight: strength(n.at % 16), lane: -1 });
    }
    if (under) mine.push({ at: bar * 16 * T, hold: 12 * T, swipe: 0, second: false, want: 0, weight: 4, lane: -1 });
    mine.sort((a, b) => a.at - b.at);
    // Two lanes at once on the bar (and its half).
    if (!under && style.chords !== "none") {
      for (const s of style.chords === "half" ? [0, 8] : [0]) {
        const at = (bar * 16 + s) * T;
        const m = mine.find((x) => x.at === at);
        if (m) mine.push({ ...m, hold: 0, want: m.want > 0.5 ? m.want - 0.5 : m.want + 0.5, weight: 1.5 });
      }
    }
    out.push(...mine);
  });
  out.sort((a, b) => a.at - b.at || b.weight - a.weight);
  const alone = (i: number, gap: number) => out.every((o, j) => j === i || Math.min(Math.abs(o.at - out[i]!.at), Math.abs(o.at + o.hold - out[i]!.at)) >= gap && !(o.at <= out[i]!.at && o.at + o.hold >= out[i]!.at));
  const pitch = new Map(all.map((n) => [n.at * T, n.degree]));
  for (let i = 0; i < out.length; i++) {
    const n = out[i]!;
    if (n.hold > 0) continue;
    const p = out[i - 1];
    // A double tap: the same note again an eighth later, nothing else with either.
    if (p && p.hold === 0 && !p.second && !p.swipe && n.at - p.at === 2 * T && pitch.get(n.at) !== undefined && pitch.get(n.at) === pitch.get(p.at) && out.filter((o) => o.at === n.at || o.at === p.at).length === 2) {
      n.second = true;
      continue;
    }
    if (alone(i, 4 * T) && lone++ % swipeEvery === swipeEvery - 1) {
      const next = out[i + 1];
      n.swipe = next && next.want < n.want ? -1 : 1;
    }
  }
  // The drums where the tune rests: a hat on one side for a bar, then the other, so one thumb keeps time.
  if (style.drums)
    for (const bar of bars) {
      const section = sections.find((s) => bar >= s.from && bar < s.from + s.bars)!;
      const d = drumBar(section.drums, bar - section.from, bar === section.from + section.bars - 1, false);
      for (const s of new Set([...d.kick, ...d.snare, ...d.hat])) {
        const at = (bar * 16 + s) * T;
        if (s % style.drums !== 0 || out.some((m) => Math.abs(m.at - at) < (m.swipe ? 4 : 2) * T)) continue;
        out.push({ at, hold: 0, swipe: 0, second: false, want: bar % 2 ? 1 : 0, weight: 0.5, lane: -1 });
      }
    }
  return out.sort((a, b) => a.at - b.at || b.weight - a.weight);
}

interface Thumb {
  lane: number;
  end: number;
}
interface Path {
  thumbs: [Thumb, Thumb];
  /** Each lane's last note: its end, and whether it was a swipe. */
  last: { end: number; swipe: boolean }[];
  lanes: number[];
  cost: number;
}

const START: Thumb = { lane: -1, end: -999 };

/** The lanes for `notes` (those with a lane already are fixed), or the index of the note nothing reaches. */
function solve(notes: readonly Note[], lanesAt: (tick: number) => number): number[] | number {
  let paths: Path[] = [{ thumbs: [START, START], last: Array.from({ length: 6 }, () => ({ end: -999, swipe: false })), lanes: [], cost: 0 }];
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i]!;
    const lanes = lanesAt(n.at);
    const next = new Map<string, Path>();
    for (const p of paths) {
      for (let lane = 0; lane < lanes; lane++) {
        if (n.lane >= 0 && n.lane !== lane) continue;
        if (n.second && n.lane < 0 && p.lanes[i - 1] !== lane) continue;
        const l = p.last[lane]!;
        const quiet = n.swipe || l.swipe ? SWIPE_QUIET : SAME_LANE;
        if (n.at - l.end < quiet) continue;
        for (const t of [0, 1] as const) {
          const mine = p.thumbs[t];
          const other = p.thumbs[1 - t]!;
          if (n.at - mine.end < THUMB) continue;
          let cost = p.cost + 4 * Math.abs(lane / (lanes - 1) - n.want) ** 2;
          // Thumbs that would cross, a thumb far from its side, the same thumb twice running at speed.
          if (other.lane >= 0 && n.at - other.end < 60 && (t === 0 ? lane >= other.lane : lane <= other.lane)) cost += lane === other.lane ? 0.8 : 3;
          cost += 0.6 * (t === 0 ? lane / (lanes - 1) : 1 - lane / (lanes - 1));
          if (n.at - mine.end < 24 && lane !== mine.lane) cost += 0.7;
          if (n.at - l.end < 24 && !n.second) cost += 0.8;
          const thumbs: [Thumb, Thumb] = [p.thumbs[0], p.thumbs[1]];
          thumbs[t] = { lane, end: n.at + n.hold };
          const last = p.last.slice();
          last[lane] = { end: n.at + n.hold, swipe: n.swipe !== 0 };
          const key = `${thumbs[0].lane},${thumbs[0].end},${thumbs[1].lane},${thumbs[1].end}|${last.slice(0, lanes).map((x) => (n.at - x.end < SWIPE_QUIET ? x.end + (x.swipe ? "s" : "") : "")).join(",")}`;
          const had = next.get(key);
          if (!had || had.cost > cost) next.set(key, { thumbs, last, lanes: [...p.lanes, lane], cost });
        }
      }
    }
    if (!next.size) return i;
    paths = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, 600);
  }
  return paths[0]!.lanes;
}

/** Solves the free notes between fixed ones, leaving out the lightest note near any spot two thumbs can't reach. */
function place(before: readonly Note[], free: Note[], after: readonly Note[], lanesAt: (tick: number) => number): Note[] {
  let mine = free;
  for (;;) {
    const all = [...before, ...mine, ...after];
    const got = solve(all, lanesAt);
    if (typeof got !== "number") return mine.map((n, i) => ({ ...n, lane: got[before.length + i]! }));
    const at = all[got]!.at;
    let near = mine.filter((n) => Math.abs(n.at - at) <= 32 || (n.at < at && n.at + n.hold >= at - 32));
    // A fixed note nothing reaches: the free notes nearest it give way.
    if (!near.length) near = [...mine].sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at)).slice(0, 3);
    if (!near.length) throw new Error(`no chart at tick ${at}`);
    const drop = near.reduce((a, b) => (b.weight < a.weight || (b.weight === a.weight && b.at > a.at) ? b : a));
    mine = mine.filter((n) => n !== drop);
    // A double whose first note went is a plain note.
    mine.forEach((n, i) => {
      if (n.second && (i === 0 || mine[i - 1]!.at < n.at - 20)) n.second = false;
    });
  }
}

function text(notes: readonly Note[]): string {
  return notes.map((n) => `${n.at}:${n.lane}${n.hold ? `h${n.hold}` : n.swipe ? (n.swipe < 0 ? "l" : "r") : n.second ? "d" : ""}`).join(" ");
}

export interface BuiltChart {
  lanes: readonly [number, number];
  switchAt: number;
  shared: string;
  forks: { standard: string; advanced: string }[];
}

export function buildChart(track: TrackSource, level: Level, rev = 16): BuiltChart {
  const styleAt = rev === 17 ? styleOf17 : styleOf;
  const T = track.step;
  const bar = 16 * T;
  const sections = sectionsOf(track);
  const lanes = LANES[level];
  const instrumental = sections[4]!.from * bar;
  const switchAt = lanes[0] === lanes[1] ? 0 : instrumental - THUMB;
  const lanesAt = (tick: number) => (tick >= switchAt ? lanes[1] : lanes[0]);
  // Before a change of lanes the last beat is left empty, so no tap can mean two lanes.
  const clear = (notes: Note[]) => (switchAt ? notes.filter((n) => !(n.at < switchAt && n.at + n.hold > instrumental - 2 * THUMB)) : notes);
  const swipes = level === "easy" ? 4 : 3;
  // The shared bars in runs between the choices (a choice's own bar is silent).
  const runs: { bars: number[]; section: number }[] = [];
  let run: number[] = [];
  sections.forEach((s, k) => {
    for (let b = s.from; b < s.from + s.bars; b++) {
      if (b === 0) continue;
      const branch = s.branchBar >= 0 && b >= s.branchBar;
      if (b === s.forkBar || branch) {
        if (run.length) runs.push({ bars: run, section: k });
        run = [];
      } else run.push(b);
    }
  });
  if (run.length) runs.push({ bars: run, section: sections.length - 1 });
  const placed = runs.map((r) => place([], clear(notesOf(track, r.bars, styleAt(level, "shared", r.section), swipes)), [], lanesAt));
  const shared = placed.flat();
  const forks = sections
    .filter((s) => s.forkBar >= 0)
    .map((s) => {
      const k = sections.indexOf(s);
      const bars = Array.from({ length: s.from + s.bars - s.branchBar }, (_, i) => s.branchBar + i);
      const from = s.branchBar * bar;
      const before = shared.filter((n) => n.at < from).slice(-6);
      const after = shared.filter((n) => n.at >= from).slice(0, 6);
      const side = (part: "standard" | "advanced") => text(place(before, clear(notesOf(track, bars, styleAt(level, part, k), swipes)), after, lanesAt));
      return { standard: side("standard"), advanced: side("advanced") };
    });
  return { lanes, switchAt, shared: text(shared), forks };
}

export function songsSource(): string {
  const songs = TRACKS.map((t) => {
    const bar = 16 * t.step;
    const sections = sectionsOf(t);
    return {
      key: t.key,
      name: t.name,
      sound: t.sound,
      step: t.step,
      sections: sections.map((s) => ({ name: s.name, from: s.from * bar })),
      forks: sections.filter((s) => s.forkBar >= 0).map((s) => ({ section: s.name, open: s.forkBar * bar + CHOICE_EDGE, close: (s.forkBar + 1) * bar - CHOICE_EDGE, from: s.branchBar * bar, to: (s.from + s.bars) * bar })),
      charts: Object.fromEntries(LEVELS.map((l) => [l, buildChart(t, l)])),
    };
  });
  return `/**
 * Tempo's tracks and charts (beatRev 16, 22 Dec 2026). Written by scripts/tempo-tracks/charts.ts from the notes the audio
 * is made of (scripts/tempo-tracks/tracks.ts): never edit by hand, and never change a chart rounds were dealt on without a
 * new stamp. A note is "tick:lane" and its kind: h<ticks> a hold, l or r a swipe, d the second of a double tap.
 */
export const BEAT_SONGS_DATA = ${JSON.stringify(songs, null, 1)} as const;
`;
}

/** beatRev 17's charts of the same tracks (their sections and choices are beatRev 16's). */
export function charts17Source(): string {
  const songs = TRACKS.map((t) => ({ key: t.key, charts: Object.fromEntries(LEVELS.map((l) => [l, buildChart(t, l, 17)])) }));
  return `/**
 * Tempo's charts of beatRev 17 (2 Jan 2027), plainer in the verse and busier in the finale. Written by
 * scripts/tempo-tracks/charts.ts: never edit by hand, and never change a chart rounds were dealt on without a new stamp.
 */
export const BEAT_CHARTS_17 = ${JSON.stringify(songs, null, 1)} as const;
`;
}

if (import.meta.main) {
  const path = new URL("../../src/lib/arcade/beatSongs.data.ts", import.meta.url).pathname;
  const path17 = path.replace("beatSongs.data", "beatSongs17.data");
  const made = songsSource();
  const made17 = charts17Source();
  if (process.argv.includes("--check")) {
    const same = readFileSync(path, "utf8") === made && readFileSync(path17, "utf8") === made17;
    console.log(same ? "PASS: the charts are what the tracks make" : "FAIL: beatSongs.data.ts is not what charts.ts makes");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(path, made);
  writeFileSync(path17, made17);
  for (const t of TRACKS)
    for (const l of LEVELS) {
      const c = buildChart(t, l, 17);
      const n = (s: string) => (s ? s.split(" ").length : 0);
      const kinds = (s: string) => [/h/g, /[lr]/g, /d/g].map((r) => (s.match(r) ?? []).length).join("/");
      console.log(t.key, l.padEnd(6), "shared", n(c.shared), kinds(c.shared), "| std", c.forks.map((f) => n(f.standard)).join(","), "| adv", c.forks.map((f) => `${n(f.advanced)}(${kinds(f.advanced)})`).join(" "));
    }
}

/**
 * Tempo's original tracks as notes (beatRev 16, 22 Dec 2026; docs/arcade-standard/beat.md "beatRev 16"). One bar of the
 * lead a line, sixteen steps a bar: a letter or digit is a step of the track's minor scale (0 the root, 7 the octave,
 * a = 10 …), "-" holds the note before it, "." is a rest. The audio (render.ts) and the charts (charts.ts) are both made
 * from this one file, so a chart's note is always a note you hear. A track's step is a whole number of 60ths of a second,
 * so nothing is ever rounded. The finished charts ship as data (src/lib/arcade/beatSongs.data.ts): changing a bar here
 * changes nothing until charts.ts is run again, which needs a new stamp once rounds have been dealt.
 */
export interface TrackSection {
  name: string;
  bars: number;
  /** The bar of the section the choice is made in (none in the intro); the branch is every bar from two after it. */
  fork?: number;
  /** Drums: which pattern the section plays. */
  drums: "count" | "light" | "drive" | "build" | "full" | "break";
}

export interface TrackSource {
  key: string;
  name: string;
  sound: string;
  /** Sim ticks a sixteenth (7 = 128.6 BPM, 8 = 112.5 BPM). */
  step: number;
  /** MIDI note of scale step 0. */
  root: number;
  sections: TrackSection[];
  /** One chord a bar: the scale step it is built on. */
  chords: number[];
  lead: string[];
}

const REST = "................";

export const TRACKS: readonly TrackSource[] = [
  {
    key: "pixelrush",
    name: "Pixel Rush",
    sound: "music_beat_pixelrush",
    step: 7,
    root: 69,
    sections: [
      { name: "Intro", bars: 4, drums: "count" },
      { name: "Verse", bars: 7, fork: 2, drums: "light" },
      { name: "Build-up", bars: 7, fork: 2, drums: "build" },
      { name: "Chorus", bars: 7, fork: 2, drums: "full" },
      { name: "Instrumental", bars: 7, fork: 2, drums: "break" },
      { name: "Finale", bars: 8, fork: 3, drums: "full" },
    ],
    chords: [0, 5, 2, 6, 0, 5, 2, 6, 0, 5, 6, 5, 6, 0, 2, 5, 6, 6, 0, 5, 2, 6, 0, 5, 6, 3, 0, 5, 6, 3, 0, 6, 0, 5, 2, 6, 0, 5, 6, 0],
    lead: [
      REST,
      "5...7...9...7...",
      "6...4...2...4...",
      "3...6...8---6---",
      // Verse
      "0...2.4.4...2.0.",
      "5...7.9.9...7.5.",
      "4---------------",
      "6...8...6...3...",
      "0.2.4.7.4.2.0.22",
      "5.7.9.77.9.7.5..",
      "8.6.3.6.8.86----",
      // Build-up
      "5.5...5.7.7...7.",
      "6.6...6.8.8...8.",
      "7---------------",
      "9...7...6...4...",
      "5.55.5.77.7.9.9.",
      "6.66.6.88.8.a.a.",
      "a.9.8.9.a.baba--",
      // Chorus
      "b---a.9.b...9...",
      "9---7.9.a...9...",
      "9---------------",
      "8...a...8...6...",
      "b---a.9.b.b.a.99",
      "9---7.9.c.b.a.9.",
      "a.a8.6.8a---8---",
      // Instrumental
      "3..5..7...7.5.3.",
      "4..7..9...9.7.4.",
      "5---------------",
      "6...8...a...8...",
      "3..5..7.75.37...",
      "4..7..9.97.4b---",
      "8.a.8.6.8a8a8---",
      // Finale
      "7.7.9...b.b.9...",
      "7.7.9...c.c.9...",
      "6.6.9...b---9---",
      "8---------------",
      "4...7...9...b...",
      "c.b.9.77.9.b.c--",
      "a.8.6.88.a.8.ab.",
      "b.9.7.4.b-------",
    ],
  },
  {
    key: "neonhighway",
    name: "Neon Highway",
    sound: "music_beat_neonhighway",
    step: 8,
    root: 64,
    sections: [
      { name: "Intro", bars: 3, drums: "count" },
      { name: "Verse", bars: 6, fork: 2, drums: "light" },
      { name: "Build-up", bars: 6, fork: 2, drums: "build" },
      { name: "Chorus", bars: 6, fork: 2, drums: "full" },
      { name: "Instrumental", bars: 6, fork: 2, drums: "break" },
      { name: "Finale", bars: 8, fork: 3, drums: "full" },
    ],
    chords: [0, 5, 6, 0, 5, 2, 6, 0, 6, 5, 6, 0, 2, 5, 6, 0, 5, 2, 6, 0, 6, 0, 5, 2, 6, 0, 6, 0, 5, 2, 6, 0, 5, 6, 0],
    lead: [
      REST,
      "7-------5---4---",
      "6-------4---1---",
      // Verse
      "0.....2...4.....",
      "5.....4...2.....",
      "4---------------",
      "6...4...3...1...",
      "0..2..4...4.2.0.",
      "3..4..6.64.3.1--",
      // Build-up
      "5.7.5...4.5.4...",
      "6.8.6...5.6.5...",
      "7---------------",
      "9...8...6...4...",
      "5.7.5.7.95.7.9..",
      "6.8.6.8.a68a----",
      // Chorus
      "b-----9.7-------",
      "9-----7.5-------",
      "9---------------",
      "8...a...8...6...",
      "b-----9.7.9.b.9.",
      "a-----8.6.8.a8a.",
      // Instrumental
      "0.4.7.4.0.4.7.4.",
      "5.9.c.9.5.9.c.9.",
      "6---------------",
      "6...a...8...6...",
      "7.44.7.9b.9.7.4.",
      "6.88.a.8db.a.8--",
      // Finale
      "7...9...b---9---",
      "7...9...c---9---",
      "6.6.9...b---9---",
      "8---------------",
      "4...7...9...7...",
      "c--b9.7.c--b9.7.",
      "a--86.8.a8a68---",
      "b.9.7.4.b-------",
    ],
  },
];

const SCALE = [0, 2, 3, 5, 7, 8, 10];
/** A scale step's MIDI note over the root. */
export function midiOf(root: number, degree: number): number {
  return root + 12 * Math.floor(degree / 7) + SCALE[((degree % 7) + 7) % 7]!;
}

export interface LeadNote {
  /** Steps from the start of the track. */
  at: number;
  len: number;
  degree: number;
  bar: number;
}

/** The lead's notes in order (a "-" run lengthens the note before it, inside its own bar). */
export function leadNotes(track: TrackSource): LeadNote[] {
  const out: LeadNote[] = [];
  track.lead.forEach((bar, b) => {
    if (bar.length !== 16) throw new Error(`${track.key} bar ${b}: ${bar.length} steps`);
    for (let s = 0; s < 16; s++) {
      const c = bar[s]!;
      if (c === "." || c === "-") continue;
      let len = 1;
      while (s + len < 16 && bar[s + len] === "-") len++;
      out.push({ at: b * 16 + s, len, degree: Number.parseInt(c, 16), bar: b });
    }
  });
  return out;
}

/** Drum hits a bar, as steps: kick, snare, hat (what the audio plays and a chart may use). */
export function drumBar(kind: TrackSection["drums"], bar: number, last: boolean, fork: boolean): { kick: number[]; snare: number[]; hat: number[] } {
  if (kind === "count" && bar === 0) return { kick: [0], snare: [], hat: [0, 4, 8, 12] };
  if (fork) return { kick: [0, 8], snare: [], hat: [0, 4, 8, 12] };
  const even = [0, 2, 4, 6, 8, 10, 12, 14];
  const roll = last ? [12, 13, 14, 15] : [12];
  switch (kind) {
    case "count":
      return { kick: [0, 8], snare: [], hat: [0, 4, 8, 12] };
    case "light":
      return { kick: [0, 8], snare: [4, ...roll], hat: even };
    case "build":
      return { kick: [0, 4, 8, 12], snare: last ? [0, 2, 4, 6, 8, 10, 12, 13, 14, 15] : [4, 12], hat: even };
    case "break":
      return { kick: [0, 3, 8, 11], snare: [4, ...roll], hat: even };
    default:
      return { kick: [0, 4, 8, 12], snare: [4, ...roll], hat: even };
  }
}

export interface PlannedSection extends TrackSection {
  from: number;
  /** Absolute bars: the fork's own bar, the branch's first bar (forkless: −1). */
  forkBar: number;
  branchBar: number;
}

export function sectionsOf(track: TrackSource): PlannedSection[] {
  let from = 0;
  return track.sections.map((s) => {
    const at = from;
    from += s.bars;
    return { ...s, from: at, forkBar: s.fork === undefined ? -1 : at + s.fork, branchBar: s.fork === undefined ? -1 : at + s.fork + 2 };
  });
}

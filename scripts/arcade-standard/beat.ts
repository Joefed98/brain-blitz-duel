/**
 * Tempo on the arcade scoring standard (docs/arcade-standard/beat.md): beatRev 17 since 2 Jan 2027, two original tracks
 * and their five choices (shared notes, choices). Perfect runs are the two-thumb player's (scripts/beat-song-player.ts)
 * on every track and level with every choice Advanced, replayed by the server. Played: one stray tap, and a slow
 * drummer. Idle: no input, 0.
 */
import { BEAT_INPUT_TAP, beatGameFor, beatStdParts, BEAT_REV_EASE } from "../../src/lib/arcade/beat";
import { BEAT_BUILD_STD, BEAT_REV_DEALT, beatSongParts } from "../../src/lib/arcade/beatSong";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { replayBeatRun } from "../../src/lib/duel/beat";
import { playEvents, runOf } from "../beat-song-player";
import type { StdEntry, StdRun } from "./entry";

const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const SEEDS = [2, 3];
const tap = (t: number, a: number): ArcadeInputEvent => ({ t, k: BEAT_INPUT_TAP, a, b: 0, c: 0, d: 0 });
const served = (seed: number, level: (typeof LEVELS)[number], events: ArcadeInputEvent[]) => {
  const r = replayBeatRun(seed, runOf(seed, level, events, BEAT_REV_DEALT).raw, BEAT_REV_DEALT, level);
  return { ...r, score: r.flagged ? -1 : r.score };
};

export const entry: StdEntry = {
  type: "beat",
  field: "beatRev",
  rev: BEAT_REV_DEALT,
  before: BEAT_REV_DEALT - 1,
  parts: BEAT_BUILD_STD.parts,
  spec: BEAT_BUILD_STD,
  liveSpec: true,
  perfect: (): StdRun[] =>
    LEVELS.flatMap((level) =>
      SEEDS.map((seed) => {
        const r = served(seed, level, playEvents(seed, level, { rev: BEAT_REV_DEALT }));
        const parts = beatSongParts(r.state);
        return { label: `${level}, track ${seed % 2}`, score: r.score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
      }),
    ),
  played: (): StdRun[] =>
    SEEDS.flatMap((seed) => [
      { label: `track ${seed % 2}: one stray tap`, score: served(seed, "normal", [tap(5, 0)]).score, want: 1 },
      { label: `track ${seed % 2}: a slow drummer`, score: served(seed, "normal", Array.from({ length: 60 }, (_, i) => tap(60 + i * 70, i % 4))).score },
    ]),
  idle: (): StdRun[] => SEEDS.map((seed) => ({ label: `track ${seed % 2}: no input`, score: served(seed, "normal", []).score })),
  help: { terms: ["Shared notes", "Choices", "Advanced", "Standard"] },
  older: () => beatStdParts(beatGameFor(BEAT_REV_EASE).init(4242)) === null,
};

/**
 * Lane D's moments, group 1 (reveals, tiers and scores counting up; 5 Dec 2026, docs/sound-picks-dec-2026/moments.md): the sounds Joe picked for moments that had
 * no manifest slot, each `moment.<area>.<name>` with its file in public/sounds. Spread into the manifest by ./index.ts.
 * Cue docs: docs/sound-cues/moments-group1.md. `ms` is each file's exact gapless length (src/lib/mp3Gapless.ts).
 * The same group's replaced sounds (N013, N018, N025, N026, N027, N029, N046) repoint existing slots in manifest.ts.
 */
import type { SoundEntry } from "../manifest";

export const GROUP1_MOMENTS = {
  // Overcharge (lane C's 2x window; src/lib/feel/overcharge.ts). Its start and end sounds are shared.overchargeStart / End.
  "moment.overcharge.build": { channel: "effects", frequency: 0, ms: 2222, url: "/sounds/moment.overcharge.build.mp3", gapMs: 3000 }, // N001
  "moment.overcharge.tick": { channel: "effects", frequency: 0, ms: 250, url: "/sounds/moment.overcharge.tick.mp3", gapMs: 500, voices: 1 }, // N002
  "moment.overcharge.ending": { channel: "effects", frequency: 0, ms: 1477, url: "/sounds/moment.overcharge.ending.mp3", gapMs: 3000 }, // N004
  "moment.overcharge.breakdown": { channel: "effects", frequency: 0, ms: 726, url: "/sounds/moment.overcharge.breakdown.mp3", gapMs: 800 }, // N006
  // Reveals and results.
  "moment.reveal.shimmer": { channel: "effects", frequency: 0, ms: 910, url: "/sounds/moment.reveal.shimmer.mp3", gapMs: 1000 }, // N014
  "moment.arcade.headline": { channel: "effects", frequency: 0, ms: 965, url: "/sounds/moment.arcade.headline.mp3", gapMs: 1500 }, // N016
  "moment.practice.challengeDone": { channel: "effects", frequency: 0, ms: 964, url: "/sounds/moment.practice.challengeDone.mp3", gapMs: 1200 }, // N017
  "moment.room.finishedPing": { channel: "effects", frequency: 0, ms: 413, url: "/sounds/moment.room.finishedPing.mp3", gapMs: 600, voices: 1 }, // N019
  "moment.challenge.rivalPing": { channel: "effects", frequency: 0, ms: 428, url: "/sounds/moment.challenge.rivalPing.mp3", gapMs: 600, voices: 1 }, // N020
  "moment.room.scoresAreIn": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/moment.room.scoresAreIn.mp3", gapMs: 2000 }, // N023
  "moment.podium.celebration": { channel: "effects", frequency: 0, ms: 1389, url: "/sounds/moment.podium.celebration.mp3", gapMs: 3000 }, // N044
} satisfies Record<string, SoundEntry>;

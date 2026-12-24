/** Tempo's pictures by real play: two thumbs on the whole song, then with every other note left, the last of them a hold or a tap. */
import { SONG_GOLD } from "../../../src/lib/arcade/beatSong";
import type { Level } from "../../../src/lib/levels/levels";
import { playEvents, songNotes } from "../../beat-song-player";
import { played } from "./liveDeal";
import { kept } from "./play";
import type { Recipes } from "./recipe";

const lastHold = (seed: number) => songNotes(seed, "normal", Array.from({ length: 5 }, () => SONG_GOLD)).holds.findLastIndex((h) => h > 0);
/** Mid-play: a note just hit and the most tiles on the highway (the charts rest while a choice's cards are up). */
const mid = (seed: number, level: Level) => {
  const { ticks, holds, swipes } = songNotes(seed, level, Array.from({ length: 5 }, () => SONG_GOLD));
  let at = 0, most = -1;
  for (let t = 900; t < 3800; t++) {
    const ahead = ticks.flatMap((n, i) => (n > t && n < t + 100 ? [1 + (holds[i] ? 2 : 0) + (swipes[i] ? 1 : 0)] : []));
    const seen = ahead.reduce((a, b) => a + b, 0) + (ticks.some((n, i) => t >= n + 2 && t <= n + 6 + holds[i]!) ? 3 : 0);
    if (seen > most) (most = seen), (at = t);
  }
  return { events: playEvents(seed, level, { off: 2 }), at };
};

export default {
  easy: { level: "easy", play: played("beat", "easy", mid) },
  expert: { level: "expert", play: played("beat", "expert", mid) },
  win: { audit: kept((seed) => playEvents(seed, "normal", { off: 2 })) },
  "loss-notes": { audit: kept((seed) => playEvents(seed, "normal", { skip: (i) => i % 2 === 1 })) },
  "loss-hold": { audit: kept((seed) => playEvents(seed, "normal", { skip: (i) => i === lastHold(seed) || (i < lastHold(seed) && i % 2 === 1) })) },
} satisfies Recipes;

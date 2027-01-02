import { BEAT_INPUT_RELEASE, BEAT_INPUT_SWIPE, BEAT_INPUT_TAP } from "../../../src/lib/arcade/beat";
import { SONG_BLUE, SONG_GOLD, SONG_TRACKS, songLanes, songTrackIndex } from "../../../src/lib/arcade/beatSong";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { songNotes, type Pick } from "../../beat-song-player";
import { msToTicks } from "../../arcade-skill-bands/human";
import { play } from "../bands";
import { personFor, type Player } from "../lib";

/** Notes a second each reads and plays comfortably (bots/beat.ts CAPACITY). */
const CAPACITY = { beginner: 3.5, good: 5.5, master: 8.75 } as const;

/** Tempo: a beginner takes the blue (standard) branches, a good player gold every other time, a master always gold. */
export const player: Player = (p, strength, level) => {
  const human = personFor("beat", p.seed, strength);
  const forks = SONG_TRACKS[songTrackIndex(p.seed)]!.forks;
  const picks: Pick[] = forks.map((_, i) => (strength === "beginner" ? SONG_BLUE : strength === "good" && i % 2 ? SONG_BLUE : SONG_GOLD));
  const n = songNotes(p.seed, level, picks, p.beatRev);
  const bias = human.p.timingSdMs * 0.4 * human.normal();
  const want: { t: number; k: number; a: number; b: number; soft: boolean }[] = [];
  n.ticks.forEach((tick, i) => {
    const lane = n.lanes[i]!, hold = n.holds[i]!, swipe = n.swipes[i]!;
    const rate = n.ticks.filter((t) => Math.abs(t - tick) <= 30).length;
    const load = rate / CAPACITY[strength];
    const chord = n.ticks[i - 1] === tick || n.ticks[i + 1] === tick;
    if (human.chance(human.p.lapse * 0.3 + Math.max(0, load - 0.7) * 0.6 + (chord ? human.p.mistake * 0.4 : 0))) return;
    const t = Math.max(1, tick + msToTicks(bias + human.timingMs(1 + 0.4 * load + (chord ? 0.3 : 0))));
    const lanes = songLanes({ track: songTrackIndex(p.seed), level, rev: p.beatRev }, tick);
    const at = human.slip(0.3) ? (lane + 1 < lanes ? lane + 1 : lane - 1) : lane;
    if (swipe && !human.slip(0.5)) {
      const right = (swipe > 0) !== human.slip(0.6) ? 1 : 0;
      want.push({ t: t - 3, k: BEAT_INPUT_TAP, a: at, b: 0, soft: false }, { t, k: BEAT_INPUT_SWIPE, a: at, b: right, soft: false }, { t: t + 3, k: BEAT_INPUT_RELEASE, a: at, b: 0, soft: true });
    } else want.push({ t, k: BEAT_INPUT_TAP, a: at, b: 0, soft: false }, { t: hold ? tick + hold + human.timingTicks(1.2) : t + 4, k: BEAT_INPUT_RELEASE, a: at, b: 0, soft: !hold });
  });
  picks.forEach((pick, i) => {
    const t = forks[i]!.open + human.reactTicks() + human.moveTicks();
    const a = pick === SONG_GOLD ? songLanes({ track: songTrackIndex(p.seed), level, rev: p.beatRev }, t) - 1 : 0;
    want.push({ t, k: BEAT_INPUT_TAP, a, b: 0, soft: false }, { t: t + 4, k: BEAT_INPUT_RELEASE, a, b: 0, soft: true });
  });
  const taken = new Map<number, ArcadeInputEvent>();
  for (const w of want.sort((a, b) => Number(a.soft) - Number(b.soft) || a.t - b.t)) {
    let t = Math.max(1, w.t);
    while (taken.has(t)) t += 1;
    taken.set(t, { t, k: w.k, a: w.a, b: w.b, c: 0, d: 0 });
  }
  return play(p, { events: [...taken.values()].sort((a, b) => a.t - b.t) });
};

/**
 * Plays Tempo beatRev 16 the way two thumbs do, through the inputs the phone sends (docs/arcade-standard/beat.md
 * "beatRev 16"): a finger down is a tap, a finger lifted a release, a flick a swipe a few ticks after its finger lands,
 * and never more than one input a tick (the phone's own queue). It picks a branch a quarter of a second after a choice
 * opens. `off` moves every hit by up to that many ticks either way, so a proof need not lean on frame-perfect hits.
 */
import { BEAT_CHECKPOINT_INTERVAL, BEAT_INPUT_RELEASE, BEAT_INPUT_SWIPE, BEAT_INPUT_TAP, beatCheckpoint, beatGameFor, type BeatCheckpoint, type BeatState } from "../src/lib/arcade/beat";
import { BEAT_REV_SONG, SONG_BLUE, SONG_GOLD, SONG_TRACKS, songChart, songLanes, songTrackIndex, type SongLevelName, type SongNotes } from "../src/lib/arcade/beatSong";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeBeatRun } from "../src/lib/duel/beat";

/** Joe's human limits, ticks: 250 ms to react, 150 ms for a thumb to move. */
export const REACT = 15;
export const MOVE = 9;

export type Pick = typeof SONG_BLUE | typeof SONG_GOLD | 0;

/** The whole song's notes with these choices, in tick order. */
export function songNotes(seed: number, level: SongLevelName, picks: readonly Pick[], rev: number = BEAT_REV_SONG): SongNotes {
  const c = songChart(songTrackIndex(seed), level, rev);
  const lists = [c.shared, ...c.forks.map((f, i) => (picks[i] === SONG_GOLD ? f.advanced : f.standard))];
  const all = lists.flatMap((l) => l.ticks.map((tick, i) => ({ tick, lane: l.lanes[i]!, hold: l.holds[i]!, swipe: l.swipes[i]! })));
  all.sort((a, b) => a.tick - b.tick);
  return { ticks: all.map((n) => n.tick), lanes: all.map((n) => n.lane), holds: all.map((n) => n.hold), swipes: all.map((n) => n.swipe), pairs: all.map(() => -1) };
}

export interface PlayOptions {
  picks?: readonly Pick[];
  /** Every hit up to this many ticks early or late. */
  off?: number;
  /** Leave out these notes (by place in the song). */
  skip?: (index: number) => boolean;
  /** The stamp (16 without one). */
  rev?: number;
}

export function playEvents(seed: number, level: SongLevelName, o: PlayOptions = {}): ArcadeInputEvent[] {
  const picks = o.picks ?? [SONG_GOLD, SONG_GOLD, SONG_GOLD, SONG_GOLD, SONG_GOLD];
  const notes = songNotes(seed, level, picks, o.rev);
  const track = SONG_TRACKS[songTrackIndex(seed)]!;
  let rng = 20_161 + seed;
  const jitter = () => {
    if (!o.off) return 0;
    const r = rngBelow(rng, 2 * o.off + 1);
    rng = r.state;
    return r.value - o.off;
  };
  type Want = { t: number; k: number; a: number; b: number; soft: boolean };
  const want: Want[] = [];
  notes.ticks.forEach((tick, i) => {
    if (o.skip?.(i)) return;
    const lane = notes.lanes[i]!;
    const t = tick + jitter();
    if (notes.swipes[i]) {
      want.push({ t: t - 3, k: BEAT_INPUT_TAP, a: lane, b: 0, soft: false }, { t, k: BEAT_INPUT_SWIPE, a: lane, b: notes.swipes[i]! > 0 ? 1 : 0, soft: false }, { t: t + 3, k: BEAT_INPUT_RELEASE, a: lane, b: 0, soft: true });
    } else {
      const hold = notes.holds[i]!;
      want.push({ t, k: BEAT_INPUT_TAP, a: lane, b: 0, soft: false }, { t: hold ? tick + hold + jitter() : t + 4, k: BEAT_INPUT_RELEASE, a: lane, b: 0, soft: !hold });
    }
  });
  picks.forEach((pick, i) => {
    if (!pick) return;
    const t = track.forks[i]!.open + REACT;
    const lanes = songLanes({ track: songTrackIndex(seed), level, rev: o.rev }, t);
    const a = pick === SONG_GOLD ? lanes - 1 : 0;
    want.push({ t, k: BEAT_INPUT_TAP, a, b: 0, soft: false }, { t: t + 4, k: BEAT_INPUT_RELEASE, a, b: 0, soft: true });
  });
  // The phone's queue: one input a tick, in order; a finger's own lift waits for the hits around it.
  const taken = new Map<number, ArcadeInputEvent>();
  for (const w of [...want].sort((a, b) => Number(a.soft) - Number(b.soft) || a.t - b.t)) {
    let t = w.t;
    while (taken.has(t)) t += 1;
    if (t <= 4500) taken.set(t, { t, k: w.k, a: w.a, b: w.b, c: 0, d: 0 });
  }
  return [...taken.values()].sort((a, b) => a.t - b.t);
}

/** The run as the phone would send it, and the state it ended on. */
export function runOf(seed: number, level: SongLevelName, events: ArcadeInputEvent[], rev: number = BEAT_REV_SONG): { raw: string; state: BeatState; score: number } {
  const game = beatGameFor(rev, level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: BeatCheckpoint[] = [];
  let state = game.init(seed);
  while (!game.isOver(state)) {
    state = game.step(state, at.get(state.tick + 1) ?? null);
    if (state.tick % BEAT_CHECKPOINT_INTERVAL === 0) checkpoints.push(beatCheckpoint(state));
  }
  const score = game.score(state);
  return { raw: encodeBeatRun({ seed, claimedScore: score, events, endTick: state.tick, checkpoints }), state, score };
}

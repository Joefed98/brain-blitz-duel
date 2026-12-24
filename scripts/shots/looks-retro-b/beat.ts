import { beatArtGame } from "../../../src/lib/arcade/beat.renderer";
import { BEAT_FINISH_MS } from "../../../src/lib/arcade/beatSignal.renderer";
import { beatGameFor, type BeatState } from "../../../src/lib/arcade/beat";
import { BEAT_REV_SONG, SONG_TRACKS, songTrackIndex, type SongLevelName } from "../../../src/lib/arcade/beatSong";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { playEvents } from "../../beat-song-player";
import type { Scene } from "../looks-retro-b";

const SEED = 2;

/** The run's states from `back` ticks before each asked tick to it. */
function states(level: SongLevelName, events: ArcadeInputEvent[], until: number, back = 30): BeatState[] {
  const game = beatGameFor(BEAT_REV_SONG, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(SEED);
  const out: BeatState[] = [];
  while (s.tick < until) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick > until - back) out.push(s);
  }
  return out;
}
const play = (name: string, level: SongLevelName, events: ArcadeInputEvent[], until: number): Scene => {
  const run = states(level, events, until);
  const last = run.pop()!;
  return { name, warm: run.map((s) => (ctx, size) => beatArtGame.draw(ctx, s, size)), draw: (ctx, size) => beatArtGame.draw(ctx, last, size) };
};

export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const track = SONG_TRACKS[songTrackIndex(SEED)]!;
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const events = playEvents(SEED, level);
    out.push(play(`${level}-early`, level, events, 420), play(`${level}-choice`, level, events, track.forks[1]!.open + 6), play(`${level}-late`, level, events, 3300));
    const slack = playEvents(SEED, level, { skip: (i) => i % 3 === 1 });
    out.push(play(`${level}-miss`, level, slack, 1500));
  }
  const win = states("normal", playEvents(SEED, "normal"), 4500, 40);
  const lossNotes = states("normal", playEvents(SEED, "normal", { skip: (i) => i % 2 === 1 || i > 150 }), 4500, 40);
  const end = (name: string, run: BeatState[], outcome: NonNullable<Scene["end"]>["outcome"], length: number, times: number[]) => {
    const last = run.at(-1)!;
    const warm = run.slice(0, -1).map((s) => (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => beatArtGame.draw(ctx, s, size));
    const draw: Scene["draw"] = (ctx, size) => beatArtGame.draw(ctx, last, size);
    for (const ms of times) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  end("win", win, { result: "win" }, BEAT_FINISH_MS.win, [300, 900, 1500, 2100, 2700]);
  end("loss-notes", lossNotes, { result: "loss", cause: "notes" }, BEAT_FINISH_MS.loss.notes, [200, 800, 1500, 2300, 2900]);
  // The same run, its last hold taken as the one let go.
  end("loss-hold", lossNotes, { result: "loss", cause: "hold" }, BEAT_FINISH_MS.loss.hold, [400, 1000, 1700, 2400, 3100]);
  return out;
}

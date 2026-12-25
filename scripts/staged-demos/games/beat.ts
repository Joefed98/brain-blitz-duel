import { beatHitLineY, beatLaneXOf, type BeatState } from "../../../src/lib/arcade/beat";
import { songNotes } from "../../beat-song-player";
import { SONG_GOLD } from "../../../src/lib/arcade/beatSong";
import type { Play } from "../lib";

/** The first bars of Pixel Rush in one take: every note at its own tick, Advanced at the first choice. */
export default (async (d) => {
  const seed = d.puzzle.seed as number;
  const notes = songNotes(seed, "normal", [SONG_GOLD]);
  const LANES = 4;
  const END = 1004;
  const line = beatHitLineY((await d.state()) as BeatState);
  const at = (lane: number, dx = 0) => d.world(beatLaneXOf(lane, LANES) + dx, line);
  const acts = new Map<number, (() => Promise<void>)[]>();
  const on = (tick: number, act: () => Promise<void>) => acts.set(tick, [...(acts.get(tick) ?? []), act]);
  const tap = (tick: number, lane: number, lift: number) => {
    on(tick, async () => d.press(await at(lane)));
    on(tick + lift, () => d.release());
  };
  const rows = notes.ticks.map((tick, i) => ({ tick, lane: notes.lanes[i]!, hold: notes.holds[i]!, swipe: notes.swipes[i]! }));
  rows.forEach((n, i) => {
    if (n.tick >= END) return;
    // The second of two notes together goes to the same thumb, straight after the first.
    const late = i > 0 && rows[i - 1]!.tick === n.tick ? 4 : 0;
    const pair = rows[i + 1]?.tick === n.tick;
    const next = rows.find((o) => o.tick > n.tick)!.tick - n.tick;
    if (n.swipe) {
      on(n.tick - 3, async () => d.press(await at(n.lane)));
      for (const [k, dx] of [[-2, 10], [-1, 20], [0, 32], [2, 46], [4, 56], [6, 62]] as const) on(n.tick + k, async () => d.move(await at(n.lane, n.swipe * dx)));
      on(n.tick + 10, () => d.release());
    } else tap(n.tick + late, n.lane, n.hold ? n.hold : pair ? 2 : Math.min(9, next - late - 3));
  });
  // The first choice: the right half of the screen, on the card that lights.
  on(722, async () => d.press(await d.world(292, line)));
  on(736, () => d.release());

  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  const ticks = [...acts.keys()].sort((a, b) => a - b);
  let next = 0;
  const to = async (until: number) => {
    for (; next < ticks.length && ticks[next]! <= until; next++) {
      const t = ticks[next]!;
      await step(t - 1);
      for (const act of acts.get(t)!) await act();
      await step(t);
    }
    await step(until);
  };
  await d.clip("Tap as the note meets the line", async () => {
    // The first step catches the round up with the time the take-over took.
    await d.step();
    await to(157);
  });
  await d.clip("Flick the way the arrow points", () => to(291));
  await d.clip("Hold a long note to its end", () => to(470));
  await d.clip("Joined notes: tap twice", () => to(632));
  await d.clip("Right half: harder, pays more", () => to(END));
  const s = await d.state<BeatState>();
  if (s.judged.slice(0, 37).some((j) => j !== 1)) throw new Error(`a note went wrong: ${s.judged.slice(0, 40).join("")}`);
  d.log({ judged: s.judged.slice(0, 40).join(""), picks: s.song?.picks, tick: s.tick });
  if (s.song?.picks[0] !== SONG_GOLD) throw new Error("Advanced was not taken");
}) satisfies Play;

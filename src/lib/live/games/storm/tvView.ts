/** The Storm live as the room's TV shows it (docs/live/server-plan.md section 21): both arenas side by side, in the players' own colours. */
import { stormPartsSum, STORM_H, STORM_RUN_TICKS, STORM_W } from "@/lib/arcade/storm";
import { STORM_BG } from "@/lib/arcade/storm.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { StormLiveAction } from "./action";
import { drawStormLiveArena, goesOn } from "./arena.renderer";
import type { StormLiveState } from "./game";
import { marksOf, type StormMark } from "./match";
import { stormTvLine } from "./tv";
import { between } from "./view";

const LIT_TICKS = 45;

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  const eyes = [new StormLiveAction(null), new StormLiveAction(null)];
  let was: StormLiveState | null = null;
  let marks: StormMark[] = [];
  let read: TvGameRead = { points: [0, 0], clock: "", last: false, line: "", won: null };
  return {
    read(w) {
      const { a, over } = w as Watched<StormLiveState>;
      if (!was || a.tick < was.tick) marks = [];
      else if (a.tick > was.tick) marks = [...marks.filter((m) => a.tick - m.tick < 300), ...marksOf(was, a)];
      was = a;
      const points = a.seats.map((p) => stormPartsSum(p.run)) as [number, number];
      const left = Math.max(0, Math.ceil((STORM_RUN_TICKS - a.tick) / TICKS_PER_SECOND));
      const [p, q] = points;
      const struck = marks.filter((m) => m.kind === "struck" && a.tick - m.tick < LIT_TICKS).pop();
      read = {
        points, clock: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, last: left <= 10,
        line: over ? (p === q ? `Level at ${p}–${q}` : `${names[p > q ? 0 : 1]} wins ${Math.max(p, q)}–${Math.min(p, q)}`) : stormTvLine(a, points, marks, names),
        won: struck ? (struck.mine ? 1 : 0) : null,
      };
      return read;
    },
    draw(c, w, now, size) {
      const { a, b, share } = w as Watched<StormLiveState>;
      const k = size.height / STORM_H;
      const wide = STORM_W * k;
      const gap = (size.width - 2 * wide) / 3;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = STORM_BG;
      c.fillRect(0, 0, size.width, size.height);
      for (const seat of [0, 1] as const) {
        const [mine, theirs] = [between(a.seats[seat], b.seats[seat], share), between(a.seats[1 - seat]!, b.seats[1 - seat]!, share)];
        const frame = eyes[seat]!.frame({ mine, theirs, tick: a.tick }, now, { watches: false });
        c.save();
        c.translate(gap + seat * (wide + gap), 0);
        drawStormLiveArena(c, { ...frame, run: goesOn(frame.run, a.tick), other: null, floats: [] }, { width: wide, height: size.height }, [inks[seat], inks[1 - seat]!], false);
        c.strokeStyle = inks[seat];
        c.lineWidth = Math.max(2, 4 * k);
        c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, wide - c.lineWidth, size.height - c.lineWidth);
        c.restore();
      }
    },
  };
}

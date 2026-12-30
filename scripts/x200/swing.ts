/**
 * Grappler's room proof (the arcade rule). A room deal is the server's own generator (generateSwing) under a fixed seed;
 * every seeded item a state shows is listed by `schedule`. None of it depends on play (the pterodactyl itself is not
 * scheduled: it appears behind the hero at the ring `chaseFrom`, the same rule for everyone).
 * Changed 24 Dec 2026 (Joe's standing rule): rooms deal swingRev 22, the race through the jungle with the bigger Captain
 * (docs/arcade-standard/swing.md; swingRev 19's ladder before it), so the room proof follows the live deal: the rings
 * (each sliding one at its home), their challenges and the platform each section starts from, the platforms, the sliding
 * rings' rails, the rocks and trunks, the shortcuts, the start and the line.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { withDealOptions } from "../../src/lib/duel/dealEra";
import { generateSwing } from "../../src/lib/duel/arcade.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { swingGameFor } from "../../src/lib/arcade/swing";
import { SWING_REV_HERO, type SwingRaceState } from "../../src/lib/arcade/swingRace";
import { bot, randomBot } from "../arcade-skill-bands/bots/swing";
import { Human } from "../arcade-skill-bands/human";
import type { RoomDeal, RoomStyle, X200Room } from "./room";

/**
 * A group of items read from one of the state's arrays, cached by that array (the sim copies an array whenever it
 * changes one, so a changed item is read afresh and compared; an unchanged array is the same items).
 */
const CACHE = new WeakMap<object, Record<string, unknown>>();
function group<T>(arr: readonly T[] | undefined, name: string, read: (x: T) => unknown): Record<string, unknown> {
  if (!arr) return {};
  let out = CACHE.get(arr);
  if (!out) {
    const made: Record<string, unknown> = {};
    arr.forEach((x, i) => (made[name + i] = read(x)));
    CACHE.set(arr, (out = made));
  }
  return out;
}
/** One item for a whole array: its length and an FNV-style hash of every number each element is read as. */
function whole<T>(arr: readonly T[] | undefined, name: string, read: (x: T, i: number) => number[]): Record<string, unknown> {
  if (!arr) return {};
  let out = CACHE.get(arr);
  if (!out) {
    let h = 0x811c9dc5;
    arr.forEach((x, i) => {
      for (const v of read(x, i)) h = Math.imul(h ^ (v | 0), 16777619);
    });
    CACHE.set(arr, (out = { [name]: `${arr.length}:${(h >>> 0).toString(16)}` }));
  }
  return out;
}

export const x200Room: X200Room = {
  type: "swing",
  rev: SWING_REV_HERO,
  deals: 6,
  deal(n: number): RoomDeal {
    const puzzle = withSeededRandom(0x5917 + n * 7919, () => withDealOptions({ pins: ["actionPreFeel"] }, () => generateSwing()));
    if (puzzle.swingRev !== SWING_REV_HERO) throw new Error(`room deal ${n}: swingRev ${puzzle.swingRev}, not ${SWING_REV_HERO}`);
    return { seed: puzzle.seed, game: swingGameFor(puzzle.swingRev) };
  },
  play(deal: RoomDeal, style: RoomStyle) {
    if (style === "idle") return { events: [] };
    const human = new Human("swing", deal.seed, style === "random" ? "weak" : style);
    const ctx = { game: deal.game, seed: deal.seed, rev: SWING_REV_HERO, human };
    return style === "random" ? randomBot(ctx) : bot(ctx);
  },
  schedule(state: SwingRaceState) {
    const race = state.race;
    return {
      ...group(state.ledges, "ledge", (l) => [l.x, l.top, l.half, l.kind, l.section]),
      // The sliding rings' rails (ring, home, half-length, period, phase).
      ...group(state.sliders, "slider", (sl) => [sl.i, sl.x, sl.amp, sl.period, sl.off]),
      ...group(race.blocks, "block", (b) => [b.x0, b.x1, b.y0, b.y1]),
      ...group(race.kinds, "kind", (k) => k),
      ...group(race.from, "from", (f) => f),
      ...group(race.low, "low", (r) => r),
      // The rings (each sliding one at its home), one fingerprint.
      ...whole(state.anchors, "rings", (a, i) => [state.sliders?.find((sl) => sl.i === i)?.x ?? a.x, a.y]),
      course: [race.level, race.startX, race.finishX, race.body, state.chaseFrom],
    };
  },
  opportunities(state: SwingRaceState) {
    return {
      rings: state.anchors.length,
      ledges: (state.ledges ?? []).length,
      sliders: (state.sliders ?? []).length,
      blocks: state.race.blocks.length,
      shortcuts: state.race.low.length,
    };
  },
};

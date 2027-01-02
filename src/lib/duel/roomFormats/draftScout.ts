/**
 * The draft's scouting (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): what each player averages at each game in the draft,
 * so a ban or a pick is a decision about the people in the room. The server works it out once as the room starts
 * (room_draft_scout) and stores it with the draft, so every phone and the TV read the same figures.
 *
 * A figure is the average of a player's last ten scores at that game in rooms, at the level this room deals, over the last 90
 * days, and only from three scores up: as with Mastery, nobody is ever shown another player's single score. Without enough to
 * go on there is no figure, and the screens say so rather than guess.
 */
import type { PuzzleType } from "../types";

/** By seat: one entry a game, in the dealt order; null without enough scores to say. */
export type DraftScout = Record<string, (number | null)[]>;

/** Scores needed before a figure is shown. */
export const SCOUT_MIN_SCORES = 3;

const figure = (scout: DraftScout | undefined, slot: number, i: number): number | null => {
  const v = scout?.[String(slot)]?.[i];
  return typeof v === "number" ? v : null;
};

/** A seat's figure at a game, or null. */
export function scoutAt(games: readonly PuzzleType[], scout: DraftScout | undefined, slot: number, game: PuzzleType): number | null {
  return figure(scout, slot, games.indexOf(game));
}

export interface ScoutEdge {
  game: PuzzleType;
  /** How far ahead (+) or behind (−) `a` is of `b`. */
  by: number;
}

/** Two players, the signed line: where `a` is furthest ahead and furthest behind, two games each at most. */
export function scoutEdges(games: readonly PuzzleType[], scout: DraftScout | undefined, a: number, b: number): { ahead: ScoutEdge[]; behind: ScoutEdge[] } {
  const all = games.flatMap((game, i) => {
    const [x, y] = [figure(scout, a, i), figure(scout, b, i)];
    return x === null || y === null || x === y ? [] : [{ game, by: x - y }];
  });
  return {
    ahead: all.filter((e) => e.by > 0).sort((p, q) => q.by - p.by).slice(0, 2),
    behind: all.filter((e) => e.by < 0).sort((p, q) => p.by - q.by).slice(0, 2),
  };
}

export interface ScoutBest {
  slot: number;
  average: number;
}

/** The player to beat at a game among `slots` (level figures: the lower seat), or null when nobody has a figure. */
export function scoutBest(games: readonly PuzzleType[], scout: DraftScout | undefined, game: PuzzleType, slots: readonly number[]): ScoutBest | null {
  const i = games.indexOf(game);
  let best: ScoutBest | null = null;
  for (const slot of [...slots].sort((x, y) => x - y)) {
    const average = figure(scout, slot, i);
    if (average !== null && (!best || average > best.average)) best = { slot, average };
  }
  return best;
}

/** The strongest figures among `slots` over the games still open, one a player, best first. */
export function scoutWatch(games: readonly PuzzleType[], open: readonly PuzzleType[], scout: DraftScout | undefined, slots: readonly number[], most = 2): (ScoutBest & { game: PuzzleType })[] {
  const rows = slots.flatMap((slot) => {
    const own = open.flatMap((game) => {
      const average = scoutAt(games, scout, slot, game);
      return average === null ? [] : [{ slot, game, average }];
    });
    return own.sort((a, b) => b.average - a.average).slice(0, 1);
  });
  return rows.sort((a, b) => b.average - a.average || a.slot - b.slot).slice(0, most);
}

/**
 * The interval's awards (docs/live/tv-show.md): who started fastest, who climbed most, and the closest call of the rounds played
 * so far. Each is read from the stored results, never invented: an evening with no climb has its biggest round in that place. Pure.
 */
import { roundWinnerSlot, runnerUpScore } from "@/lib/replay/pick";
import type { DuelPlayerRow, PuzzleType, RoundResultRow } from "@/lib/duel/types";
import type { Award } from "./interval";

/** A climb of one place is nothing to give an award for. */
const CLIMB_LEAST = 2;

/**
 * `places`: everybody's place after each round so far, by slot. Where several have the same claim it is the earliest's, so the
 * server always says the same. An award whose player already has one goes to them all the same: it is theirs.
 */
export function awardsOf(types: readonly PuzzleType[], players: readonly DuelPlayerRow[], results: readonly RoundResultRow[], places: readonly ReadonlyMap<number, number>[]): Award[] {
  const rounds = types.map((type, i) => {
    const round = i + 1;
    const slot = roundWinnerSlot([...players], [...results], round);
    const points = slot === null ? 0 : (results.find((r) => r.round_number === round && r.player_slot === slot)?.score ?? 0);
    const scored = results.filter((r) => r.round_number === round && r.score > 0);
    const second = slot === null ? 0 : runnerUpScore([...results], round, slot);
    return { round, type, slot, points, gap: scored.length > 1 ? points - second : null, other: scored.find((r) => r.player_slot !== slot && r.score === second)?.player_slot };
  });
  const out: Award[] = [];
  const first = rounds[0];
  if (first?.slot != null) out.push({ kind: "start", slot: first.slot, round: 1, type: first.type, points: first.points });
  let climb: Award | null = null;
  for (let i = 1; i < places.length; i++)
    for (const [slot, to] of places[i]!) {
      const from = places[i - 1]!.get(slot) ?? to;
      if (from - to >= CLIMB_LEAST && from - to > (climb ? climb.from! - climb.to! : 0)) climb = { kind: "climb", slot, round: i + 1, type: types[i]!, from, to };
    }
  // Not the first round again, which has its award already, unless nobody did better.
  const best = rounds.reduce<(typeof rounds)[number] | null>((a, r) => (r.slot !== null && r.round > 1 && r.points > (a?.points ?? 0) ? r : a), null);
  if (climb) out.push(climb);
  else if (best?.slot != null) out.push({ kind: "round", slot: best.slot, round: best.round, type: best.type, points: best.points });
  const close = rounds.reduce<(typeof rounds)[number] | null>((a, r) => (r.slot !== null && r.gap !== null && r.gap >= 0 && r.gap < (a?.gap ?? Infinity) ? r : a), null);
  if (close?.slot != null && close.other !== undefined) out.push({ kind: "close", slot: close.slot, round: close.round, type: close.type, points: close.gap!, other: close.other });
  return out;
}

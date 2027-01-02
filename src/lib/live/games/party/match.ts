/** A stored whole-room match, read back for its result and its replay. */
import { crowdTick, decodeCrowdRecord, replayCrowdRecord, type CrowdGame, type CrowdSetup } from "../../crowd/game";
import { RecordOpenings } from "../../match/secrets";
import { partyScore, type PartyState, type PartyTuning } from "./party";

export interface PartyMatch<C> {
  states: PartyState<C>[];
  end: number;
  seats: number[];
  points: readonly number[];
  places: readonly number[];
  /** By seat; 0 for one nobody played. */
  scores: number[];
  /** What each seat won in each deal: points, 0 for nothing, null for one it was not in. */
  deals: (number | null)[][];
}
export function partyMatchOf<C>(game: CrowdGame<PartyState<C>> & { tuning: PartyTuning }, seed: number, setup: CrowdSetup, raw: string): PartyMatch<C> {
  const { result } = replayCrowdRecord(game, seed, setup, raw);
  const record = decodeCrowdRecord(raw, game.runTicks);
  const logs = record.logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const openings = new RecordOpenings(game.secrets, record.opened);
  let s = game.init(seed, setup);
  const states = [s];
  const deals: PartyMatch<C>["deals"] = s.players.map(() => game.tuning.times.map(() => null));
  while (s.tick < record.endTick && !game.isOver(s)) {
    s = crowdTick(game, s, (seat, t) => logs[seat]!.get(t) ?? null, record.moves, openings.after(s));
    states.push(s);
    if (s.tick < s.from) continue;
    for (const [seat, p] of s.players.entries()) if (p?.here) deals[seat]![s.n] = s.takes.find((t) => t.seats.includes(seat))?.points ?? 0;
  }
  const { seats, points, places } = result;
  return { states, end: record.endTick, seats, points, places, scores: points.map((_, seat) => (seats.includes(seat) ? partyScore(points, seats, seat, game.tuning.par) : 0)), deals };
}

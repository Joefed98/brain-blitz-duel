/** A whole-room match a second and a half into its first deal, for the picture before a round. */
import { crowdTick, type CrowdGame, type CrowdMove } from "../../crowd/game";
import type { PartyState } from "./party";

export function partyStart<C>(game: CrowdGame<PartyState<C>>, players = 6, seed = 12): PartyState<C> {
  const moves = Array.from({ length: players }, (_, seat): CrowdMove => [1, seat, 1]);
  let s = game.init(seed, { level: "normal", deal: [] });
  while (s.tick < 120) s = crowdTick(game, s, () => null, moves);
  return s;
}

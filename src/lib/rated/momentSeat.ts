/** A rated player as the match moments draw them (components/moments/stage): their own card, their tier on it, and their colour. */
import type { MomentSeat } from "@/components/moments/stage/pieces";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { emblemRender } from "@/design/art/rewardArt";
import type { TierId } from "@/lib/data/ratings";

import type { RatedMatch, RatedPlayer } from "./backend";
import { PLACEMENT_MATCHES, ratingText } from "./tierDisplay";

export function ratedSeat(slot: number, p: RatedPlayer, tier: TierId | null = p.rank?.tier ?? null): MomentSeat {
  const colour = p.look.avatar?.colour ?? 0;
  const card: MomentSeat["card"] = p.deleted
    ? { kind: "hidden", name: p.username }
    : p.guest
      ? { kind: "guest", name: p.username, guestColour: colour }
      : { kind: "card", name: p.username, look: p.look, playerNumber: p.playerNumber, title: p.title, rank: tier ? { tier } : null, pins: p.badges };
  return { slot, name: p.username, card, c: (PLAYER_COLOURS[colour] ?? PLAYER_COLOURS[0]!).hex };
}

/** A seat's card before the room's own cards have come: the one the match was found with. */
export const cardWhileComing = (m: RatedMatch, slot: number, mine: boolean): MomentSeat["card"] => ratedSeat(slot, mine ? m.me : m.them).card;

/** Under "Opponent found": a recorded run's own label, the placement match, or both ranks and ratings. */
export function foundLine(m: RatedMatch): string | null {
  if (m.source.kind === "recorded") return m.source.label;
  if (m.placement) return `Placement match ${m.placement} of ${PLACEMENT_MATCHES}`;
  const rank = (p: RatedPlayer) => (p.rank ? `${p.rank.label} ${ratingText(p.rank.rating)}` : null);
  const [me, them] = [rank(m.me), rank(m.them)];
  return me && them ? `${me} v ${them}` : (me ?? them);
}

export const tierEmblem = (tier: TierId): string => emblemRender(tier === "top500" ? "top500-large" : tier)!;

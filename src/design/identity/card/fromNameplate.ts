/**
 * A row's nameplate player (nameplate.ts: a card, a plain guest, a hidden player) as stage 6's card player, so rooms
 * draw the chip, disc, mini and full card from the data they already read (one batched read, useRoomCards). Stage 6,
 * PR 7. A seat card carries the tier but not the rating, so the pill reads "Tier n" alone there.
 */
import { titleName } from "@/lib/badges/catalogue";

import { nameplateLook, type NameplatePlayer } from "../nameplate";
import type { CardPlayer } from "./PlayerCards";

export function cardPlayerFromNameplate(p: NameplatePlayer): CardPlayer {
  if (p.kind === "hidden") return { kind: "hidden", name: p.deleted ? "Deleted player" : "Hidden player" };
  if (p.kind === "plain") return { kind: "guest", name: p.name, guestColour: p.colour ?? 0, guestIcon: p.icon ?? null };
  return {
    kind: "card",
    name: p.name,
    look: nameplateLook(p.card),
    playerNumber: p.playerNumber ?? null,
    title: titleName(p.card.title),
    signature: null,
    rank: p.tier ? { tier: p.tier } : null,
    pins: p.card.badges,
  };
}

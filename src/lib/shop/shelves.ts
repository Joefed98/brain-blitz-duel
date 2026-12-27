/**
 * The Shop's shelves (stage 10 PR 10.8, 5 Dec 2026; docs/stage10-tab-pages/README.md item 5 and question 21). Pure:
 * shared by the server (which decides what is on sale) and the phone (which draws it).
 *
 * Question 21 (Joe, 3 Dec 2026): every shelf item is buyable any day for the beta. Today stays the featured four and
 * the set its week. "On sale" is a shop item that is sellable (dailyShop.ts `sellable`: from the shop, priced, not
 * withdrawn or restored since) and not for a retired game (retiredLooks.ts). Every such item sits on exactly one kind
 * shelf; the Legendary shelf repeats the Legendaries at the top.
 *
 * Try-on: the kinds that show on a player's own card (card art, frame, name colour, the avatar's finish, accessory and
 * special edition) are drawn on it; every other kind (celebrations, reactions, card backs, tile styles, game skins)
 * is shown as its own picture, large.
 */
import type { ShopRarity } from "./dailyShop";

export interface ShelfDef {
  id: string;
  title: string;
  /** Catalogue kinds on this shelf. */
  kinds: readonly string[];
}

/** The kind shelves in the front's order (the gallery's six, after the Joulz cast's). */
export const SHELVES: readonly ShelfDef[] = [
  { id: "characters", title: "Characters", kinds: ["character"] },
  { id: "card-art", title: "Card art", kinds: ["card-art"] },
  { id: "frames", title: "Frames and name colours", kinds: ["frame", "name-colour"] },
  { id: "finishes", title: "Avatar finishes", kinds: ["avatar-finish", "avatar-accessory", "avatar-special-edition"] },
  { id: "moments", title: "Celebrations and reactions", kinds: ["celebration", "reaction"] },
  { id: "backs", title: "Card backs and tile styles", kinds: ["card-back", "tile-style"] },
  { id: "skins", title: "Game skins", kinds: ["game-skin", "world-theme"] },
];

/** A shop item of a kind no shelf names goes here, so every item on sale is on a shelf. */
export const MORE_SHELF: ShelfDef = { id: "more", title: "More", kinds: [] };

const RARITY_ORDER: Readonly<Record<ShopRarity, number>> = { legendary: 0, elite: 1, epic: 2 };

interface Shelvable {
  id: string;
  name: string;
  kind: string;
  rarity: ShopRarity;
}

/** Legendary first, then Elite, then Epic; then by name (a fixed order on every phone). */
export function shelfOrder<T extends Shelvable>(a: T, b: T): number {
  return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity] || a.name.localeCompare(b.name, "en-GB") || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** The shelf an item of this kind sits on. */
export function shelfFor(kind: string): ShelfDef {
  return SHELVES.find((s) => s.kinds.includes(kind)) ?? MORE_SHELF;
}

/** The kind shelves, each item on exactly one, empty shelves left out. */
export function shelvesOf<T extends Shelvable>(items: readonly T[]): { id: string; title: string; items: T[] }[] {
  const out: { id: string; title: string; items: T[] }[] = [];
  for (const shelf of [...SHELVES, MORE_SHELF]) {
    const on = items.filter((i) => shelfFor(i.kind).id === shelf.id).sort(shelfOrder);
    if (on.length) out.push({ id: shelf.id, title: shelf.title, items: on });
  }
  return out;
}

/** The Legendary shelf: every Legendary on sale, by name. */
export function legendaryOf<T extends Shelvable>(items: readonly T[]): T[] {
  return items.filter((i) => i.rarity === "legendary").sort(shelfOrder);
}

/**
 * The themed sets shown on the front: every set in the schedule whose items are all on sale, apart from this week's
 * (shown at the top). Each is sold as a set only in its own week; its items are on sale one by one any day.
 */
export function themedSets<B extends { id: string; items: readonly string[] }>(schedule: readonly B[], onSale: ReadonlySet<string>, weekSet: string | null): B[] {
  return schedule.filter((b) => b.id !== weekSet && b.items.length > 0 && b.items.every((id) => onSale.has(id)));
}

/** Kinds drawn on the player's own card in try-on. */
export const CARD_KINDS: readonly string[] = ["card-art", "frame", "name-colour", "avatar-finish", "avatar-accessory", "avatar-special-edition"];

export function onCard(kind: string): boolean {
  return CARD_KINDS.includes(kind);
}

/**
 * A card look wearing the given items (a later item of the same kind wins). The avatar (Captain Joulz in the player's
 * colour when they have none) takes the finish, accessory or special edition.
 */
export function wearing<L extends { cardArt: string | null; frame: string | null; nameColour: string | null; avatar: ({ id: string; colour: number; gem: string | null } & { finish?: string | null; accessory?: string | null; special?: string | null }) | null }>(
  look: L,
  items: readonly { id: string; kind: string }[],
  colour: number,
): L {
  let out: L = { ...look };
  for (const item of items) {
    if (item.kind === "card-art") out = { ...out, cardArt: item.id };
    else if (item.kind === "frame") out = { ...out, frame: item.id };
    else if (item.kind === "name-colour") out = { ...out, nameColour: item.id };
    else if (item.kind === "avatar-finish" || item.kind === "avatar-accessory" || item.kind === "avatar-special-edition") {
      const base = out.avatar ?? { id: "captain-joulz", colour, gem: null };
      const key = item.kind === "avatar-finish" ? "finish" : item.kind === "avatar-accessory" ? "accessory" : "special";
      out = { ...out, avatar: { ...base, [key]: item.id } };
    }
  }
  return out;
}

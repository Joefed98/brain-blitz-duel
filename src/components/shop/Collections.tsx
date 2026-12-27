import { SectionHeader, Icon } from "@/design/components";
import type { ShopView } from "@/lib/shop/types";

import { KitArt } from "./KitArt";
import { Heart, ShopArt } from "./ShopArt";

/**
 * The Shop's collections (the platform Final, 24 Dec 2026): a row for each way into everything on sale, below today's
 * four. Each row leads with a picture of something in it and says how many it holds; a tap opens it in the page
 * (ShopFront's view). A row with nothing behind it isn't drawn, except Favourites and Get coins.
 */
export type ShopCollection = "legendary" | "characters" | "sets" | "cards" | "finishes" | "skins" | "favourites" | "coins";

/** The kind shelves (src/lib/shop/shelves.ts) each collection holds. */
export const COLLECTION_SHELVES: Readonly<Partial<Record<ShopCollection, readonly string[]>>> = {
  characters: ["characters"],
  cards: ["card-art", "frames"],
  finishes: ["finishes", "moments"],
  skins: ["skins", "backs", "more"],
};

export const COLLECTION_TITLES: Readonly<Record<ShopCollection, string>> = {
  legendary: "Legendary",
  characters: "Characters",
  sets: "Themed sets",
  cards: "Card art, frames and names",
  finishes: "Finishes and celebrations",
  skins: "Skins, tiles and card backs",
  favourites: "Favourites",
  coins: "Get coins",
};

/** The item whose picture stands for a collection while it is on sale; else the collection's first. */
const FACE: Readonly<Partial<Record<ShopCollection, string>>> = {
  legendary: "frame.diamond",
  characters: "character.bank",
  cards: "card-art.royal",
  finishes: "celebration.gold-rush",
  skins: "game-skin.cue-ball.galaxy-set",
};

const ORDER: readonly ShopCollection[] = ["legendary", "characters", "sets", "cards", "finishes", "skins", "favourites", "coins"];

/** What a collection holds: how many, and the item whose picture stands for it. */
function contents(view: ShopView, id: ShopCollection): { line: string; count: number; picture: string | null } {
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  if (id === "coins") return { line: "See packs and prices", count: 1, picture: null };
  if (id === "favourites") return { line: view.wishlist.length ? count(view.wishlist.length, "item") : "Tap a heart to keep an item here", count: 1, picture: null };
  if (id === "sets") return { line: count(view.sets?.length ?? 0, "set"), count: view.sets?.length ?? 0, picture: view.sets?.[0]?.items[0]?.id ?? null };
  const items = id === "legendary" ? (view.legendary ?? []) : (view.shelves ?? []).filter((s) => COLLECTION_SHELVES[id]?.includes(s.id)).flatMap((s) => s.items);
  return { line: count(items.length, "item"), count: items.length, picture: (items.find((i) => i.id === FACE[id]) ?? items[0])?.id ?? null };
}

export function Collections({ view, onOpen }: { view: ShopView; onOpen: (id: ShopCollection) => void }) {
  const rows = ORDER.map((id) => ({ id, ...contents(view, id) })).filter((r) => r.count > 0);
  return (
    <section className="shop-section" aria-labelledby="shop-collections-title" data-shop-collections>
      <SectionHeader id="shop-collections-title" title="Collections" />
      <ul className="shop-rows jz-panel">
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" className="shop-row press" onClick={() => onOpen(r.id)} data-shop-collection={r.id}>
              <span className="shop-row-art" data-kind={r.id} aria-hidden="true">
                {r.picture ? <ShopArt id={r.picture} /> : r.id === "favourites" ? <Heart on /> : <KitArt name="coin" size={34} />}
              </span>
              <span className="shop-row-text">
                <span className="shop-row-name">{COLLECTION_TITLES[r.id]}</span>
                <span className="shop-row-line">{r.line}</span>
              </span>
              <Icon name="chevron-right" size={20} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

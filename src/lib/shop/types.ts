/**
 * What the shop's server functions answer (wave 2, session D1). Shared by the phone and the server; types only, plus
 * the item labels.
 */
import type { PackId } from "./packs";
import { CAST_GAMES } from "@/lib/arcade/cast/cast";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { ShopRarity } from "./dailyShop";

export interface ShopCard {
  id: string;
  name: string;
  /** "Card art", "Top Bins skin"… */
  label: string;
  /** The catalogue kind ("frame", "game-skin"…): its shelf and whether try-on draws it on the card (stage 10 PR 10.8). */
  kind?: string;
  rarity: ShopRarity;
  /** Coins, full price. */
  price: number;
  animated: boolean;
  owned: boolean;
  wished: boolean;
}

export interface ShopBundleView {
  id: string;
  name: string;
  blurb: string;
  size: "small" | "medium" | "large";
  weekStart: string;
  items: ShopCard[];
  /** What this player pays (the unowned part, the same share off); null when they own every item. */
  price: number | null;
  /** The separate prices of what they'd get. */
  full: number;
}

export interface ShopView {
  open: true;
  day: string;
  balance: number;
  tester: boolean;
  /** Coin packs: allowed for this account (18+ on the web). */
  packsAllowed: boolean;
  today: ShopCard[];
  bundle: ShopBundleView | null;
  /** Every wishlisted item id (shop items only). */
  wishlist: string[];
  /**
   * Stage 10 PR 10.8 (question 21, Joe, 3 Dec 2026): every item on sale, any day, on its kind's shelf (shelves.ts);
   * the Legendaries again at the top; the themed sets whose every item is on sale (each sold as a set in its own week).
   * Absent from an older server's answer: the front then draws Today and the set alone.
   */
  shelves?: ShopShelf[];
  legendary?: ShopCard[];
  sets?: ShopSetView[];
}

export interface ShopShelf {
  id: string;
  title: string;
  items: ShopCard[];
}

/** A themed set from another week: its items (each on sale on its own) and what it costs in its own week. */
export interface ShopSetView {
  id: string;
  name: string;
  blurb: string;
  items: ShopCard[];
  /** The set's price in its own week. */
  price: number;
  /** The items' separate prices together. */
  full: number;
}

export type ShopClosed = { open: false; reason: "guest" | "not_tester" | "busy" };

export type BuyRefusal =
  | "guest"
  | "not_tester"
  | "not_today"
  | "not_for_sale"
  | "owned"
  | "insufficient"
  | "busy"
  | "under_age"
  | "bad_request"
  | "error";

export type BuyResult =
  | { ok: true; status: "purchased" | "duplicate" | "credited"; balance: number | null }
  | { ok: false; reason: BuyRefusal; message: string; balance?: number | null };

export interface ShopStatus {
  /** Whether this account sees the shop (a tester, or the switch on for everyone). */
  open: boolean;
  tester: boolean;
  /** Wishlisted items back in the shop today (today's four or this week's bundle), not owned. */
  back: { id: string; name: string }[];
  day: string | null;
}

export type { PackId };

const KIND_LABELS: Readonly<Record<string, string>> = {
  "card-art": "Card art",
  "card-back": "Card back",
  frame: "Frame",
  "name-colour": "Name colour",
  "avatar-finish": "Avatar finish",
  "avatar-accessory": "Avatar accessory",
  "avatar-special-edition": "Avatar",
  reaction: "Reaction pack",
  celebration: "Celebration",
  character: "Character",
  "tile-style": "Tile style",
  "world-theme": "World theme",
};

/** "Card art", "Top Bins skin", "Card art, animated". */
export function itemLabel(item: { kind: string; game: string | null; animated: boolean }): string {
  const base = item.kind === "game-skin" ? `${item.game ?? "Game"} skin` : (KIND_LABELS[item.kind] ?? "Item");
  return item.animated ? `${base}, animated` : base;
}

/**
 * Where a kind shows, said before any buy when it is not everywhere its name suggests (Joe, 25 Dec 2026): card backs only
 * on Summit's face-down cards (Five Hands draws none for now), and world themes only in the games' 2D view until their
 * 3D art exists. Take a line out when that changes.
 */
const KIND_SHOWS_IN: Readonly<Record<string, string>> = {
  "card-back": `Shows in ${gameDisplayName("tripeaks")}.`,
  "world-theme": "Shows in the 2D game, not yet in 3D.",
  character: `Play as this character in ${Object.keys(CAST_GAMES).length} games. Every character plays exactly the same.`,
};
export const showsInLine = (kind: string | null | undefined): string | null => (kind && KIND_SHOWS_IN[kind]) || null;

export const BUY_MESSAGES: Readonly<Record<BuyRefusal, string>> = {
  guest: "Make an account to buy items.",
  not_tester: "The shop isn’t open yet.",
  not_today: "That item isn’t in the shop today.",
  not_for_sale: "That item isn’t on sale.",
  owned: "You already own that.",
  insufficient: "Not enough coins.",
  busy: "That’s a lot of taps. Give it a minute.",
  under_age: "Coin packs are for players 18 and over.",
  bad_request: "Something went wrong. Try again.",
  error: "Something went wrong. Try again.",
};

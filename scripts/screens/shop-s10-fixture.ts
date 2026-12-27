/**
 * The bulked-out Shop's stand-in (stage 10 PR 10.8, 5 Dec 2026): the view getShopFn answers, built from the real
 * catalogue the way the server builds it (src/lib/shop/shop.server.ts `shopViewFor`). On sale: the catalogue's shop
 * items less those the cosmetics review withdrew and not restored since (read from the migrations that withdraw and
 * restore them) and less a retired game's skins (retiredLooks.ts). Each lands on its kind's shelf (shelves.ts); the
 * week's set is City Lights (the gallery's); the themed sets are every other set whose items are all on sale.
 *
 * `slots`: the player's equipped look (A1's loadout slots), so try-on draws their own card.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { forRetiredGame } from "../../src/lib/economy/retiredLooks";
import { catalogueItems } from "../catalogue-files";
import { GAME_TYPE_BY_NAME } from "../../src/lib/economy/slots";
import { BUNDLES } from "../../src/lib/shop/bundles";
import { legendaryOf, shelvesOf, themedSets } from "../../src/lib/shop/shelves";
import { itemLabel, type ShopCard, type ShopSetView, type ShopView } from "../../src/lib/shop/types";
import { SHOP_ACCOUNT } from "../shop-fixture";

type Raw = { id: string; name: string; kind: string; game: string | null; rarity: string | null; source: string; shop_price_coins: number | null; animated: boolean };

// Every catalogue file: wave 6 is the Joulz cast (27 Dec 2026), so the Characters shelf is drawn as it is on sale.
const RAW: Raw[] = catalogueItems<Raw>();

/** Withdrawn by the cosmetics review and not restored since, as the migrations leave the catalogue. */
function withdrawn(): Set<string> {
  const out = new Set<string>();
  const dir = "supabase/migrations";
  for (const file of readdirSync(dir).sort()) {
    const body = readFileSync(join(dir, file), "utf8")
      .split("\n")
      .filter((l) => !/^\s*--/.test(l))
      .join("\n");
    const review = /SET withdrawn_at = now\(\), withdrawn_note = 'cosmetics review[\s\S]*?FROM \(VALUES([\s\S]*?)\)\s*AS/.exec(body);
    if (review) for (const m of review[1]!.matchAll(/\('([^']+)'\)/g)) out.add(m[1]!);
    for (const m of body.matchAll(/withdraw_item\('([^']+)'/g)) out.add(m[1]!);
    for (const m of body.matchAll(/restore_item\('([^']+)'/g)) out.delete(m[1]!);
  }
  return out;
}

const WITHDRAWN = withdrawn();
const ON_SALE: Raw[] = RAW.filter(
  (i) =>
    i.source === "shop" &&
    i.shop_price_coins !== null &&
    !WITHDRAWN.has(i.id) &&
    !forRetiredGame({ gameType: i.game ? (GAME_TYPE_BY_NAME as Record<string, string>)[i.game] ?? null : null }),
);

export interface ShopS10Options {
  owned?: readonly string[];
  wished?: readonly string[];
  balance?: number;
  /** The week's set ("city-lights" by default), or null for a week with none. */
  week?: string | null;
  /** The player's equipped card (A1's loadout slots). */
  slots?: Record<string, string>;
}

/** The ids on sale (the server's shelfItems), for checks. */
export const ON_SALE_IDS: readonly string[] = ON_SALE.map((i) => i.id);

export function shopS10Fixture(opts: ShopS10Options = {}) {
  const owned = new Set(opts.owned ?? []);
  const wished = new Set(opts.wished ?? []);
  const card = (id: string): ShopCard => {
    const raw = ON_SALE.find((i) => i.id === id);
    if (!raw) throw new Error(`shop-s10-fixture: ${id} is not on sale`);
    return {
      id,
      name: raw.name,
      label: itemLabel(raw),
      kind: raw.kind,
      rarity: (raw.rarity ?? "Epic").toLowerCase() as ShopCard["rarity"],
      price: raw.shop_price_coins!,
      animated: raw.animated,
      owned: owned.has(id),
      wished: wished.has(id),
    };
  };
  const all = ON_SALE.map((i) => card(i.id));
  const weekId = opts.week === undefined ? "city-lights" : opts.week;
  const def = weekId ? BUNDLES.find((b) => b.id === weekId) ?? null : null;
  const bundleItems = def ? def.items.map(card) : [];
  const unowned = bundleItems.filter((i) => !i.owned);
  const fullAll = bundleItems.reduce((a, b) => a + b.price, 0);
  const fullLeft = unowned.reduce((a, b) => a + b.price, 0);
  const price = !def || !unowned.length ? null : unowned.length === bundleItems.length ? def.price : Math.max(10, Math.floor((def.price * fullLeft) / fullAll / 10) * 10);
  const onSale = new Set(all.map((c) => c.id));
  const sets: ShopSetView[] = themedSets(BUNDLES, onSale, def?.id ?? null).map((b) => ({
    id: b.id,
    name: b.name,
    blurb: b.blurb,
    items: b.items.map(card),
    price: b.price,
    full: b.items.reduce((sum, id) => sum + card(id).price, 0),
  }));
  const view: ShopView = {
    open: true,
    day: "2026-12-05",
    balance: opts.balance ?? 3240,
    tester: true,
    packsAllowed: true,
    // Today's four (the gallery's).
    today: ["frame.obsidian", "card-back.holo-foil", "name-colour.gold-leaf", "game-skin.apex.molten-gold"].map(card),
    bundle: def
      ? { id: def.id, name: def.name, blurb: def.blurb, size: def.size, weekStart: "2026-11-30", items: bundleItems, price, full: price === null ? fullAll : fullLeft }
      : null,
    wishlist: [...wished],
    shelves: shelvesOf(all.map((c) => ({ ...c, kind: c.kind ?? "" }))),
    legendary: legendaryOf(all.map((c) => ({ ...c, kind: c.kind ?? "" }))),
    sets,
  };
  return { account: SHOP_ACCOUNT, view, ...(opts.slots ? { slots: opts.slots } : {}) };
}

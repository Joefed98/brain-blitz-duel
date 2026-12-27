/**
 * Stage 10 PR 10.8 (5 Dec 2026): the Shop bulked out. The front (this week's set with every item shown and its
 * struck-through total, Today's four, the Legendary shelf, a shelf per kind holding every item on sale, the themed
 * sets), try-on on the player's own card (a frame), try-on of an item that doesn't show on a card (a game skin, its
 * picture large), the set's sheet ("Try the set on"), a themed set from another week, and a player with some items
 * owned and too few coins; dark and light, at every size and the sideways tablet. The /shop route as the app draws it
 * (harness mode "shop"), the view from scripts/screens/shop-s10-fixture.ts. Drawn by theme-check and no-wrap-check
 * after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { ALL_SIZES, NAV_SIZES, type ThemeScreen } from "../theme-screens";
import { shopS10Fixture } from "./shop-s10-fixture";

const SLOTS = { "card-art": "card-art.galaxy", frame: "frame.gold" };

async function openSheet(page: Page, selector: string, all = false) {
  if (all) await page.locator("[data-shop-browse]").click();
  await page.locator(selector).first().click();
  await page.locator("[data-jz='sheet'], [role='dialog']").first().waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
}

export default (): ThemeScreen[] => {
  const shop = (light = false, opts: Parameters<typeof shopS10Fixture>[0] = {}) => ({
    __DUELZ_SHOP_TAB__: true,
    __harnessShop: shopS10Fixture({ slots: SLOTS, wished: ["frame.diamond"], ...opts }),
    ...(light ? { __harnessTheme: "light" } : {}),
  });
  const base = { mode: "shop", plain: true, search: { part: "shop" }, waitMs: 900 } as const;
  return [
    { ...base, name: "shop s10: the front, the set, Today and every shelf", globals: shop(), sizes: NAV_SIZES },
    { ...base, name: "shop s10 light: the front, the set, Today and every shelf", globals: shop(true), sizes: NAV_SIZES },
    { ...base, name: "shop s10: try-on, a frame on your own card", globals: shop(), sizes: ALL_SIZES, go: (page) => openSheet(page, "[data-shop-shelf-item='frame.diamond']", true) },
    { ...base, name: "shop s10 light: try-on, a frame on your own card", globals: shop(true), sizes: ALL_SIZES, go: (page) => openSheet(page, "[data-shop-shelf-item='frame.diamond']", true) },
    { ...base, name: "shop s10: try-on, a game skin shown large", globals: shop(), sizes: ALL_SIZES, go: (page) => openSheet(page, "[data-shop-shelf-item='game-skin.apex.molten-gold']", true) },
    { ...base, name: "shop s10: the set on your own card, every item", globals: shop(), sizes: ALL_SIZES, go: (page) => openSheet(page, "[data-shop-bundle-buy]") },
    { ...base, name: "shop s10: a themed set from another week", globals: shop(), sizes: ALL_SIZES, go: (page) => openSheet(page, "[data-shop-set='hologram']", true) },
    { ...base, name: "shop s10: opened at a character, his try-on", globals: shop(), search: { item: "character.bank" }, sizes: ALL_SIZES },
    { ...base, name: "shop s10: the Characters collection", globals: shop(), sizes: ALL_SIZES, go: async (page) => { await page.locator("[data-shop-collection='characters']").click(); await page.waitForTimeout(400); } },
    {
      ...base,
      name: "shop s10: some owned, too few coins",
      globals: shop(false, { balance: 600, owned: ["card-art.neon-city", "frame.diamond", "game-skin.apex.molten-gold"] }),
      sizes: ALL_SIZES,
    },
  ] as ThemeScreen[];
};

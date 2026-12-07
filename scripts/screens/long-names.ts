/**
 * The shared player card with the longest names (Joe, 4 Dec 2026: no name is ever cut with "…"; usernames are up to
 * 16 characters): the two-player final's pair of full cards with two 16-character names, and one of them opened in its
 * sheet, dark and light at every size. Found by scripts/area-screens.ts (name order).
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const NAMES_16 = ["Maximilian_Storm", "Alexandra_Wright"];
/** Both players with account cards (the room harness's __harnessRoomCards, as the identity screens), one with a name
 * colour, so the full PlayerCard is drawn, not the guest strip. */
const card = (colour: number, extra: Record<string, unknown> = {}) => ({
  avatarId: "captain-joulz",
  colour,
  gem: null,
  cardArt: "card-art.joulz-navy",
  frame: "frame.plain",
  nameColour: null,
  badges: [],
  title: "rookie",
  ...extra,
});
const cards = {
  __harnessRoomCards: {
    cards: {
      p1: { card: card(7, { cardArt: "card-art.grid", frame: "frame.gold", nameColour: "name-colour.gold-leaf", badges: ["friendly", "founding-player", "first-star"] }), playerNumber: 42, tier: "volt" },
      p2: { card: card(12, { frame: "frame.neon-circuit" }), playerNumber: 44, tier: null },
    },
    hiddenOutside: [],
  },
};
const light = { ...cards, __harnessTheme: "light" };

const final = () => {
  const r = room("finished", "result", { rounds: 6 })();
  return { ...r, players: r.players.map((p) => ({ ...p, display_name: NAMES_16[p.player_slot - 1] ?? p.display_name })) };
};

const openCard = async (page: Page) => {
  await page.locator("[data-open-card]").nth(1).click();
  await page.locator("[role=dialog] [data-card-open] [data-card-size=full]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(1_200);
};

export default (): ThemeScreen[] =>
  (
    [
      ["dark", cards],
      ["light", light],
    ] as const
  ).flatMap(([theme, globals]) => [
    { name: `long names ${theme}: two-player final, 16-character names`, mode: "room" as const, room: final, globals, sizes: ALL_SIZES, waitMs: 3000 },
    { name: `long names ${theme}: a 16-character name's card opened`, mode: "room" as const, room: final, globals, sizes: ALL_SIZES, waitMs: 3000, go: openCard },
  ]);

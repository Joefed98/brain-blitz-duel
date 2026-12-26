/**
 * The first-time welcome (docs/welcome.md, signed 25 Dec 2026): the choice, "your go" on both boards and its Go panel, the
 * name as made up and while typing the longest one, and "What next?" with two cards (today) and three (Ranked open).
 * Found by scripts/area-screens.ts (name order).
 */
import type { ThemeScreen } from "../theme-screens";

const LONG = "WWWWWWWWWWWWWWWW";
const at = (name: string, screen: string, more: Partial<ThemeScreen> & { cards?: string[]; player?: string } = {}): ThemeScreen => {
  const { cards, player, ...rest } = more;
  return { name: `welcome: ${name}`, mode: "welcome", plain: true, globals: { __harnessWelcome: { screen, cards, player } }, ...rest };
};

export default function welcomeScreens(): ThemeScreen[] {
  return [
    at("puzzle or arcade", "choice"),
    at("your game is slow to come", "slow"),
    at("your go, Ascend", "try-puzzle", { waitMs: 1200 }),
    at("your go, Ascend done", "try-puzzle", {
      go: async (page) => {
        await page.locator('[data-ascend-spot="0"]').click();
        await page.waitForSelector("[data-welcome-go]");
      },
    }),
    at("your go, Blockzone", "try-arcade", { waitMs: 1200 }),
    at("the name, made up", "name"),
    at("the name, typing", "name", {
      go: async (page) => {
        await page.locator("[data-welcome-name-input]").fill(LONG);
        await page.locator("[data-welcome-name-input]").focus();
      },
    }),
    at("what next, two cards", "next", { cards: ["friends", "daily"], player: "Crisp Falcon 62" }),
    at("what next, Ranked open", "next", { cards: ["ranked", "friends", "daily"], player: LONG }),
  ];
}

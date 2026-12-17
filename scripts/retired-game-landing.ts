import type { Page } from "playwright";

/** A retired deep link must land on the hydrated Games list and never offer the retired title. */
export async function retiredGameLanding(page: Page, type: string) {
  await page.locator("[data-games-catalogue][data-hydrated]").waitFor({ timeout: 15_000 });
  await page.locator("[data-practice-game]").first().waitFor({ timeout: 15_000 });
  const offered = await page.locator(
    `[data-game-page], [data-practice-game="${type}"], [data-personal-game="${type}"], [data-games-hero="${type}"]`,
  ).count();
  if (offered) throw new Error(`Retired route ${type} opened a game or offered a retired tile`);
}

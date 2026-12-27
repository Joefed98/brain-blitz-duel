/**
 * The stranger fixes (27 Dec 2026; docs/stranger-fixes-dec27/README.md): the screens a returning player, a leaving player
 * and a lone player now meet, for theme-check and no-wrap-check. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, type ThemeScreen } from "../theme-screens";

const flow = (name: string, fixture: Record<string, unknown>, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({
  name: `stranger: ${name}`,
  mode: "account",
  plain: true,
  globals: { __DUELZ_ACCOUNT_FIXTURE__: fixture },
  ...extra,
});
const click = (selector: string) => async (page: Page) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(500);
};
const email = "the.inventor.of.long.names@example.com";
const LEAVING = { ...ACCOUNT_FIXTURE, deletion: { requestedAt: "2026-12-27T12:00:00.000Z", purgeAt: "2027-01-26T12:00:00.000Z" } };

export default function strangerFixesScreens(): ThemeScreen[] {
  return [
    flow("no player uses this email", { step: "noplayer", email }),
    flow("this phone’s games couldn’t be checked", { step: "warn", email }),
    flow("the account is kept", { step: "welcome", done: ACCOUNT_FIXTURE, welcomeBack: true, keptAccount: true }),
    flow("the privacy page", { step: "email", email }, { go: click("[data-open-privacy]") }),
    flow("an account waiting to be deleted", {}, { globals: { __harnessAccount: LEAVING } }),
    flow("delete, what goes", {}, { globals: { __harnessAccount: ACCOUNT_FIXTURE }, go: click("[data-account-delete]") }),
    { name: "stranger: a ranked search with nobody online", mode: "rated", plain: true, globals: { __harnessRated: { screen: "radar-nobody" } }, waitMs: 900 },
  ];
}

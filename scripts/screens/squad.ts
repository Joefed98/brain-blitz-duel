/**
 * The Squad page (27 Dec 2026; docs/cast/README.md) for theme-check and no-wrap-check, after the core list
 * (scripts/area-screens.ts finds this file): the /squad route itself, playing as the Captain and as Switch, Switch owned but
 * not worn, locked part-way through placement, and a guest; dark and light, every size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { YOU_BADGES, YOU_BADGES_NEW } from "./you-fixture";

const SWITCH = "character.switch";
const mine = (owned: string[], wears: string | null) => ({ account: ACCOUNT_FIXTURE, catalogue: [], owned, slots: { character: wears } });
const squad = (name: string, globals: Record<string, unknown>, go?: (page: Page) => Promise<void>): ThemeScreen => ({ name: `squad: ${name}`, mode: "squad", plain: true, globals, waitMs: 900, ...(go ? { go } : {}) });
const pick = (id: string) => async (page: Page) => {
  await page.locator(`[data-squad-tile='${id}']`).click();
  await page.waitForTimeout(300);
};
const placed = { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessProfile: { badges: YOU_BADGES } };
const placing = { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessProfile: { badges: { ...YOU_BADGES_NEW, progress: { ...YOU_BADGES_NEW.progress, placed: 2 } } } };

export const SQUAD_SCREENS: ThemeScreen[] = [
  squad("playing as Captain Joulz", { ...placed, __harnessCustomise: mine([SWITCH], null) }),
  squad("Switch picked", { ...placed, __harnessCustomise: mine([SWITCH], null) }, pick("switch")),
  squad("playing as Switch", { ...placed, __harnessCustomise: mine([SWITCH], SWITCH) }),
  squad("Switch locked", { ...placing, __harnessCustomise: mine([], null) }, pick("switch")),
  squad("Veil on the way", { ...placed, __harnessCustomise: mine([SWITCH], null) }, pick("veil")),
  squad("a guest", { __harnessNavAccount: { kind: "guest", userId: null } }, pick("switch")),
];

export default (): ThemeScreen[] => [
  ...SQUAD_SCREENS.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...SQUAD_SCREENS.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];

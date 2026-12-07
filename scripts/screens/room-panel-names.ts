/**
 * The desktop room panel's player names (6 Dec 2026): 16-character names, the longest a username takes, drawn by the
 * app's fit rule (FitText: whole at its size, else smaller down to 10 px, else two lines at 10 px; never "…") in the
 * lobby, a round's reveal and the standings, at the computer sizes. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/** Sixteen characters, the longest a username takes, in capitals (the widest) and mixed case, then a short one. */
export const PANEL_NAMES = ["WOLFGANG_AMADEUS", "Bartholomew_King", "ALEXANDRIAROSE99", "CONSTANTINOPOLIS", "Wolfgang Amadeus", "Sam"];

const COMPUTER_SIZES = ALL_SIZES.filter((s) => s.desktop);

/** A room fixture whose players carry PANEL_NAMES. */
const named = (base: ReturnType<typeof room>) => () => {
  const r = base();
  for (const p of r.players as { player_slot: number; display_name: string }[]) p.display_name = PANEL_NAMES[p.player_slot - 1] ?? p.display_name;
  return r;
};

/**
 * A room's arcade reveal opens on "Your run" and slides to "Room" by itself 3 s after the score lands (answer reveal
 * PR 3); a tap on "Your run" stops that slide, so the page is measured on one view. No switch (an older reveal): nothing.
 */
const holdRunView = async (page: Page): Promise<void> => {
  const run = page.getByRole("radio", { name: "Your run" });
  if (await run.count()) await run.click();
  await page.waitForTimeout(600);
};

export default function roomPanelNameScreens(): ThemeScreen[] {
  return [
    { name: "room panel names: lobby", mode: "room", plain: true, room: named(room("waiting", "starting", { players: 6 })), waitMs: 1500, sizes: COMPUTER_SIZES },
    { name: "room panel names: arcade reveal", mode: "room", plain: true, room: named(room("in_progress", "reveal", { arcade: true, players: 6, revealParts: true })), waitMs: 1500, sizes: COMPUTER_SIZES, go: holdRunView },
    { name: "room panel names: standings", mode: "room", plain: true, room: named(room("in_progress", "standings", { players: 6, rounds: 2 })), waitMs: 2500, sizes: COMPUTER_SIZES },
  ];
}

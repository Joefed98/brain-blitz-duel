/**
 * Bans and picks' phone screens (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md) for theme-check and no-wrap-check, at every size: a room
 * of two's signed draft at each step, a bigger room's ban, reveal, pick and line-up, and the host's settings sheet with
 * the draft on. The switch is stood in by `__DUELZ_ROOM_DRAFT__` (off for real players). Every name drawn whole.
 */
import type { Page } from "playwright";

import type { DraftRoomState } from "../../src/lib/duel/roomFormats/draft";
import type { GroupDraftState } from "../../src/lib/duel/roomFormats/groupDraft";
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";
import { duelState, groupState } from "./room-draft-fixture";

const DRAFT_ON = { __DUELZ_ROOM_DRAFT__: true };
const SETTINGS = ["word", "pattern", "logic", "retro", "action", "rounds:6", "groups:2", "extra:draft"];
const LONG = ["Bartholomew_Smit", "Wilhelmina_Wong1"];

/** A room in its draft, the phase begun `offsetMs` from now (ahead, so a slow first page still lands inside the step). */
const draftRoom = (phase: "draft" | "draft_reveal", draft: DraftRoomState | GroupDraftState, players: number, offsetMs: number, settings = SETTINGS) => () => {
  const r = room("in_progress", phase, { players, settings })();
  const at = new Date(Date.now() + offsetMs).toISOString();
  for (const p of r.players) {
    Object.assign(p, { status: "active", last_seen_at: new Date(Date.now() + 60_000).toISOString() });
    if (p.player_slot <= 2) p.display_name = LONG[p.player_slot - 1]!;
  }
  const games = "group" in draft ? (draft.lineup?.map((l) => l.game) ?? draft.shown) : draft.decider ? [...draft.picked, draft.decider] : draft.pool;
  Object.assign(r.duel, { format_state: { draft }, current_round: 1, round_order: games, round_count: games.length, puzzles_public: [], phase_started_at: at, round_started_at: at });
  return r;
};

/** No name or line cut: every fitted text lies inside its own box and none ends in an ellipsis. */
async function whole(page: Page): Promise<void> {
  await page.waitForTimeout(300);
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-draft-screen] *")]
      .filter((el) => el.childElementCount === 0 && el.textContent?.trim() && getComputedStyle(el).visibility !== "hidden")
      .filter((el) => el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline" && getComputedStyle(el).overflow !== "visible")
      .map((el) => `"${el.textContent}" ${el.scrollWidth}>${el.clientWidth}`)
      .concat([...document.querySelectorAll<HTMLElement>("[data-draft-screen] *")].filter((el) => getComputedStyle(el).textOverflow === "ellipsis" || (el.childElementCount === 0 && /…/.test(el.textContent ?? ""))).map((el) => `an ellipsis in "${el.textContent}"`)),
  );
  if (cut.length) throw new Error(`the draft cuts ${cut.slice(0, 4).join("; ")}`);
}

const SOON = 20_000;
const OVER = -60_000;
const screen = (name: string, made: ThemeScreen["room"], go?: (page: Page) => Promise<void>): ThemeScreen => ({
  name: `room draft: ${name}`,
  plain: true,
  mode: "room",
  room: made!,
  globals: DRAFT_ON,
  sizes: ALL_SIZES,
  go: async (page) => {
    await page.locator("[data-draft-screen]").waitFor({ timeout: 10_000 });
    if (go) await go(page);
    await whole(page);
  },
});
const tap = (game: string) => async (page: Page) => page.locator(`[data-draft-game="${game}"]`).click();

export const ROOM_DRAFT_SCREENS = (): ThemeScreen[] => [
  screen("two, my ban", draftRoom("draft", duelState("ban"), 2, SOON), tap("sudoku")),
  screen("two, they are banning", draftRoom("draft", duelState("their-ban"), 2, SOON)),
  screen("two, my pick", draftRoom("draft", duelState("pick", { filled: [false, true] }), 2, SOON), tap("snake")),
  screen("two, no averages yet", draftRoom("draft", duelState("ban", { scout: undefined }), 2, SOON)),
  screen("two, the line-up", draftRoom("draft_reveal", duelState("done"), 2, OVER)),
  screen("seven, everyone bans", draftRoom("draft", groupState("ban", 7), 7, SOON), tap("fences")),
  screen("sixteen, everyone bans", draftRoom("draft", groupState("ban", 16), 16, SOON)),
  screen("seven, the bans are in", draftRoom("draft", groupState("out", 7), 7, OVER)),
  screen("seven, nobody banned", draftRoom("draft", groupState("out", 7, { quiet: true }), 7, OVER)),
  screen("seven, everyone picks", draftRoom("draft", groupState("pick", 7), 7, SOON), tap("matchup")),
  screen("three, no averages yet", draftRoom("draft", groupState("ban", 3, { noScout: true, locked: 1 }), 3, SOON)),
  screen("seven, the line-up", draftRoom("draft_reveal", groupState("done", 7), 7, OVER)),
  screen("sixteen, the line-up of twelve rounds", draftRoom("draft_reveal", groupState("done", 16, { drawn: 6 }), 16, OVER)),
  {
    name: "room draft: settings sheet, the draft on",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: DRAFT_ON,
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-room-settings]").click();
      await page.locator("[data-room-extra='draft']").click();
      await page.locator("[data-room-draft-note]").scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
    },
  },
];

/** This area's screens for theme-check and no-wrap-check (the area-file shape, scripts/area-screens.ts). */
export default (): ThemeScreen[] => ROOM_DRAFT_SCREENS();

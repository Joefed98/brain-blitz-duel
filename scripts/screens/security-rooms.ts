/**
 * The security fixes' screens (26 Dec 2026; docs/moderation.md, docs/accounts/README.md): the chat sheet with quick
 * phrases in a match with strangers, a King of the Hill reveal with its solution hidden, the lobby's locked row, a room
 * link into a locked room, and Settings' "Clear this phone". Drawn by theme-check and no-wrap-check (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { room, type ThemeScreen } from "../theme-screens";

const at = "2026-12-26T10:00:00.000Z";
const messages = ["Good luck!", "So close!", "One more?"].map((text, i) => ({
  id: `s${i}`,
  duel_id: "duel-theme",
  sender_user_id: `u${i + 1}`,
  sender_name: ["Alex", "Bo", "Cat"][i]!,
  text,
  created_at: at,
}));

const toLock = async (page: Page) => {
  await page.locator("[data-lobby-locked]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};

const clearPhone = async (page: Page) => {
  await page.locator("[data-clear-phone]").scrollIntoViewIfNeeded();
  await page.locator("[data-clear-phone]").click();
  await page.locator("[data-clear-phone-confirm]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(300);
};

/** The lobby with the host's lock on. */
const lockedRoom = () => {
  const made = room("waiting", "starting", { players: 4 })();
  return { ...made, duel: { ...made.duel, join_lock: "removed" } };
};

export default function securityRoomsScreens(): ThemeScreen[] {
  const chat = { __harnessChatMessages: messages, __harnessChatOpen: true, __harnessChatMode: "quick_phrases" };
  const light = { __harnessTheme: "light" };
  return [
    { name: "security: chat, quick phrases", mode: "room", room: room("waiting", "starting", { players: 4 }), globals: chat, waitMs: 1500 },
    { name: "security: chat, quick phrases, light", mode: "room", room: room("waiting", "starting", { players: 4 }), globals: { ...chat, ...light }, waitMs: 1500 },
    { name: "security: hill reveal, solution hidden", mode: "practicereveal", plain: true, globals: { __harnessHillLocked: true }, waitMs: 1500 },
    { name: "security: hill reveal, solution hidden, light", mode: "practicereveal", plain: true, globals: { __harnessHillLocked: true, ...light }, waitMs: 1500 },
    { name: "security: lobby, locked", mode: "room", room: lockedRoom, go: toLock, waitMs: 1500 },
    {
      name: "security: room link, locked",
      mode: "room",
      plain: true,
      room: room("waiting", "starting", { join: true }),
      globals: { __harnessPreview: { found: true, roomCode: "ABCD", state: "lobby", playerCount: 3, maxPlayers: 16, locked: true } },
      waitMs: 700,
    },
    { name: "security: settings, clear this phone", mode: "settings", plain: true, go: clearPhone, waitMs: 800 },
    { name: "security: settings, clear this phone, light", mode: "settings", plain: true, globals: light, go: clearPhone, waitMs: 800 },
  ];
}

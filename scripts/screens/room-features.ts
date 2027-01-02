/**
 * The kind of room, Connect a TV and watching (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PRs 958 and 959), each as its host sees it with the
 * switch and the door stood in: the signed sheets' own rooms and names, so scripts/shots/room-features-shots.ts can put each beside its
 * sheet. Drawn at every size for theme-check and no-wrap-check. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";
import { ROOM_CARDS } from "./rooms-lobby";

type Room = ReturnType<ReturnType<typeof room>>;

const NAMES = ["AlexandriaRiver1", "Sam", "Kit", "Bartholomew_Smit", "Priya", "TheInventor_2026", "Jo", "MontgomeryWilks1", "Nkechi", "Dev", "Hana", "Freya", "Rowan", "Bilal", "Noor", "Leo"];
const COLOURS = [4, 26, 16, 8, 3, 6, 24, 9, 1, 12, 7, 10, 2, 13, 27, 21];
const LETTERS = [14, 15];
const cards = Object.fromEntries(
  Object.entries(ROOM_CARDS.__harnessRoomCards.cards as Record<string, { card: Record<string, unknown> }>).flatMap(([id, c]) => {
    const seat = Number(id.slice(1)) - 1;
    return LETTERS.includes(seat) ? [] : [[id, { ...c, card: { ...c.card, colour: COLOURS[seat], frame: "frame.plain" } }]];
  }),
);
/** Switches on, and a room whose host the door lets in. `games`: the party games' stand-ins, until the first is built. */
export const FEATURES_ON = {
  __DUELZ_ROOM_FEATURES__: ["kinds", "tv", "watch"],
  __DUELZ_PARTY_ROOMS__: true,
  __DUELZ_PARTY_GAMES__: ["sprint", "asteroids"],
  __harnessRoomFeatures: { kinds: true, tv: true, watch: true },
  __harnessRoomCards: { cards, hiddenOutside: [] },
};

export const CLASSIC = ["word", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy", "rounds:6", "groups:2", "joulz:final", "kind:classic"];
const PARTY = [...CLASSIC.slice(0, -1), "party:room"];
const MIXED = [...PARTY, "party:mixed"];

const lobby = (name: string, players: number, settings: string[], host: boolean, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({
  name: `room-features: ${name}`,
  mode: "room",
  room: () => {
    const r: Room = room("waiting", "starting", { players, settings, colours: (slot) => COLOURS[slot - 1]!, ...(host ? {} : { host: "u2" }) })();
    return { ...r, duel: { ...r.duel, room_code: "K7QM", max_players: 16 }, players: r.players.map((p) => ({ ...p, display_name: NAMES[p.player_slot - 1]! })) };
  },
  globals: { ...FEATURES_ON, ...(host ? {} : { __harnessGuest: true }) },
  sizes: ALL_SIZES,
  waitMs: 1500,
  ...extra,
});

const choose = async (page: Page) => {
  await page.getByRole("button", { name: "Create a room" }).click();
  await page.locator("[data-kind-chooser]").waitFor({ timeout: 10_000 });
};
const settings = async (page: Page) => {
  await page.locator("[data-room-settings]").first().click();
  await page.locator("[data-room-settings-sheet]").waitFor({ timeout: 10_000 });
};

export const ROOM_FEATURES_SCREENS: ThemeScreen[] = [
  { name: "room-features: choose", mode: "rooms", globals: FEATURES_ON, go: choose, sizes: ALL_SIZES, waitMs: 900 },
  { name: "room-features: choose, no party game built", mode: "rooms", globals: { ...FEATURES_ON, __DUELZ_PARTY_GAMES__: [] }, go: choose, sizes: ALL_SIZES, waitMs: 900 },
  lobby("lobby, Party", 5, PARTY, false),
  lobby("lobby, Classic", 5, CLASSIC, false),
  lobby("lobby, Mixed", 5, MIXED, false),
  lobby("lobby, Party, 16 players", 16, PARTY, false),
  lobby("lobby, Party, the host", 5, PARTY, true),
  lobby("lobby, Classic, the host alone", 1, CLASSIC, true),
  lobby("settings, Party", 5, PARTY, true, { go: settings }),
  lobby("settings, Mixed", 5, MIXED, true, { go: settings }),
];

export default (): ThemeScreen[] => ROOM_FEATURES_SCREENS;

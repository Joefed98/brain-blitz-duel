/**
 * Rooms and lobby build (24 Dec 2026; Joe's picks from docs/design/mockups-dec-2026/rooms-lobby on PR 845): the Rooms
 * page, the lobby as the host and as a guest (2 players, 10 and a full 16), the finished-early roll call and the
 * connection-lost panel over the lobby and over a live round, drawn at every size for theme-check and no-wrap-check.
 * Match found is `rooms-rated.ts`'s "vs live"; the TV has its own check (tv-check). Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

type Room = ReturnType<ReturnType<typeof room>>;

const ARTS = ["neon-skyline", "neon-city", "sunset", "galaxy", "neon-pulse", "aurora", "lava", "joulz-navy"];
const FRAMES = ["gold", "neon-circuit", "bronze", "silver", "obsidian", "diamond", "gold", "plain"];
const AVATARS = ["hover", "breaker", "flightpath", "tempo", "gemstone", "hanoi", "apex", "pinball", "wavefront", "swish", "nucleus", "polypotions", "coral-pop", "iron-wall", "fission", "blackout"];
const COLOURS = [7, 12, 20, 3, 25, 15, 9, 18, 28, 5, 22, 30, 1, 11, 26, 14];
/** Fourteen of the sixteen seats have account cards; seats 6 and 11 are guests (colour and initial). */
const cards = Object.fromEntries(
  COLOURS.flatMap((colour, i) =>
    i === 5 || i === 10
      ? []
      : [[`p${i + 1}`, { card: { avatarId: AVATARS[i]!, colour, gem: null, cardArt: `card-art.${ARTS[i % 8]}`, frame: `frame.${FRAMES[i % 8]}`, nameColour: null, badges: [], title: "rookie" }, playerNumber: 40 + i, tier: null }]],
  ),
);
export const ROOM_CARDS = { __harnessRoomCards: { cards, hiddenOutside: [] } };
/** The mockups' sixteen names; seat 3's is the longest name an account can have. */
const NAMES = ["Maya", "Kit", "AlexandriaRiver1", "Sol", "Juno", "Hana", "Sam", "Zara", "Finn", "Dev", "Noor", "Oskar", "Tamsin", "Bea", "Leo", "Rowan"];
const named = (base: () => Room) => () => {
  const r = base();
  return { ...r, duel: { ...r.duel, room_code: "K7QM", max_players: 16 }, players: r.players.map((p) => ({ ...p, display_name: NAMES[p.player_slot - 1] ?? p.display_name })) };
};

/** A live round with this device's answer stored and `finished` other seats finished (as live-standings.ts). */
const watching = (base: () => Room, finished: number) => () => {
  const r = named(base)();
  r.results = r.results.filter((row) => row.player_slot === 1);
  r.players = r.players.map((p) => ({ ...p, submitted_round: p.player_slot <= 1 + finished ? r.duel.current_round : null }));
  return r;
};

/** The phone loses its connection with the page open: the browser's own offline event. */
const offline = async (page: Page) => {
  await page.context().setOffline(true);
  await page.waitForTimeout(700);
};

const colours = (slot: number) => COLOURS[slot - 1]!;
const lobby = (name: string, players: number, opts: Record<string, unknown> = {}, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({
  name: `rooms-lobby: ${name}`,
  mode: "room",
  room: named(room("waiting", "starting", { players, colours, ...opts })),
  globals: ROOM_CARDS,
  sizes: ALL_SIZES,
  waitMs: 1500,
  ...extra,
});
/** This phone as a guest (the harness's room is hosted by this phone otherwise). */
const GUEST = { globals: { ...ROOM_CARDS, __harnessGuest: true } };
/** A computer draws the round in the arena, whose "Game menu" button is under theme-check's 44 px (live-standings.ts). */
const PHONES = ALL_SIZES.filter((v) => !v.desktop);

export const ROOMS_LOBBY: ThemeScreen[] = [
  { name: "rooms-lobby: create or join", mode: "rooms", sizes: ALL_SIZES, waitMs: 1200 },
  lobby("host, 2 players", 2),
  lobby("guest, 2 players", 2, { host: "u2" }, GUEST),
  lobby("host, 1 player", 1),
  lobby("host, 10 players", 10),
  lobby("host, 16 players", 16),
  lobby("guest, 16 players", 16, { host: "u2" }, GUEST),
  {
    name: "rooms-lobby: finished early, 6 players",
    mode: "room",
    plain: true,
    room: watching(room("in_progress", "puzzle", { players: 6, answer: "" }), 3),
    globals: ROOM_CARDS,
    waitMs: 1500,
    sizes: PHONES,
  },
  lobby("connection lost in the lobby", 2, {}, { go: offline }),
  {
    name: "rooms-lobby: connection lost in a round",
    mode: "room",
    plain: true,
    room: named(room("in_progress", "puzzle", { players: 4 })),
    globals: ROOM_CARDS,
    go: offline,
    waitMs: 800,
    sizes: PHONES,
  },
];

export default (): ThemeScreen[] => ROOMS_LOBBY;

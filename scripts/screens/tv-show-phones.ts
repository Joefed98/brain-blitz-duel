/**
 * What a phone shows while the show is on the room's TV (docs/live/tv-show.md, "What the phones do"; 2 Jan 2027): the lobby
 * as the host (who is ready) and as a guest (themself, and "I'm ready"), the reveal that stays on "Your run" with no way to
 * "Room", and the boards after it, which only the host moves on. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";
import { ROOM_CARDS } from "./rooms-lobby";

type Room = ReturnType<ReturnType<typeof room>>;

const NAMES = ["Maya", "Kit", "AlexandriaRiver1", "Sol", "Juno", "Hana", "Sam", "Zara", "Finn", "Dev", "Noor", "Oskar", "Tamsin", "Bea", "Leo", "Rowan"];
/** Everybody named, and the seats in `ready` have said so. */
const crew = (base: () => Room, ready: readonly number[] = []) => () => {
  const r = base();
  return { ...r, duel: { ...r.duel, room_code: "K7QM", max_players: 16 }, players: r.players.map((p) => ({ ...p, display_name: NAMES[p.player_slot - 1] ?? p.display_name, ...(ready.includes(p.player_slot) ? { ready_round: 1 } : r.duel.status === "waiting" ? { ready_round: 0 } : {}) })) };
};
const SHOW = { ...ROOM_CARDS, __harnessShowTv: true };
const GUEST = { ...SHOW, __harnessGuest: true };
const PHONES = ALL_SIZES.filter((v) => !v.desktop);

const screen = (name: string, r: () => Room, globals: Record<string, unknown>, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({ name: `tv show, phone: ${name}`, mode: "room", room: r, globals, sizes: PHONES, waitMs: 1500, ...extra });
const lobby = (players: number, host: string, ready: readonly number[]) => crew(room("waiting", "starting", { players, host }), ready);

/** Past the point at which the room's view would have slid in. */
const later = (page: Page) => page.waitForTimeout(6_500);

export default (): ThemeScreen[] => [
  screen("lobby, host, 6 players", lobby(6, "u1", [2, 3, 4, 6]), SHOW),
  screen("lobby, guest", lobby(6, "u2", [3, 4]), GUEST),
  screen("lobby, guest, ready", lobby(6, "u2", [1, 3, 4]), GUEST),
  screen("lobby, guest, 16 players", lobby(16, "u2", [3, 4, 5]), GUEST),
  screen("lobby, host, 16 players", lobby(16, "u1", [2, 3, 4, 5, 6, 7, 8, 9]), SHOW),
  screen("the arcade reveal, guest", crew(room("in_progress", "reveal", { arcade: true, players: 6, revealParts: true, host: "u2" })), GUEST, { plain: true, go: later }),
  screen("a puzzle's reveal, guest", crew(room("in_progress", "reveal", { players: 6, host: "u2" })), GUEST, { plain: true, go: later }),
  screen("round results, guest", crew(room("in_progress", "result", { players: 6, host: "u2" })), GUEST, { plain: true }),
  screen("standings, guest", crew(room("in_progress", "standings", { players: 6, host: "u2" })), GUEST, { plain: true }),
  screen("standings, host", crew(room("in_progress", "standings", { players: 6, host: "u1" })), SHOW, { plain: true }),
];

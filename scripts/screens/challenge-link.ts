/**
 * Stage 8 PR 8, the challenge link (Joe, 4 Dec 2026): the /c/<CODE> landing (a named and a hidden challenger), the result
 * won and lost, and "Challenge a friend" where Joe placed it: the practice reveal beside Play again, a room round's
 * reveal once every player has answered (in the header row, so the board keeps its size) and a Daily round's reveal
 * from its results once the day has closed (the same header slot; drawn here on the room reveal's layout, which the
 * Daily's reopened reveal shares). Dark and light at every size. Found by scripts/area-screens.ts (name order).
 */
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const CODE = { __harnessParams: { code: "K7QM2X" } };
const info = (over: Record<string, unknown>) => ({
  found: true,
  code: "K7QM2X",
  roomId: "challenge-room",
  type: "matchup",
  level: "normal",
  score: 194,
  challenger: { name: "Sam", colour: 3 },
  isCreator: false,
  state: "play",
  expiresAt: Date.parse("2026-12-11T12:00:00Z"),
  myScore: null,
  ...over,
});

/** A room's puzzle reveal with every player's answer in, so the round has stopped taking answers. */
const allAnswered = () => {
  const r = room("in_progress", "reveal", { players: 4, answer: "" })();
  return { ...r, players: r.players.map((p) => ({ ...p, submitted_round: r.duel.current_round })) };
};

export default function challengeLinkScreens(): ThemeScreen[] {
  const screens: [string, Omit<ThemeScreen, "name" | "sizes">][] = [
    ["challenge link: landing", { mode: "onegame", plain: true, waitMs: 1500, globals: { ...CODE, __harnessOneGame: info({}) } }],
    ["challenge link: landing, hidden challenger", { mode: "onegame", plain: true, waitMs: 1500, globals: { ...CODE, __harnessOneGame: info({ challenger: null }) } }],
    ["challenge link: result, won", { mode: "onegame", plain: true, waitMs: 2500, globals: { ...CODE, __harnessOneGame: info({ state: "done", myScore: 199 }) } }],
    ["challenge link: result, lost", { mode: "onegame", plain: true, waitMs: 1500, globals: { ...CODE, __harnessOneGame: info({ state: "done", myScore: 150 }) } }],
    ["challenge a friend: practice reveal", { mode: "practicereveal", plain: true, waitMs: 1500 }],
    ["challenge a friend: room reveal, every answer in", { mode: "room", plain: true, room: allAnswered, waitMs: 1500 }],
  ];
  return screens.flatMap(([name, s]) => [
    { name, ...s, sizes: ALL_SIZES },
    { name: name.replace(":", " light:"), ...s, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES },
  ]);
}

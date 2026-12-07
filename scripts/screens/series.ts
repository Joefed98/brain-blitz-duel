/**
 * Stage 8 PR 10, the friendly best of 3 (src/lib/duel/series.ts, SeriesPanel.tsx): the two-player final with
 * One game / Best of 3 (as the winner, and as game 1's loser choosing whether it counts), an offer sent with its cyan
 * ring, an offer to answer, a series being played (1–1, Next game) and a series won 2–1 (its card shared from the
 * footer). Both players have 16-character names, the longest a username can be. Dark and light at every size. Found by scripts/area-screens.ts (name order).
 */
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

type Opts = Parameters<typeof room>[2];

const NAMES_16 = ["Maximilian_Storm", "Alexandra_Wright"];

/** The two-player final after `played` earlier games, with `series` stored on the room. */
const final = (opts: Opts, series: ((game: number) => Record<string, unknown>) | null, played = 1) => () => {
  const r = room("finished", "result", { rounds: 6, ...opts })();
  const history = Array.from({ length: played }, (_, i) => ({ winner: "Ali", date: "2026-10-26", score: 600 + i, round_order: r.duel.round_order }));
  const game = history.length;
  // Two 16-character names, the longest a username can be (Joe, 4 Dec 2026: no name is ever cut with "…").
  const players = r.players.map((p) => ({ ...p, display_name: NAMES_16[p.player_slot - 1] ?? p.display_name }));
  return { ...r, players, duel: { ...r.duel, tournament_history: history, series: series ? series(game) : null } };
};

/**
 * Times from this process's Date when the screen opens: theme-check's fixed clock is shifted, not frozen, and the page's
 * clock is set from it, so an offer's 15 s are open when the page draws it.
 */
const offer = (by: number, to: number, counts: boolean | null, firstWinner: number) => (game: number) => ({
  v: 1,
  state: "offered",
  slots: [by, to],
  by,
  to,
  at: Date.now() - 1_000,
  until: Date.now() + 14_000,
  first: { game, winner: firstWinner },
  counts,
  games: [],
  winner: null,
});

const active = (first: number, games: { game: number; winner: number }[]) => (game: number) => ({
  v: 1,
  state: "active",
  slots: [1, 2],
  by: 1,
  to: 2,
  at: Date.now() - 600_000,
  until: Date.now() - 585_000,
  first: { game: game - 1 - games.length, winner: first },
  counts: true,
  games: games.map((g, i) => ({ game: game - games.length + i, winner: g.winner })),
  winner: null,
});

export default function seriesScreens(): ThemeScreen[] {
  const screens: [string, Omit<ThemeScreen, "name" | "sizes">][] = [
    ["best of 3: final, you won, choose", { mode: "room", room: final({}, null), waitMs: 3000 }],
    ["best of 3: final, you lost, choose the start", { mode: "room", room: final({ meAt: 2 }, null), waitMs: 3000 }],
    ["best of 3: final, offer sent", { mode: "room", room: final({}, offer(1, 2, null, 1)), waitMs: 3000 }],
    ["best of 3: final, offer to answer", { mode: "room", room: final({ meAt: 2 }, offer(2, 1, null, 2)), waitMs: 3000 }],
    // Game 1 to Ali (you), game 2 just won by Bo: 1–1.
    ["best of 3: final, playing 1–1", { mode: "room", room: final({ meAt: 2 }, active(1, []), 2), waitMs: 3000 }],
    // Game 1 to you, game 2 to Bo, game 3 just won by you: 2–1.
    ["best of 3: final, won 2–1", { mode: "room", room: final({}, active(1, [{ game: 0, winner: 2 }]), 3), waitMs: 3000 }],
  ];
  return screens.flatMap(([name, s]) => [
    { name, ...s, sizes: ALL_SIZES },
    { name: name.replace(":", " light:"), ...s, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES },
  ]);
}

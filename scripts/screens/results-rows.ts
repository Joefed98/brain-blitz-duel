/**
 * Stage 4 PR 4.4 (1 Dec 2026): round results' rows with the tier word, its bolts and the margins, drawn mid-room (round
 * 2 of 6, so they are not the final round) at every size for theme-check and no-wrap-check. Scores put me in 2nd, 3
 * behind the winner, with others level and others past the margin. Found by scripts/area-screens.ts (name order).
 */
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/** Round 2 of 6: the harness's room plays its last round, so the count is raised here (display only). */
const midRoom = (base: ReturnType<typeof room>) => () => {
  const r = base();
  r.duel.round_count = 6;
  return r;
};

// Slot 1 is me: 194 (Overload), 3 behind slot 2's 197; slots 3 and 4 level on 176; the rest spread below.
const SCORES = (slot: number) => [0, 194, 197, 176, 176, 152, 131, 120, 96, 60, 0][slot] ?? 0;

export default function resultsRowsScreens(): ThemeScreen[] {
  return [
    {
      name: "results 4.4: round leaderboard mid-room, 10 players, tiers and margins",
      mode: "room",
      room: midRoom(room("in_progress", "result", { players: 10, rounds: 2, scores: (slot) => SCORES(slot) })),
      waitMs: 2500,
      sizes: ALL_SIZES,
    },
    {
      name: "results 4.4: round result mid-room, 2 players, tiers and margins",
      mode: "room",
      room: midRoom(room("in_progress", "result", { players: 2, rounds: 2, scores: (slot) => (slot === 1 ? 194 : 197) })),
      waitMs: 2500,
      sizes: ALL_SIZES,
    },
    // The room's final round (Changed with Joe's approval, 1 Dec 2026): Scores are in, and the reveal with my own score only.
    {
      name: "results 4.4: scores are in, 10 players",
      mode: "room",
      room: room("in_progress", "result", { players: 10, rounds: 6, finalRound: true, scores: (slot) => SCORES(slot) }),
      waitMs: 2500,
      sizes: ALL_SIZES,
    },
    {
      name: "results 4.4: final round reveal, 10 players",
      mode: "room",
      plain: true,
      room: room("in_progress", "reveal", { players: 10, rounds: 6, finalRound: true }),
      waitMs: 1500,
      sizes: ALL_SIZES,
    },
  ];
}

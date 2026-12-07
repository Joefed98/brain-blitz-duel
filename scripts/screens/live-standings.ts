/**
 * Stage 3 PR 5 (4 Dec 2026): the live standings a finished player sees while the others play, drawn at every size for
 * theme-check and no-wrap-check (phones and tablets, below): a puzzle round with 5 players (two finished), an arcade round with 16 (the list scrolls)
 * and a two-player final round. The room's own answer is stored; the other players' `submitted_round` says who has
 * finished. A game screen (dark in every theme), so `plain`. Found by scripts/area-screens.ts (name order).
 */
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/**
 * Phones and tablets: a computer draws this round in the arena with the room panel beside it, and its game frame's "Game
 * menu" button (28 × 20 px, Lane A's frame, on main) is under theme-check's 44 px target whatever this screen shows.
 */
const SIZES = ALL_SIZES.filter((v) => !v.desktop);

type Room = ReturnType<ReturnType<typeof room>>;

/** The live round with this device's answer stored and `finished` other seats finished (the rest still playing). */
const watching = (base: () => Room, finished: number) => () => {
  const r = base();
  r.results = r.results.filter((row) => row.player_slot === 1);
  r.players = r.players.map((p) => ({ ...p, submitted_round: p.player_slot <= 1 + finished ? r.duel.current_round : null }));
  return r;
};

export default function liveStandingsScreens(): ThemeScreen[] {
  return [
    {
      name: "live standings: puzzle round, 5 players, 2 finished",
      mode: "room",
      plain: true,
      room: watching(room("in_progress", "puzzle", { players: 5, answer: "" }), 1),
      waitMs: 1500,
      sizes: SIZES,
    },
    {
      name: "live standings: arcade round, 16 players, 6 finished",
      mode: "room",
      plain: true,
      room: watching(room("in_progress", "puzzle", { players: 16, arcade: true, answer: "" }), 5),
      waitMs: 1500,
      sizes: SIZES,
    },
    {
      name: "live standings: final round, 2 players",
      mode: "room",
      plain: true,
      room: watching(room("in_progress", "puzzle", { players: 2, answer: "", finalRound: true }), 0),
      waitMs: 1500,
      sizes: SIZES,
    },
  ];
}

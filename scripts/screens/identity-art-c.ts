/**
 * The identity art's PR C screens (S5 lane E, 29 Nov 2026): the room's podium with every award earned (each award's
 * medallion beside its title), so the awards on the final screen are drawn by theme-check and no-wrap-check and the
 * shot tool (scripts/shots/identity-shots.ts --kind=award). Drawn after the core list (scripts/area-screens.ts finds
 * this file).
 */
import { room, type ThemeScreen } from "../theme-screens";

export default function identityArtCScreens(): ThemeScreen[] {
  return [
    {
      name: "identity art: podium with awards, 10 players",
      mode: "room",
      // The leader takes every round with a perfect 200 (Perfectionist), the others climb and close in around it.
      room: room("finished", "result", {
        players: 10,
        rounds: 6,
        scores: (slot, round) => (slot === 1 ? 200 : slot === 2 ? 190 - round : slot === 3 ? (round < 4 ? 60 : 195) : 100 - slot * 3),
      }),
      waitMs: 3200,
    },
  ];
}

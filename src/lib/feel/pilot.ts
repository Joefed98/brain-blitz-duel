/**
 * The game-feel pilot (lane C, stage 2c, 29 Nov 2026; presentation only). The kit's new feel (hit-stop, the new
 * particles, and later the milestone callouts, the charging frame and streak pitch) plays only in these games until
 * stage 12 fills in the rest. Joe chose them on 29 Nov 2026: Breaker (Retro), Gemstone (Strategy), High Rise (Action),
 * Summit (Cards & Board) and Ascend (Speed, the one page-element puzzle).
 */
export const FEEL_PILOT_GAMES = ["breaker", "matchup", "skyline", "tripeaks", "numhunt"] as const;
export type FeelPilotGame = (typeof FEEL_PILOT_GAMES)[number];

export function isFeelPilot(game: string): game is FeelPilotGame {
  return (FEEL_PILOT_GAMES as readonly string[]).includes(game);
}

/**
 * The page-element pilots: how the kit tells, from the element it was handed, which game it is playing in (the game's
 * own play-area marker; no game file is edited). Canvas pilots are told by their effect spec's `game`.
 */
export const DOM_PILOT_AREAS: Readonly<Partial<Record<FeelPilotGame, string>>> = {
  numhunt: "[data-game-arena][data-ascend-art]",
};

/** The page-element pilot whose play area holds `el`, else null. */
export function domPilotOf(el: Element | null | undefined): FeelPilotGame | null {
  if (!el || typeof (el as Element).closest !== "function") return null;
  for (const [game, area] of Object.entries(DOM_PILOT_AREAS) as [FeelPilotGame, string][]) {
    if (el.closest(area)) return game;
  }
  return null;
}

/**
 * Each pilot's combo look on its play area (PR C2, Joe's review of 29 Nov 2026), as shares of the play area's height
 * (`[data-game-arena]`, the canvas or board box):
 *  - `calloutAt`: the callout's centre, in the emptiest part of the play area, so the word reads over plain ground;
 *  - `hudTop` / `hudBottom`: the game's own in-canvas scoreboard rows at the top and bottom, which the charging frame
 *    and its arcs stay clear of (the frame is inset below / above them);
 *  - `embersIn` (the final round, Joe 30 Nov 2026): "margins" for a game whose board fills the screen, so the embers rise
 *    beside the board and in the strip under it, never over it.
 */
export interface PilotLook {
  calloutAt: number;
  hudTop: number;
  hudBottom: number;
  embersIn?: "margins";
}

export const FEEL_PILOT_LOOK: Readonly<Record<FeelPilotGame, PilotLook>> = {
  // Breaker: the open court between the wall's lowest bricks and the paddle; the BRICKS / GOLD line on top.
  breaker: { calloutAt: 0.62, hudTop: 0.075, hudBottom: 0 },
  // Gemstone: the "next drops" strip above the board (the board itself is full of gems); Score / Goals on top, the
  // goals panel (Ice, Treasure, Big lines and the six colour goals) at the foot.
  matchup: { calloutAt: 0.075, hudTop: 0.05, hudBottom: 0.14, embersIn: "margins" },
  // High Rise: the sky below the NEXT panel; the BLOCKS / LIVES / STREAK bar on top.
  skyline: { calloutAt: 0.3, hudTop: 0.085, hudBottom: 0 },
  // Summit: the open baize between the peaks and the piles (tripeaksRev 8, the signed table, 24 Dec 2026); nothing on top.
  tripeaks: { calloutAt: 0.655, hudTop: 0, hudBottom: 0 },
  // Ascend: its discs lie anywhere on the board, so the middle (its counters sit above the board, outside it).
  numhunt: { calloutAt: 0.5, hudTop: 0, hudBottom: 0 },
};

/** A pilot's look, or the plain one (the upper play area, nothing inset) for any other game. */
export function pilotLook(game: string | null | undefined): PilotLook {
  return (game && isFeelPilot(game) ? FEEL_PILOT_LOOK[game] : null) ?? { calloutAt: 0.2, hudTop: 0, hudBottom: 0 };
}

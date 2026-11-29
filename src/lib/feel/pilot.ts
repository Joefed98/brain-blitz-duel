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

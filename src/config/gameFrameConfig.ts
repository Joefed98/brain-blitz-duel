/**
 * The game frame's timer (phase 2 step 4, 15 Nov 2026; docs/design/game-fx/README.md "The timer"). The header is the
 * style guide's (your avatar and the game left, the score and a one-on-one opponent's avatar right); the timer in it is
 * the player's choice, Settings → Appearance → Game timer (src/lib/gameFrame/headerStyle.ts), kept on the device. The
 * default for everyone is the one line below.
 *
 *  - "bar":  a time bar along the header's bottom edge.
 *  - "ring": a ring, centred.
 *  - "chip": a plain colour chip that drains with the time.
 *
 * Every look is colour only, no numbers (28 Nov 2026, DESIGN.md "The game timer"; stage 2a PR 1): it steps through the five
 * timer colours (lib/gameFrame/timerColour.ts) and is red, pulsing, for exactly the last ten seconds. Screen readers hear
 * the time throughout (the timer's label). The computer and sideways-tablet side panel (the arena) draws the same
 * choice, larger.
 */
export type GameTimer = "bar" | "ring" | "chip";

export const GAME_TIMERS: readonly GameTimer[] = ["bar", "ring", "chip"];

export const GAME_TIMER_LABEL: Record<GameTimer, string> = { bar: "Bar", ring: "Ring", chip: "Chip" };

/** The default every player starts with. */
export const DEFAULT_GAME_TIMER: GameTimer = "bar";

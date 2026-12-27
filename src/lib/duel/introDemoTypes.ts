/**
 * The games whose intro can play a recorded engine demo: the ones with a line in ARCADE_REVEAL_RENDERERS
 * (src/lib/arcade/revealRenderers.ts). Listed apart so the intro knows without loading every game's art (Dec 2026);
 * game-code-split-check compares the two.
 */
export const INTRO_DEMO_TYPES: ReadonlySet<string> = new Set([
  "bastion", "homerun", "freekick", "racing", "freecell", "tripeaks", "pokersquares", "ricochet", "fivehands", "pyramid",
  "nightshift", "golfsol", "rummy", "muggins", "blockfall", "puckrush", "vertigo", "alleyroll", "outpost", "hover",
  "skyline", "bintoss", "bullseye", "swerve", "matchup", "breaker", "minigolf", "slipstream", "downhill", "goldrush",
  "touchdown", "pastlives", "sender", "curling", "pool", "pinball", "minesweeper", "mahjong", "rally", "slice", "bubble", "beat",
  "snake", "cross", "wavefront", "flip", "reactor", "junction", "inkbridge", "burst", "orbit", "swing",
  "snip", "tilt", "balltrack", "whack", "clayshoot", "tendrop", "wordfall", "stroop", "stampede", "bringdown", "swallow", "flail",
]);

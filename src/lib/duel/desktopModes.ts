import type { PuzzleType } from "./types";

/**
 * How each game is presented on a wide screen (31 Oct 2026, the computer layout; docs/desktop-layout.md).
 * Presentation only: every game's world, rules and simulation are the same on every device, and the sim
 * receives exactly the inputs a phone would give it, so a run replays identically (desktop-fairness-check).
 *
 * - `wide`: puzzles and card / board games (no physics world). The board or layout gets a wider, taller
 *   column and re-flows into it (puzzles' boards size from their column; canvas card games keep their
 *   world and scale up in it).
 * - `rotate`: the world drawn turned 90° clockwise into landscape; pointer and mouse positions go back through the
 *   inverse turn, so the sim gets identical inputs, and no text is ever drawn rotated. No game's own mode since 27 Dec
 *   2026 (Cue Ball's flat table was, from 31 Oct); the landscape board (`landscape` below) uses it when a player asks.
 * - `tall`: every arcade game that is not `wide` (side-on, behind-camera and the other top-down ones). The world scales to the full height of the play
 *   column and the game's own scenery runs out beyond it to both sides, fading at the edges.
 *
 * Only the desktop breakpoint (1024 px wide and up, src/lib/layoutMode.ts) applies these; tablets and
 * phones keep the portrait column. Every registered game must be listed (the Record type enforces it;
 * desktop-layout-check reports the table).
 */
export type DesktopMode = "wide" | "rotate" | "tall";

/**
 * Which of a rotated game's keys are directions on the screen (and so turn with the world):
 * "arrows" the four arrow keys, "all" the arrows and WASD; omitted when its keys are not directions
 * (an aim turned left or right turns the same way on screen, so it needs no change).
 */
export type RotatedKeys = "arrows" | "all";

export interface DesktopModeInfo {
  mode: DesktopMode;
  /**
   * A cap on the world's width on the desktop layout, CSS px (presentation only; Apex, 1 Nov 2026): the arena slot
   * is no wider, so the world (and the scenery round it) is drawn at most this size. Never applies to a phone.
   */
  maxWorldWidth?: number;
  keys?: RotatedKeys;
  /**
   * The landscape board (P4 desktop size PR 2, 28 Nov 2026; lib/gameFrame/landscape.ts): a portrait world the player
   * may choose to see turned 90° clockwise on a computer, in the `rotate` mode (off by default, per game). `keys`
   * names its keys that are directions on the screen and so turn with the world; left out when none is (Crazy Golf: its
   * aim keys turn the aim the same way on any orientation and up and down set a power). Presentation and input mapping only.
   */
  landscape?: { keys?: RotatedKeys };
  /**
   * A 960 px game column on the desktop layout in place of the tall mode's 640 px (Tilt, 3 Dec 2026): the world's
   * scale is set by the height there, so a narrow column would cap it. Presentation only; never applies to a phone.
   */
  wideColumn?: boolean;
  /** One line for the report: why this mode. */
  why: string;
}

const WIDE_PUZZLE: DesktopModeInfo = {
  mode: "wide",
  why: "puzzle board: re-flows into the wider column",
};
const CARDS: DesktopModeInfo = {
  mode: "wide",
  why: "card / board layout, no physics world: scaled up in a wide column",
};
const SIDE: DesktopModeInfo = {
  mode: "tall",
  why: "side-on world: full height, scenery out to both sides",
};
const BEHIND: DesktopModeInfo = {
  mode: "tall",
  why: "behind-camera view: full height, scenery out to both sides",
};
const PORTRAIT: DesktopModeInfo = {
  mode: "tall",
  why: "portrait play with controls at the bottom (paddle, flippers, launcher): kept upright",
};

/**
 * Apex's world on the desktop layout at most 340 px wide (340×634), centred in its column with its static backdrop
 * round it (1 Nov 2026, Joe's fallback after optimising): the largest size at which it held 60 fps in headless
 * Chromium's CPU raster (arcade-play-check --desktop: 538×1003 drew at ~21 ms a frame, 430×802 at 18–19.4 ms,
 * 380×709 at 17.7–18.3 ms, 340×634 at 17.3 ms over three runs).
 */
export const APEX_DESKTOP_WORLD_W = 340;

export const DESKTOP_MODES: Record<PuzzleType, DesktopModeInfo> = {
  // Word
  wordsmith: WIDE_PUZZLE,
  tilegrid: WIDE_PUZZLE,
  wordslide: WIDE_PUZZLE,
  wordhunt: WIDE_PUZZLE,
  wordsearch: WIDE_PUZZLE,
  letterwheel: WIDE_PUZZLE,
  strikeout: WIDE_PUZZLE,
  codeword: WIDE_PUZZLE,
  swapword: WIDE_PUZZLE,
  wordthief: WIDE_PUZZLE,
  wordfall: { mode: "tall", why: "falling-letter engine game (practice only): kept upright" },
  // Number
  balance: WIDE_PUZZLE,
  target: WIDE_PUZZLE,
  equation: WIDE_PUZZLE,
  numpyramid: WIDE_PUZZLE,
  measure: WIDE_PUZZLE,
  checkout: WIDE_PUZZLE,
  numline: WIDE_PUZZLE,
  tendrop: {
    mode: "tall",
    why: "falling-number engine game: things fall down the screen, kept upright",
  },
  // Speed
  reaction: WIDE_PUZZLE,
  sprint: { mode: "wide", why: "Hundred Metres: a DOM stage (the stadium canvas re-sizes to the column), pads and keys below" },
  numhunt: WIDE_PUZZLE,
  stopwatch: WIDE_PUZZLE,
  chain: WIDE_PUZZLE,
  truecolours: WIDE_PUZZLE,
  whack: { mode: "tall", why: "Bonk's meadow is a side-on scene: full height" },
  clayshoot: { mode: "tall", why: "side-on sky: full height, scenery out to both sides" },
  // Attention
  stroop: { mode: "tall", why: "lanes falling down the screen: kept upright" },
  symscan: WIDE_PUZZLE,
  spotdiff: WIDE_PUZZLE,
  countup: WIDE_PUZZLE,
  maze: WIDE_PUZZLE,
  pairmatch: WIDE_PUZZLE,
  commonground: WIDE_PUZZLE,
  landing: { mode: "tall", why: "the airfield from above: kept upright, full height" },
  // Logic and Pattern games on the arcade engine (Dec 2026)
  onematch: { mode: "tall", why: "the board over its match: kept upright, full height" },
  tightfit: { mode: "tall", why: "down the tunnel: kept upright, full height" },
  // Pattern
  unblock: WIDE_PUZZLE,
  blockparty: WIDE_PUZZLE,
  pipes: WIDE_PUZZLE,
  flow: WIDE_PUZZLE,
  iceslide: WIDE_PUZZLE,
  push: WIDE_PUZZLE,
  laser: WIDE_PUZZLE,
  gravity: WIDE_PUZZLE,
  tiles: WIDE_PUZZLE,
  rings: WIDE_PUZZLE,
  // Logic
  lightsout: WIDE_PUZZLE,
  sudoku: WIDE_PUZZLE,
  tower: WIDE_PUZZLE,
  tubes: WIDE_PUZZLE,
  safe: WIDE_PUZZLE,
  bomb: WIDE_PUZZLE,
  nonogram: WIDE_PUZZLE,
  flood: WIDE_PUZZLE,
  tents: WIDE_PUZZLE,
  shikaku: WIDE_PUZZLE,
  fences: WIDE_PUZZLE,
  queens: WIDE_PUZZLE,
  fillomino: WIDE_PUZZLE,
  bridges: WIDE_PUZZLE,
  kakuro: WIDE_PUZZLE,
  cups: WIDE_PUZZLE,
  snap: WIDE_PUZZLE,
  blowfirst: WIDE_PUZZLE,
  trio: WIDE_PUZZLE,
  roundtrip: WIDE_PUZZLE,
  codebreaker: WIDE_PUZZLE,
  blueprint: WIDE_PUZZLE,
  untangle: WIDE_PUZZLE,
  lightup: WIDE_PUZZLE,
  trail: WIDE_PUZZLE,
  dig: WIDE_PUZZLE,
  // Arcade: Cards & Board, and Gemstone's board
  minesweeper: CARDS,
  mahjong: CARDS,
  freecell: CARDS,
  tripeaks: CARDS,
  pokersquares: CARDS,
  fivehands: CARDS,
  pyramid: CARDS,
  golfsol: CARDS,
  rummy: CARDS,
  muggins: CARDS,
  matchup: { mode: "wide", why: "match-three board, no physics world: scaled up in a wide column" },
  // Cue Ball stands upright (Joe, 27 Dec 2026), as its 3D view does; until then its flat table was turned into landscape.
  pool: { mode: "tall", why: "the table from behind the white or from above: kept upright at full height in both views" },
  // Top-down worlds that stay upright (Joe, 31 Oct 2026).
  minigolf: { mode: "tall", landscape: {}, why: "top-down course, kept upright at full height; the landscape board turns it on its side (its aim and power keys do not turn)" },
  nightshift: { mode: "tall", why: "top-down sneak, the camera following the thief: kept upright at full height" },
  orbit: { mode: "tall", landscape: {}, why: "top-down space flight, kept upright at full height; the landscape board turns it on its side (Space and C do not turn)" },
  snake: { mode: "tall", landscape: { keys: "all" }, why: "top-down grid, kept upright at full height; the landscape board turns it on its side (its arrows and WASD turn with it)" },
  tilt: { mode: "tall", wideColumn: true, why: "top-down maze, kept upright at full height; its column is 960 px so the disc fills the height" },
  cross: { mode: "tall", why: "top-down space lanes (Spacewalk), kept upright at full height" },
  curling: { mode: "tall", why: "top-down sheet, kept upright at full height" },
  onebolt: { mode: "tall", why: "a top-down hall (One Bolt), kept upright at full height, its deck carried to the sides" },
  hitme: { mode: "tall", why: "four felt lanes down a card table (Hit Me), kept upright at full height, both carried to the sides" },
  allrounder: { mode: "tall", why: "a night stadium seen from behind the athlete (All-Rounder), one thumb on the screen's foot: kept upright at full height" },
  divide: { mode: "tall", why: "a top-down field of glass and gold (The Divide), kept upright at full height" },
  blockfall: { mode: "tall", why: "a tall well of falling pieces: kept upright at full height, the cabinet glow carried to the sides" },
  storm: { mode: "tall", why: "a top-down storm plain (The Storm), kept upright at full height, the night carried to the sides" },
  chargebank: { mode: "tall", why: "two meters over two pads (Charge & Bank), kept upright at full height" },
  circuit: { mode: "tall", why: "a 6 × 8 board of wire tiles (Circuit Duel), kept upright at full height" },
  goldrush: { mode: "tall", why: "a tall cave seen side-on, the camera following the digger down: kept upright at full height" },
  stampede: { ...BEHIND, why: "a road seen from behind the squad, running away up the screen: kept upright at full height" },
  touchdown: { mode: "tall", why: "a lander seen side-on, the pad at the foot: kept upright at full height, the night sky carried to the sides" },
  fragile: { mode: "tall", why: "globes flicked from the floor up to a ring at the top: kept upright at full height, the hall carried to the sides" },
  bringdown: { mode: "tall", why: "a tall street plan seen from above: kept upright at full height, the city carried to the sides" },
  swallow: { mode: "tall", why: "a top-down star system, the camera on the hole: kept upright at full height, the sky carried to the sides" },
  flail: { mode: "tall", why: "a top-down arena, enemies in from every edge: kept upright at full height, the nebula carried to the sides" },
  reactor: { mode: "tall", why: "a control room seen face on (the core, its machines, the gauges and the key band): kept upright at full height" },
  // Arcade: side-on and behind-camera worlds, kept upright at full height
  racing: { ...BEHIND, maxWorldWidth: APEX_DESKTOP_WORLD_W, why: "behind-camera view; on desktop its world capped at 340×634, centred, with its static backdrop beside it, for 60 fps" },
  homerun: BEHIND,
  alleyroll: { ...BEHIND, why: "the funfair lane seen from the player's end: kept upright at full height, the alley carried to the sides" },
  downhill: { mode: "tall", why: "the slalom seen from behind the skier (a chase camera down the hill): kept upright at full height, the view carried past the world's edges" },
  slipstream: { mode: "tall", why: "the velodrome seen from behind your bike (a chase camera round the banked track): kept upright at full height, the view carried past the world's edges" },
  outpost: { mode: "tall", why: "the outpost seen from high above at three-quarters: upright at full height, the violet rock carried out to the sides" },
  freekick: BEHIND,
  puckrush: { ...BEHIND, why: "the arena table seen low from behind your end: kept upright at full height, the arena carried to the sides" },
  bullseye: BEHIND,
  // Swerve (swerveRev 6, the space race; the rock field before it): the chase camera behind the ship, the nebula carried to the sides.
  swerve: { ...BEHIND, why: "chase camera behind the ship: kept upright at full height, the nebula carried to the sides" },
  bintoss: SIDE,
  hover: SIDE,
  skyline: SIDE,
  flip: SIDE,
  inkbridge: SIDE,
  swing: SIDE,
  slice: SIDE,
  bubble: { mode: "tall", why: "shooter aiming up from the bottom: kept upright" },
  beat: { mode: "tall", why: "notes fall down lanes to the bottom: kept upright" },
  breaker: PORTRAIT,
  rally: PORTRAIT,
  pinball: PORTRAIT,
  wavefront: PORTRAIT,
  burst: PORTRAIT,
  balltrack: { mode: "tall", why: "cups and marbles read top to bottom: kept upright" },
  // Retired to practice
  steady: { mode: "tall", why: "practice only: kept upright" },
  dual: { mode: "tall", why: "practice only: kept upright" },
  ricochet: { mode: "tall", why: "a two-wall climb up a tall tower: upright at full height, the temple wall and night sky carried on beside it" },
  vertigo: { mode: "tall", why: "the chase camera behind the ball down the sky course: upright at full height, the dusk carried out to the sides" },
  pastlives: { mode: "tall", why: "a deck seen from above, taller than wide: upright at full height, the deck carried out to the sides" },
  sender: { mode: "tall", why: "ships at the top and the city at the foot, the missiles fall between: upright at full height, the emerald sky and the ground carried out to the sides" },
  bastion: { mode: "tall", why: "first person from behind the wall: upright at full height, the dusk carried out to the sides" },
  rooftop: SIDE,
  junction: { mode: "tall", why: "practice only: kept upright" },
  snip: { mode: "tall", why: "practice only, hanging fruit falls down: kept upright" },
  hotfloor: { mode: "tall", why: "practice only: kept upright" },
};

export function desktopModeOf(type: PuzzleType | undefined): DesktopModeInfo | null {
  return type ? (DESKTOP_MODES[type] ?? null) : null;
}

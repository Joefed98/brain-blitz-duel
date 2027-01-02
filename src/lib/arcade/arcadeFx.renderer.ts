/**
 * The shared arcade success layer: particle bursts, screen shake, glow, flash,
 * score pops, combo/streak pop-ups and the big level / wave / full-clear
 * celebration, for every arcade game.
 *
 * Presentation only. A game declares its world (theme) and its success events
 * as plain reads of counters its sim already keeps; `arcadeFx` compares those
 * counters with the previous frame drawn on the same canvas and paints. It never
 * writes to state, never touches inputs, audio or scoring, and is never
 * imported by a sim or the server.
 *
 * Animation runs on a per-canvas presentation clock (like the pool-death sinks),
 * not the sim tick, so a celebration fired on a run's final tick still plays out
 * while the frozen last frame is on screen. Event detection keys off the sim
 * tick: a rewind (new run, replay, intro demo loop) resets the memory, and the
 * first frame a canvas sees never fires, so a one-frame reveal backdrop stays
 * still.
 *
 * Budget: at most ARCADE_FX_MAX_PARTICLES particles, ARCADE_FX_MAX_LIGHTS
 * lights and ARCADE_FX_MAX_POPS text pops per canvas, positions computed in closed form from age (no per-frame
 * integration or allocation), no shadowBlur, glow from one cached sprite per
 * colour. Shake is at most ARCADE_FX_SHAKE_PX world pixels and is reserved for
 * clear/final moments; reduced motion turns off shake, flash and movement.
 *
 * Misses (Polish 1, 24 Oct 2026): a spec's `misses` are the counterpart of its
 * success events, read the same way from counters the sim keeps (a life lost,
 * a crash, a miss). Each paints a brief, faint red pulse round the world's edge
 * (ARCADE_FX_MISS_MS, never a full-screen flash) and, where the game names a
 * point, a small puff (a pixel crack on Retro screens) there. Sound stays the
 * game's own; with reduced motion the edge holds still and the puff only fades.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { retroTextFloorFor } from "./retroScale";
import { edgelessGame } from "./success.renderer";
import { arcadeFeelRule, type FeelParticle } from "@/lib/feel/arcadeFeel";
import { RUN_END_HOLD, takeRunEnd } from "@/lib/feel/runEnd";
import { hitStopMayStart, hitStopMs } from "@/lib/feel/hitStop";
import { feelLive } from "@/lib/feel/live";
import { demoCuts } from "./demoFeed";

export type ArcadeWorld =
  | "retro"
  | "space"
  | "realworld"
  | "kitchen"
  | "fairground"
  | "underwater"
  | "cavelava"
  | "orchard"
  | "toybox"
  | "gem"
  | "cards";

export type FxParticleShape =
  "pixel" | "star" | "confetti" | "drop" | "bubble" | "ember" | "leaf" | "diamond";

export interface ArcadeWorldTheme {
  label: string;
  /** Main celebration colour. */
  primary: string;
  /** Second colour mixed into bursts and confetti. */
  secondary: string;
  /** Light accent for rings, flashes and text highlights. */
  highlight: string;
  /** Text fill for pops and banners. */
  text: string;
  /** Text outline for legibility on any background. */
  outline: string;
  particle: FxParticleShape;
  font: string;
  /** Text weight for pops and banners (700 unless the face asks for more). */
  weight?: number;
}

const MONO = "'JetBrains Mono', ui-monospace, monospace";
/**
 * Banners and pops on every world but Retro and Space (Polish 1): Archivo 800, the
 * self-hosted face of the tab pages (polish-layout/app-pages.css, preloaded by the
 * root). It replaced "Fredoka"/"Nunito", which nothing ever loaded.
 */
export const ARCADE_FX_DISPLAY_FONT = "'Archivo', system-ui, sans-serif";
const DISPLAY = ARCADE_FX_DISPLAY_FONT;
const DISPLAY_WEIGHT = 800;

/** One theme per arcade world; colours echo each world's existing renderer palette. */
export const ARCADE_WORLD_THEMES: Record<ArcadeWorld, ArcadeWorldTheme> = {
  retro: {
    label: "Retro",
    primary: "#3DFFE0",
    secondary: "#FF4DFF",
    highlight: "#FFD84A",
    text: "#F4FFF8",
    outline: "#000000",
    particle: "pixel",
    font: "'Press Start 2P', ui-monospace, monospace",
  },
  space: {
    label: "Space",
    primary: "#7FD8FF",
    secondary: "#B98CFF",
    highlight: "#FFE58A",
    text: "#F2F6FF",
    outline: "#05081A",
    particle: "star",
    font: MONO,
  },
  realworld: {
    label: "Real World",
    primary: "#FFC93C",
    secondary: "#3DDC84",
    highlight: "#FFFFFF",
    text: "#FFFFFF",
    outline: "#1B2433",
    particle: "confetti",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  kitchen: {
    label: "Kitchen",
    primary: "#FF6B4A",
    secondary: "#FFD166",
    highlight: "#FFF4E0",
    text: "#F6EEE2",
    outline: "#3A2418",
    particle: "drop",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  fairground: {
    label: "Fairground",
    primary: "#FFD27A",
    secondary: "#D9363E",
    highlight: "#F4EDE0",
    text: "#F7F7F8",
    outline: "#1B1330",
    particle: "confetti",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  underwater: {
    label: "Underwater",
    primary: "#F5C542",
    secondary: "#7FE3FF",
    highlight: "#CFE8F5",
    text: "#EAF4FA",
    outline: "#06172E",
    particle: "bubble",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  cavelava: {
    label: "Cave & Lava",
    primary: "#FF8A3C",
    secondary: "#FFD84A",
    highlight: "#FFF1C2",
    text: "#FFF4E8",
    outline: "#1A0B06",
    particle: "ember",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  orchard: {
    label: "Orchard",
    primary: "#F2C14E",
    secondary: "#E2483D",
    highlight: "#FFF6D6",
    text: "#FFFDF2",
    outline: "#2E3B1C",
    particle: "leaf",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  toybox: {
    label: "Toybox",
    primary: "#D4A84A",
    secondary: "#4FA3E0",
    highlight: "#FFF1CF",
    text: "#FFF8EC",
    outline: "#2B1A0E",
    particle: "star",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  gem: {
    label: "Gemstone",
    primary: "#FFD84A",
    secondary: "#FF6FD8",
    highlight: "#FFFFFF",
    text: "#FFFFFF",
    outline: "#1A1030",
    particle: "diamond",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
  // Cards & Board (30 Oct 2026): table gold and card-room pink.
  cards: {
    label: "Cards & Board",
    primary: "#F2C75C",
    secondary: "#FF6FA8",
    highlight: "#FFF4D6",
    text: "#FFFFFF",
    outline: "#14110C",
    particle: "confetti",
    font: DISPLAY,
    weight: DISPLAY_WEIGHT,
  },
};

/**
 * Success-text colours, one per arcade game (keyed by puzzle type id), in that
 * game's own world colours: neon on the Retro screens, lava orange in Cave &
 * Lava, sea blues under water and so on. The fill is bright and the outline
 * near-black (contrast at least 7:1, checked by arcade-fx-check), so the text
 * reads on any part of the game's background. An event's own `colour` (a gold
 * star, a fireball) still wins for its text.
 */
export const ARCADE_FX_TEXT_COLOURS: Record<string, { fill: string; outline: string }> = {
  // Retro: neon.
  hover: { fill: "#3DFFE0", outline: "#000000" },
  breaker: { fill: "#7DF9FF", outline: "#000000" },
  rally: { fill: "#4BFF7A", outline: "#000000" },
  beat: { fill: "#FF6BFF", outline: "#000000" },
  snake: { fill: "#B6FF3D", outline: "#000000" },
  burst: { fill: "#FFE14A", outline: "#000000" },
  // Space: starlight and gold.
  wavefront: { fill: "#8FDFFF", outline: "#05081A" },
  orbit: { fill: "#FFE58A", outline: "#05081A" },
  // Real World: road-sign yellow, signal green, rainbow gold.
  skyline: { fill: "#FFC93C", outline: "#1B2433" },
  cross: { fill: "#FFE04A", outline: "#1B2433" },
  junction: { fill: "#5BE38E", outline: "#13241A" },
  inkbridge: { fill: "#FFD54B", outline: "#24333C" },
  // Kitchen: tomato and butter.
  slice: { fill: "#FF9F70", outline: "#2A170E" },
  reactor: { fill: "#22E4FF", outline: "#06202A" },
  // Fairground: bulb gold and candy pink.
  bintoss: { fill: "#FFD27A", outline: "#1B1330" },
  bullseye: { fill: "#FF9BB0", outline: "#1B1330" },
  // Underwater: sea blues.
  bubble: { fill: "#7FE3FF", outline: "#06172E" },
  // Cave & Lava: lava orange.
  flip: { fill: "#FF9A45", outline: "#1A0B06" },
  swing: { fill: "#FF8A3C", outline: "#1A0B06" },
  // Orchard: harvest gold.
  snip: { fill: "#F7CD5A", outline: "#2E3B1C" },
  // Toybox: polished brass and toy blue.
  tilt: { fill: "#FFCB5C", outline: "#2B1A0E" },
  balltrack: { fill: "#8CCBFF", outline: "#2B1A0E" },
  wordfall: { fill: "#FFCB5C", outline: "#2B1A0E" },
  // Gemstone: gem pink.
  matchup: { fill: "#FF8FE0", outline: "#1A1030" },
  // Retro Pinball: bumper magenta.
  pinball: { fill: "#FF7AE6", outline: "#000000" },
  // Cards & Board: table gold.
  minesweeper: { fill: "#F2C75C", outline: "#0B0D11" },
  mahjong: { fill: "#F2C75C", outline: "#160D07" },
  // Sports: floodlight gold.
  homerun: { fill: "#F2C75C", outline: "#0A0D16" },
  freekick: { fill: "#F2C75C", outline: "#0A0D16" },
  racing: { fill: "#FFC46B", outline: "#1A0F08" },
  // Cards & Board: the felt's gold on navy.
  freecell: { fill: "#F2C75C", outline: "#0A1736" },
  tripeaks: { fill: "#F2C75C", outline: "#0A1736" },
  pokersquares: { fill: "#F2C75C", outline: "#0A1736" },
  fivehands: { fill: "#F2C75C", outline: "#0A1736" },
  // Bastion (1 Nov 2026): warm dusk white over a dark battlefield.
  bastion: { fill: "#FFE7B8", outline: "#140A12" },
  pyramid: { fill: "#F2C75C", outline: "#0A1736" },
  golfsol: { fill: "#F2C75C", outline: "#0A1736" },
  rummy: { fill: "#F2C75C", outline: "#0A1736" },
  // Night Shift: torch amber on the night floor.
  nightshift: { fill: "#FFCE76", outline: "#070A12" },
  // Muggins: the baize's gold on deep green.
  muggins: { fill: "#F2C75C", outline: "#062012" },
  // Sports (30 Oct 2026): flag-pin white on the night terrace, pocket chrome on the cloth, the gold of your handles.
  minigolf: { fill: "#F4F1E4", outline: "#0E1A10" },
  pool: { fill: "#FFE7A8", outline: "#0B1A12" },
  curling: { fill: "#FFD45C", outline: "#0A1220" },
  // Blockfall: Retro cyan on the cabinet's navy. Alley Roll: the scoreboard's warm gold on dark wood.
  blockfall: { fill: "#7CF7FF", outline: "#04101C" },
  alleyroll: { fill: "#FFD27A", outline: "#1A0F08" },
  // Vertigo (Dec 2026): the gate's gold on the dusk sky's deep violet.
  vertigo: { fill: "#FFD98A", outline: "#140A30" },
  // Outpost (Dec 2026): the core’s gold on the violet rock’s deepest shade.
  outpost: { fill: "#FFD27A", outline: "#0A0820" },
  // Ricochet (the ninja wall-climb): lantern gold on the night sky.
  ricochet: { fill: "#FFD86B", outline: "#070A18" },
  // Downhill (Dec 2026): the HUD's gold on the night mountain.
  downhill: { fill: "#FFD45C", outline: "#0A1220" },
  // Slipstream (Dec 2026): the HUD's gold on the dark velodrome.
  slipstream: { fill: "#FFE08A", outline: "#0A0F1C" },
  // Stampede (27 Dec 2026): Joulz gold on the canyon's burnt umber.
  stampede: { fill: "#F2C75C", outline: "#2C1208" },
  // The Storm (Joulz, 18 Dec 2026): Joulz gold on black.
  storm: { fill: "#F2C75C", outline: "#07070A" },
  // Charge & Bank (Joulz, 18 Dec 2026): Joulz gold on black.
  chargebank: { fill: "#F2C75C", outline: "#07070A" },
  // Circuit Duel (Joulz, 18 Dec 2026): Joulz gold on black.
  circuit: { fill: "#F2C75C", outline: "#07070A" },
  // Puck Rush (Dec 2026): the goal lamp's gold on the arena's night navy.
  puckrush: { fill: "#FFD98A", outline: "#06122A" },
  // Swerve (swerveRev 2, the rock field): the shards' teal on deep space.
  swerve: { fill: "#6FFFE6", outline: "#0A0620" },
  // Gold Rush (Dec 2026): nugget gold on the cave's dark.
  goldrush: { fill: "#FFD84A", outline: "#0A0610" },
  // Touchdown (Retro, Dec 2026): pad-lamp gold on the pixel night.
  touchdown: { fill: "#FFD84A", outline: "#03021A" },
  // Bring It Down (Strategy, 27 Dec 2026): the chain's gold on the teal of dusk.
  bringdown: { fill: "#FFD45E", outline: "#06282E" },
  // Past Lives and Return to Sender (27 Dec 2026): gold on the deck's and the night sky's deepest shade.
  pastlives: { fill: "#FFD98A", outline: "#07061A" },
  sender: { fill: "#FFD98A", outline: "#0A0618" },
  // Swallow the Sun and Flail (Retro, Dec 2026): star gold on violet space, ember on blue.
  swallow: { fill: "#FFE3A0", outline: "#1A0703" },
  flail: { fill: "#FFC890", outline: "#120507" },
  // The Divide (Joulz, Dec 2026): pale gold on the smoked glass.
  divide: { fill: "#F6E2AB", outline: "#06080F" },
  // One Bolt and Hit Me (27 Dec 2026): the bolt's gold on the hall's night, the guns' gold on the felt.
  onebolt: { fill: "#FFD45E", outline: "#060A18" },
  hitme: { fill: "#FFD45E", outline: "#04140D" },
  // All-Rounder (Sports, 2 Jan 2027): pale gold on the stadium night.
  allrounder: { fill: "#FFE08A", outline: "#060B1E" },
};

/**
 * The success-text colours for a spec's game id; revision ids carry a number
 * suffix (orbit3) and share their game's colours.
 */
export function arcadeFxTextColours(game: string): { fill: string; outline: string } | undefined {
  return ARCADE_FX_TEXT_COLOURS[game] ?? ARCADE_FX_TEXT_COLOURS[game.replace(/\d+$/, "")];
}

/**
 * pop      — a single success: small burst and a rising "+1" style pop.
 * perfect  — a precise success (perfect drop, bullseye): bigger burst, ring glow.
 * streak   — a run of successes reached a milestone: banner pop-up and edge glow.
 * combo    — a multiplier/cascade grew: banner pop-up "COMBO ×n".
 * clear    — a level, maze, wave or board stage completed: flash, shake, big burst, banner.
 * final    — the whole run cleared (every level / wave / target): the biggest moment, with confetti.
 */
export type ArcadeFxKind = "pop" | "perfect" | "streak" | "combo" | "clear" | "final";

export interface ArcadeFxPoint {
  x: number;
  y: number;
}

export interface ArcadeFxEvent<S> {
  kind: ArcadeFxKind;
  /** A counter the sim already keeps; the event fires when it rises. Read only. */
  count: (state: S) => number;
  /** Where it happened, in the coordinates the wrapped draw uses; default: the centre. */
  at?: (state: S) => ArcadeFxPoint | null | undefined;
  /** Pop/banner text; null for none. Default by kind ("+n", "COMBO ×n", "CLEAR!"…). */
  label?: (state: S, count: number, delta: number) => string | null;
  /** Fire only when the counter crosses a multiple of this (streak milestones). */
  every?: number;
  /** Fire only once the counter is at least this. */
  min?: number;
  /** Fire only when the counter rose by at least this much in one frame (a big pop or drop). */
  minDelta?: number;
  /** Extra gate read from state at the moment the counter rises. */
  when?: (state: S) => boolean;
  /** Override the theme colour for this event. */
  colour?: (state: S) => string | undefined;
  /**
   * Also blink a two-colour neon border round the edge of the world (three
   * quick pulses). Edge only, never over the play area.
   */
  neon?: boolean;
  /**
   * Also race a colour band along the top and bottom edges (a light chase) for
   * a wave or stage clear. Edge only, never over the play area.
   */
  sweep?: boolean;
  /**
   * Text only at the event's place: no particle burst, ring or lights there
   * (Gemstone, where bursts over the gems read as bubbles). The pop or banner,
   * edge glow, arena glow and flash still play.
   */
  textOnly?: boolean;
  /**
   * Also release a short burst of soft coloured lights (glow orbs that spread
   * from `at` and fade within ARCADE_FX_LIGHTS_MS), cycling these colours.
   */
  lights?: readonly string[];
  /** Scale the pop/banner text (1 = the kind's default size). */
  textScale?: number;
  /**
   * A molten pop (Roofbound's PERFECT landing, 3 Nov 2026): bold neon orange text with a white-hot top, a soft
   * orange glow and a few short drips running off its foot, gone in ARCADE_FX_MOLTEN_MS. Pops only; pair it with
   * `textOnly` for no burst. Under reduced motion it neither rises nor drips; reduced effects drop the glow.
   */
  molten?: boolean;
  /**
   * While this event's text is up, give the arena a slight pulsing glow round
   * its edges, alternating these colours. Edge only, never over the play area.
   */
  arenaGlow?: readonly string[];
  /**
   * Polish G: cabinet lights round the arena border and in its corners (Retro
   * games). Small bulbs on the edge only, never over the play area.
   */
  bulbs?: ArcadeFxBulbs<S>;
}

/**
 * Border-light patterns (Polish G), so no two Retro games light up alike:
 *  flash — every other bulb blinks, the two sets swapping, corners strongest;
 *          `heat` (0…1) lights more bulbs, brighter, blinking faster and longer.
 *  chase — bright heads with fading tails run once round the border, each
 *          corner pulsing as a head passes it.
 *  step  — the whole border flashes in one colour, the next colour of the
 *          cycle each time the counter rises (colour = count mod cycle).
 *  ripple — two light fronts run both ways round the border from the point of
 *          the edge nearest the event (`at`), cycling colours band by band
 *          behind them, and meet on the far side (Pinball); strong sends a
 *          second pair after the first.
 */
export interface ArcadeFxBulbs<S> {
  pattern: "flash" | "chase" | "step" | "ripple";
  colours: readonly string[];
  /** Read from state when the event fires: the tension, 0…1 (flash only). */
  heat?: (state: S) => number;
  /** A milestone: longer, stronger lights (and for chase, more heads). */
  strong?: boolean;
  /** Brightness scale for every bulb and stroke, 0…1 (default 1): Hover's barrier steps are faint (Tuning F). */
  level?: number;
}

/**
 * A mistake moment (Polish 1): a counter the sim already keeps that rises on a
 * miss, a life lost or a crash. Read only, like an event's `count`.
 */
export interface ArcadeFxMiss<S> {
  count: (state: S) => number;
  /**
   * Where it happened, for the puff; none for the edge pulse alone. `before` is
   * the state drawn on the previous frame (a lost ball's last place).
   */
  at?: (state: S, before: S | null) => ArcadeFxPoint | null | undefined;
  /** Extra gate read from state at the moment the counter rises. */
  when?: (state: S) => boolean;
}

export interface ArcadeFxSpec<S> {
  /** Stable game id; also the memory key on the canvas. */
  game: string;
  world: ArcadeWorld;
  /** Size of the coordinate space the wrapped draw paints in. */
  width: number;
  height: number;
  events: readonly ArcadeFxEvent<S>[];
  /** Mistake moments (Polish 1): the red edge pulse and a puff at the miss. */
  misses?: readonly ArcadeFxMiss<S>[];
  /** False for aim/draw games where even a 2 px shake would mislead a finger. */
  shake?: boolean;
  /** Clip effects to this rectangle (default: the whole width × height). */
  clip?: { x: number; y: number; w: number; h: number };
  /**
   * Keep pop and banner text at least this many px inside the clip, clear of
   * frame art and HUD drawn along the world's edge (default 0). Text only.
   */
  textInset?: number;
  /**
   * How width × height maps onto the canvas size passed to the wrapped draw:
   * centred uniform "fit" (default), "stretch" per axis, or "world" when the
   * caller has already applied the world transform.
   */
  fit?: "fit" | "stretch" | "world";
  /**
   * The Strategy overhaul (15 Nov 2026, display only): the world y every pop and banner's text is drawn at, a strip
   * clear of the board (beside the counters), so no text lands over the board while a game runs. Particles, rings and
   * lights still start where the event happened. Absent: text where each event says (the default for every other game).
   */
  textBand?: number;
  /** With textBand: the world x every word is centred on (absent: banners centred, pops kept near their event). */
  textX?: number;
  /**
   * The Action overhaul, stage 2 (15 Nov 2026, Joe: no glowing edges): false draws no edge glow on a perfect, streak,
   * combo, clear or final moment. The six Action games (ACTION_EDGELESS_GAMES in success.renderer.ts) are edgeless
   * whatever this says; every other game keeps its edge glow unless it sets false.
   */
  edgeGlow?: boolean;
  /**
   * The edge glow's replacement on an edgeless game: called each frame for the moment's life (ARCADE_FX_MOMENT_MS,
   * the edge glow's old window) to draw an effect on the thing that happened, in the spec's coordinates and inside its
   * clip, after the world and before the pops. Display only: read the moment, never write state.
   */
  moment?: (ctx: CanvasRenderingContext2D, moment: ArcadeFxMoment) => void;
}

/** A success moment handed to an edgeless spec's `moment` hook. */
export interface ArcadeFxMoment {
  kind: Exclude<ArcadeFxKind, "pop">;
  /** Where it happened (the event's `at`, else the centre), in the spec's coordinates. */
  x: number;
  y: number;
  /** The event's colour (perfect) or the world's primary. */
  colour: string;
  /** Milliseconds since the moment, and its share of ARCADE_FX_MOMENT_MS (0…1). */
  ageMs: number;
  p: number;
  /** Reduced motion (draw it still) and reduced effects (draw it lighter). */
  still: boolean;
  lite: boolean;
}

/** How long a success moment's edge glow (or, edgeless, its `moment` hook) lasts. */
export const ARCADE_FX_MOMENT_MS = 600;

/** True when a spec draws no edge glow: an Action game's, or one that sets `edgeGlow: false`. */
export function arcadeFxEdgeless(spec: { game: string; edgeGlow?: boolean }): boolean {
  return spec.edgeGlow === false || edgelessGame(spec.game);
}

export const ARCADE_FX_MAX_PARTICLES = 40;
export const ARCADE_FX_MAX_POPS = 4;
/** A molten pop's life (ms): about 0.6 s. */
export const ARCADE_FX_MOLTEN_MS = 600;
export const ARCADE_FX_SHAKE_PX = 2;
/** Light-burst budget per canvas and how long one burst lasts. */
export const ARCADE_FX_MAX_LIGHTS = 14;
export const ARCADE_FX_LIGHTS_MS = 750;
/** Border lights (Polish G): spacing between bulbs (world px) and how long each pattern runs. */
export const ARCADE_FX_BULB_GAP = 24;
export const ARCADE_FX_FLASH_MS = [480, 900] as const;
export const ARCADE_FX_CHASE_MS = 950;
export const ARCADE_FX_STEP_MS = [420, 900] as const;
export const ARCADE_FX_RIPPLE_MS = [620, 1000] as const;
/** The miss moment (Polish 1): the red edge pulse's length and peak opacity, the puff's life and its budget. */
export const ARCADE_FX_MISS_MS = 200;
export const ARCADE_FX_MISS_ALPHA = 0.32;
export const ARCADE_FX_MISS_RED = "#FF3B3B";
export const ARCADE_FX_PUFF_MS = 420;
export const ARCADE_FX_MAX_PUFFS = 3;

interface FxTiming {
  particles: number;
  spread: number;
  life: number;
  popSize: number;
  popLife: number;
  flash: number;
  shake: number;
  ring: boolean;
  banner: boolean;
}

const KIND: Record<ArcadeFxKind, FxTiming> = {
  pop: {
    particles: 6,
    spread: 26,
    life: 520,
    popSize: 13,
    popLife: 700,
    flash: 0,
    shake: 0,
    ring: false,
    banner: false,
  },
  perfect: {
    particles: 10,
    spread: 38,
    life: 650,
    popSize: 16,
    popLife: 900,
    flash: 0,
    shake: 0,
    ring: true,
    banner: false,
  },
  streak: {
    particles: 8,
    spread: 34,
    life: 650,
    popSize: 18,
    popLife: 1000,
    flash: 0,
    shake: 0,
    ring: false,
    banner: true,
  },
  combo: {
    particles: 8,
    spread: 34,
    life: 650,
    popSize: 18,
    popLife: 900,
    flash: 0,
    shake: 0,
    ring: true,
    banner: true,
  },
  clear: {
    particles: 22,
    spread: 70,
    life: 900,
    popSize: 24,
    popLife: 1300,
    flash: 0.26,
    shake: 260,
    ring: true,
    banner: true,
  },
  final: {
    particles: 30,
    spread: 95,
    life: 1300,
    popSize: 28,
    popLife: 1800,
    flash: 0.34,
    shake: 320,
    ring: true,
    banner: true,
  },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  born: number;
  life: number;
  size: number;
  colour: string;
  spin: number;
  /** A feel particle (lane C): drawn in its own shape instead of the world's. */
  shape?: FeelParticle;
}

interface Pop {
  text: string;
  x: number;
  y: number;
  born: number;
  life: number;
  size: number;
  colour: string;
  banner: boolean;
  outline: string;
  /** A molten pop (ArcadeFxEvent.molten) and its seed for the drips. */
  molten?: boolean;
  seed?: number;
}

interface Light {
  x: number;
  y: number;
  dx: number;
  dy: number;
  born: number;
  radius: number;
  colour: string;
}

interface Ring {
  x: number;
  y: number;
  born: number;
  life: number;
  radius: number;
  colour: string;
}

interface Puff {
  x: number;
  y: number;
  born: number;
  seed: number;
}

interface Memory {
  tick: number;
  /** The intro demo's cut it was started at (demoFeed.ts; a live round has none). */
  cut: number;
  counts: number[];
  missCounts: number[];
  /** The state drawn last frame (for a miss's `before`). */
  last: unknown;
  missAt: number;
  puffs: Puff[];
  particles: Particle[];
  pops: Pop[];
  rings: Ring[];
  lights: Light[];
  flashAt: number;
  flashAlpha: number;
  flashColour: string;
  shakeAt: number;
  shakeMs: number;
  edgeAt: number;
  edgeColour: string;
  edgeKind: Exclude<ArcadeFxKind, "pop">;
  edgeX: number;
  edgeY: number;
  neonAt: number;
  sweepAt: number;
  arenaAt: number;
  arenaMs: number;
  arenaColours: readonly string[];
  bulbsAt: number;
  bulbsMs: number;
  bulbs: { pattern: ArcadeFxBulbs<unknown>["pattern"]; colours: readonly string[]; heat: number; step: number; strong: boolean; origin: number; level: number } | null;
  seed: number;
  /**
   * Hit-stop (lane C, lib/feel/hitStop.ts): the picture holds from holdAt for holdMs, drawn from holdImage (the
   * canvas as it was on the moment's frame, taken once the world was drawn). holdTake asks for that copy this frame.
   */
  holdAt: number;
  holdMs: number;
  holdTake: boolean;
  holdImage: CanvasImageSource | null;
}

const memories = new WeakMap<object, Map<string, Memory>>();

/** Per game: when (the layer's clock, ms) the latest of its own moments (a banner, a big border flash, a miss's flash)
 *  ends. Stage 12 (5 Dec 2026, Joe's rule): a game's own moment plays first and in full; a new finish waits for it. */
const momentUntil = new Map<string, number>();
/** Notes a game's own moment lasting until `until` (the layer's clock). Display only. */
export function arcadeFxNoteMoment(game: string, until: number): void {
  momentUntil.set(game, Math.max(momentUntil.get(game) ?? 0, until));
}
/** When the game's latest own moment ends, on the layer's clock (0: none yet). */
export function arcadeFxMomentUntil(game: string): number {
  return momentUntil.get(game) ?? 0;
}
/** The shared success layer's clock (ms). */
export function arcadeFxNow(): number {
  return clock();
}

let clock: () => number = () =>
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();

/**
 * The world's visible part on the arena (P4, desktop size PR 1, 28 Nov 2026; lib/gameFrame/hudBands.ts): with a HUD
 * band cut, the strip above `top` and below `bottom` (world units from the world's top and foot) is out of view, so the
 * layer's frame effects (the flash, the edge and neon frames, the arena glow, the colour sweep, the border bulbs and the
 * miss pulse) follow the visible edge. 0 and 0 everywhere else, where every frame effect is drawn exactly as before.
 * Particles, rings, pops and banners keep their places. Display only.
 */
let visibleInset = { top: 0, bottom: 0 };
export function withArcadeFxInset<T>(top: number, bottom: number, draw: () => T): T {
  const previous = visibleInset;
  visibleInset = { top: Math.max(0, top), bottom: Math.max(0, bottom) };
  try {
    return draw();
  } finally {
    visibleInset = previous;
  }
}

/**
 * A cut band this deep (world units; only Tilt's, 130 and 175) holds the burst's particles inside the visible table:
 * their centres keep ARCADE_FX_BAND_PAD from the visible edge, so a particle and its stroke (up to 11.2 units round the
 * centre, measured by hud-bands-check) never reach into the band. Shallower bands (Meteor, Breaker, Pinball, Gemstone,
 * Mahjong) are measured against what the game draws and leave every particle where it was.
 */
const ARCADE_FX_HOLD_BAND = 100;
const ARCADE_FX_BAND_PAD = 14;

/** The part of the effects' clip that is on screen (the clip itself when nothing is cut). */
function visibleFrame(spec: { height: number }, clip: { x: number; y: number; w: number; h: number }): { x: number; y: number; w: number; h: number } {
  if (!visibleInset.top && !visibleInset.bottom) return clip;
  const y0 = Math.max(clip.y, visibleInset.top);
  const y1 = Math.min(clip.y + clip.h, spec.height - visibleInset.bottom);
  return y1 > y0 ? { x: clip.x, y: y0, w: clip.w, h: y1 - y0 } : clip;
}

/** Test hook: drive the presentation clock by hand. Returns a restore function. */
export function setArcadeFxClock(next: () => number): () => void {
  const previous = clock;
  clock = next;
  return () => {
    clock = previous;
  };
}

/** Small integer hash, so particle spreads repeat for the same event (no Math.random). */
function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

function memoryFor(ctx: object): Map<string, Memory> {
  let map = memories.get(ctx);
  if (!map) {
    map = new Map();
    memories.set(ctx, map);
  }
  return map;
}

function freshMemory(tick: number, counts: number[], missCounts: number[], last: unknown): Memory {
  return {
    tick,
    cut: demoCuts(),
    counts,
    missCounts,
    last,
    missAt: -Infinity,
    puffs: [],
    particles: [],
    pops: [],
    rings: [],
    lights: [],
    flashAt: -Infinity,
    flashAlpha: 0,
    flashColour: "#FFFFFF",
    shakeAt: -Infinity,
    shakeMs: 0,
    edgeAt: -Infinity,
    edgeColour: "#FFFFFF",
    edgeKind: "perfect",
    edgeX: 0,
    edgeY: 0,
    neonAt: -Infinity,
    sweepAt: -Infinity,
    arenaAt: -Infinity,
    arenaMs: 0,
    arenaColours: [],
    bulbsAt: -Infinity,
    bulbsMs: 0,
    bulbs: null,
    seed: 1,
    holdAt: -Infinity,
    holdMs: 0,
    holdTake: false,
    holdImage: null,
  };
}

function defaultLabel(kind: ArcadeFxKind, count: number, delta: number): string | null {
  switch (kind) {
    case "pop":
      return `+${delta}`;
    case "perfect":
      return "PERFECT";
    case "streak":
      return `STREAK ${count}`;
    case "combo":
      return `COMBO ×${count}`;
    case "clear":
      return "CLEAR!";
    case "final":
      return "FULL CLEAR!";
  }
}

function spawn<S>(
  m: Memory,
  spec: ArcadeFxSpec<S>,
  event: ArcadeFxEvent<S>,
  state: S,
  count: number,
  delta: number,
  now: number,
  still: boolean,
): void {
  const theme = ARCADE_WORLD_THEMES[spec.world];
  const t = KIND[event.kind];
  const point = event.at?.(state) ?? { x: spec.width / 2, y: spec.height / 2 };
  const colour = event.colour?.(state) ?? (event.kind === "pop" ? theme.primary : theme.highlight);
  const seed = (m.seed = (m.seed + 1) | 0);
  const big = event.kind === "clear" || event.kind === "final";
  const textColours = arcadeFxTextColours(spec.game);
  // Every banner but the small "+n" pop is the game's own moment (arcadeFxMomentUntil).
  if (event.kind !== "pop") arcadeFxNoteMoment(spec.game, now + t.popLife);

  const n = event.textOnly ? 0 : still ? Math.min(3, t.particles) : t.particles;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + hash(seed, i) * 0.9;
    const speed = (0.45 + hash(seed, i + 97) * 0.55) * t.spread;
    m.particles.push({
      x: point.x,
      y: point.y,
      vx: still ? 0 : Math.cos(angle) * speed,
      vy: still ? 0 : Math.sin(angle) * speed - (big ? 20 : 8),
      gravity: still ? 0 : big ? 60 : 40,
      born: now,
      life: t.life * (0.75 + hash(seed, i + 31) * 0.25),
      size: (big ? 3 : 2) + hash(seed, i + 7) * 2,
      colour: i % 3 === 2 ? theme.secondary : i % 3 === 1 ? colour : theme.primary,
      spin: hash(seed, i + 53) * 6 - 3,
    });
  }
  if (event.kind === "final" && !still) {
    // Confetti falls from the top edge across the width.
    const pieces = 18;
    for (let i = 0; i < pieces; i++) {
      m.particles.push({
        x: ((i + hash(seed, i + 201)) / pieces) * spec.width,
        y: -6,
        vx: (hash(seed, i + 301) - 0.5) * 30,
        vy: 30 + hash(seed, i + 401) * 50,
        gravity: 40,
        born: now + hash(seed, i + 501) * 250,
        life: 1600,
        size: 3 + hash(seed, i + 601) * 2,
        colour: i % 2 ? theme.secondary : theme.primary,
        spin: hash(seed, i + 701) * 8 - 4,
      });
    }
  }
  if (m.particles.length > ARCADE_FX_MAX_PARTICLES)
    m.particles.splice(0, m.particles.length - ARCADE_FX_MAX_PARTICLES);

  const text = event.label
    ? event.label(state, count, delta)
    : defaultLabel(event.kind, count, delta);
  if (text) {
    const banner = t.banner;
    const band = spec.textBand;
    m.pops.push({
      text,
      x: band !== undefined && spec.textX !== undefined ? spec.textX : banner ? spec.width / 2 : band !== undefined ? Math.max(spec.width * 0.25, Math.min(spec.width * 0.75, point.x)) : point.x,
      y: band !== undefined ? band : banner ? spec.height * (big ? 0.4 : 0.24) : point.y - 10,
      born: now,
      life: event.molten && !banner ? ARCADE_FX_MOLTEN_MS : t.popLife,
      size: t.popSize * (event.textScale ?? 1),
      colour: event.colour?.(state) ?? textColours?.fill ?? (big ? theme.highlight : colour),
      banner,
      outline: textColours?.outline ?? theme.outline,
      ...(event.molten && !banner ? { molten: true, seed } : {}),
    });
    if (event.arenaGlow?.length) {
      m.arenaAt = now;
      m.arenaMs = t.popLife;
      m.arenaColours = event.arenaGlow;
    }
    // A banner replaces an older banner so pop-ups never stack into a wall of text.
    if (banner) {
      for (let i = m.pops.length - 2; i >= 0; i--) if (m.pops[i]!.banner) m.pops.splice(i, 1);
    }
    // A text strip holds one line at a time: the newest replaces the rest.
    if (band !== undefined) m.pops.splice(0, m.pops.length - 1);
    if (m.pops.length > ARCADE_FX_MAX_POPS) m.pops.splice(0, m.pops.length - ARCADE_FX_MAX_POPS);
  }
  if (t.ring && !event.textOnly) {
    m.rings.push({
      x: point.x,
      y: point.y,
      born: now,
      life: big ? 700 : 450,
      radius: big ? 80 : 28,
      colour,
    });
    if (m.rings.length > 3) m.rings.shift();
  }
  if (t.flash > 0 && !still) {
    m.flashAt = now;
    m.flashAlpha = t.flash;
    m.flashColour = theme.highlight;
  }
  if (t.shake > 0 && !still && spec.shake !== false) {
    m.shakeAt = now;
    m.shakeMs = t.shake;
  }
  if (event.lights?.length && !event.textOnly) {
    // Soft lights spread from the event in an even ring with a little seeded
    // jitter; with reduced motion they glow in place and fade.
    const lights = still ? 3 : 7;
    const reach = big ? 0.55 * Math.min(spec.width, spec.height) : 70;
    for (let i = 0; i < lights; i++) {
      const angle = (i / lights) * Math.PI * 2 + hash(seed, i + 811) * 0.7;
      const dist = still ? 0 : reach * (0.6 + hash(seed, i + 911) * 0.4);
      m.lights.push({
        x: point.x,
        y: point.y,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist * 0.8,
        born: now + (still ? 0 : hash(seed, i + 1011) * 90),
        radius: (big ? 26 : 16) * (0.8 + hash(seed, i + 1111) * 0.4),
        colour: event.lights[i % event.lights.length]!,
      });
    }
    if (m.lights.length > ARCADE_FX_MAX_LIGHTS)
      m.lights.splice(0, m.lights.length - ARCADE_FX_MAX_LIGHTS);
  }
  if (event.kind !== "pop") {
    m.edgeAt = now;
    m.edgeColour = event.kind === "perfect" ? colour : theme.primary;
    m.edgeKind = event.kind;
    m.edgeX = point.x;
    m.edgeY = point.y;
  }
  if (event.neon) m.neonAt = now;
  if (event.sweep && !still) m.sweepAt = now;
  if (event.bulbs?.colours.length) {
    const b = event.bulbs;
    const heat = Math.max(0, Math.min(1, b.heat?.(state) ?? 0));
    const strong = !!b.strong;
    const ms = still
      ? 300
      : b.pattern === "chase"
        ? ARCADE_FX_CHASE_MS * (strong ? 1.25 : 1)
        : b.pattern === "step"
          ? ARCADE_FX_STEP_MS[strong ? 1 : 0]
          : b.pattern === "ripple"
            ? ARCADE_FX_RIPPLE_MS[strong ? 1 : 0]
            : ARCADE_FX_FLASH_MS[0] + (ARCADE_FX_FLASH_MS[1] - ARCADE_FX_FLASH_MS[0]) * Math.max(heat, strong ? 0.6 : 0);
    // A plain firing never cuts short a milestone that is less than half done.
    const current = m.bulbs;
    if (!(current?.strong && !strong && now - m.bulbsAt < m.bulbsMs / 2)) {
      m.bulbsAt = now;
      m.bulbsMs = ms;
      if (event.kind !== "pop") arcadeFxNoteMoment(spec.game, now + ms);
      const clip = visibleFrame(spec, spec.clip ?? { x: 0, y: 0, w: spec.width, h: spec.height });
      m.bulbs = { pattern: b.pattern, colours: b.colours, heat, step: Math.max(0, Math.floor(count)), strong, origin: borderAlong(clip, point), level: Math.max(0, Math.min(1, b.level ?? 1)) };
    }
  }
}

interface Bulb {
  x: number;
  y: number;
  /** Distance along the border, clockwise from the top-left corner. */
  along: number;
  corner: boolean;
}

const bulbRings = new Map<string, { bulbs: Bulb[]; perimeter: number }>();

/** Bulb spots round a rectangle's edge (inset 3 px), corners first-class; cached per size. */
function bulbRing(clip: { x: number; y: number; w: number; h: number }): { bulbs: Bulb[]; perimeter: number } {
  const key = `${clip.x},${clip.y},${clip.w},${clip.h}`;
  const old = bulbRings.get(key);
  if (old) return old;
  const inset = 3;
  const x0 = clip.x + inset, y0 = clip.y + inset, x1 = clip.x + clip.w - inset, y1 = clip.y + clip.h - inset;
  const w = x1 - x0, h = y1 - y0;
  const bulbs: Bulb[] = [];
  const side = (ax: number, ay: number, bx: number, by: number, len: number, start: number) => {
    const n = Math.max(1, Math.round(len / ARCADE_FX_BULB_GAP));
    for (let i = 0; i < n; i++) {
      const f = i / n;
      bulbs.push({ x: ax + (bx - ax) * f, y: ay + (by - ay) * f, along: start + len * f, corner: i === 0 });
    }
  };
  side(x0, y0, x1, y0, w, 0);
  side(x1, y0, x1, y1, h, w);
  side(x1, y1, x0, y1, w, w + h);
  side(x0, y1, x0, y0, h, w * 2 + h);
  const ring = { bulbs, perimeter: 2 * (w + h) };
  if (bulbRings.size > 16) bulbRings.clear();
  bulbRings.set(key, ring);
  return ring;
}

/** Distance along the bulb ring (clockwise from its top-left corner) of the edge point nearest `p`. */
function borderAlong(clip: { x: number; y: number; w: number; h: number }, p: ArcadeFxPoint): number {
  const inset = 3;
  const x0 = clip.x + inset, y0 = clip.y + inset, x1 = clip.x + clip.w - inset, y1 = clip.y + clip.h - inset;
  const w = x1 - x0, h = y1 - y0;
  const x = Math.max(x0, Math.min(x1, p.x)), y = Math.max(y0, Math.min(y1, p.y));
  const top = y - y0, right = x1 - x, bottom = y1 - y, left = x - x0;
  const nearest = Math.min(top, right, bottom, left);
  if (nearest === top) return x - x0;
  if (nearest === right) return w + (y - y0);
  if (nearest === bottom) return w + h + (x1 - x);
  return 2 * w + h + (y1 - y);
}

/**
 * Paints the border lights for their age: a square pixel bulb 3 px inside the
 * edge with a soft glow, corners bigger. Edge only: nothing reaches more than
 * 20 px in from the border.
 */
function paintBulbs(ctx: CanvasRenderingContext2D, m: Memory, clip: { x: number; y: number; w: number; h: number }, now: number, still: boolean): void {
  const b = m.bulbs;
  const age = now - m.bulbsAt;
  if (!b || age < 0 || age >= m.bulbsMs) return;
  const p = age / m.bulbsMs;
  // `level` scales every pattern's brightness (1 unless the event asks for fainter lights).
  const fade = (still ? 0.7 : p < 0.08 ? p / 0.08 : p > 0.7 ? (1 - p) / 0.3 : 1) * b.level;
  const ring = bulbRing(clip);
  const colours = b.colours;
  const bulbs = ring.bulbs;
  // Reused scratch per bulb: its colour and light level this frame (0 = dark).
  litColour.length = bulbs.length;
  litLevel.length = bulbs.length;
  litLevel.fill(0);
  if (b.pattern === "flash") {
    // Marquee blink: the two halves swap, faster and with more bulbs as the heat builds.
    const period = still ? Infinity : 150 - 80 * b.heat;
    const phase = Math.floor(age / period) % 2;
    const every = b.heat >= 0.66 || b.strong ? 1 : b.heat >= 0.33 ? 2 : 3;
    const level = (0.5 + 0.5 * Math.max(b.heat, b.strong ? 0.7 : 0)) * fade;
    for (let i = 0; i < bulbs.length; i++) {
      if (bulbs[i]!.corner) {
        litColour[i] = colours[phase % colours.length]!;
        litLevel[i] = Math.min(1, level * 1.25);
        continue;
      }
      const slot = Math.floor(i / every);
      if (i % every !== 0 || slot % 2 !== phase) continue;
      litColour[i] = colours[(slot >> 1) % colours.length]!;
      litLevel[i] = level;
    }
  } else if (b.pattern === "chase") {
    // Heads run clockwise once round; tails fade behind them; corners pulse as a head passes.
    const heads = b.strong ? 4 : 2;
    const tail = ring.perimeter * 0.14;
    const travel = still ? 0 : (1 - (1 - p) * (1 - p)) * ring.perimeter;
    for (let i = 0; i < bulbs.length; i++) {
      const bulb = bulbs[i]!;
      let best = Infinity;
      for (let k = 0; k < heads; k++) {
        const head = (travel + (k * ring.perimeter) / heads) % ring.perimeter;
        const behind = (head - bulb.along + ring.perimeter) % ring.perimeter;
        if (behind < best) best = behind;
      }
      if (best > tail) {
        if (bulb.corner) {
          litColour[i] = colours[colours.length - 1]!;
          litLevel[i] = 0.35 * fade;
        }
        continue;
      }
      const k = 1 - best / tail;
      litColour[i] = k > 0.75 ? colours[0]! : colours[1 % colours.length]!;
      litLevel[i] = (bulb.corner ? 1 : 0.85) * k * fade;
    }
  } else if (b.pattern === "ripple") {
    // Two fronts leave the edge point nearest the event, one each way round, and meet on the far side;
    // the bulbs behind each front cycle the colours band by band. A strong ripple sends a second pair.
    const half = ring.perimeter / 2;
    const band = ARCADE_FX_BULB_GAP * 2;
    const tail = ring.perimeter * 0.18;
    const waves = b.strong ? 2 : 1;
    for (let i = 0; i < bulbs.length; i++) {
      const bulb = bulbs[i]!;
      // `away`: distance from the origin round the shorter way (0…half).
      const d = (((bulb.along - b.origin) % ring.perimeter) + ring.perimeter) % ring.perimeter;
      const away = Math.min(d, ring.perimeter - d);
      // Reduced motion: the bands glow in place.
      let level = still ? 0.7 : 0;
      for (let k = 0; k < waves && !still; k++) {
        const start = k * 0.3;
        const q = Math.max(0, Math.min(1, (p - start) / 0.7));
        const front = (1 - (1 - q) * (1 - q)) * half;
        const behind = front - away;
        if (behind < 0 || behind > tail) continue;
        level = Math.max(level, 1 - behind / tail);
      }
      if (level <= 0) continue;
      litColour[i] = colours[Math.floor(away / band) % colours.length]!;
      litLevel[i] = (bulb.corner ? 1 : 0.9) * level * fade;
    }
  } else {
    // Step: the whole border in this step's colour; a milestone blinks three times.
    const colour = colours[b.step % colours.length]!;
    const blink = still || !b.strong ? 1 : Math.abs(Math.cos(Math.PI * 3 * p));
    const level = (b.strong ? 1 : 0.8) * fade * blink;
    ctx.globalAlpha = 0.55 * level;
    ctx.strokeStyle = colour;
    ctx.lineWidth = b.strong ? 4 : 3;
    ctx.strokeRect(clip.x + 1.5, clip.y + 1.5, clip.w - 3, clip.h - 3);
    litColour.fill(colour);
    litLevel.fill(level);
  }
  const previous = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < bulbs.length; i++) {
    const level = litLevel[i]!;
    if (level <= 0.02) continue;
    const bulb = bulbs[i]!;
    drawGlow(ctx, litColour[i]!, bulb.x, bulb.y, bulb.corner ? 17 : 11, level * 0.8);
  }
  ctx.globalCompositeOperation = previous;
  for (let i = 0; i < bulbs.length; i++) {
    const level = litLevel[i]!;
    if (level <= 0.02) continue;
    const bulb = bulbs[i]!;
    const s = bulb.corner ? 6 : 4;
    ctx.globalAlpha = Math.min(1, level * 1.1);
    ctx.fillStyle = litColour[i]!;
    ctx.fillRect(Math.round(bulb.x - s / 2), Math.round(bulb.y - s / 2), s, s);
  }
}
const litColour: string[] = [];
const litLevel: number[] = [];

/** Neon border pulse and edge colour sweep: how long each runs, ms. */
export const ARCADE_FX_NEON_MS = 900;
export const ARCADE_FX_SWEEP_MS = 800;

/** Reads the declared counters and fires whatever rose since the last frame on this canvas. */
function observe<S extends { tick: number }>(
  ctx: object,
  spec: ArcadeFxSpec<S>,
  state: S,
  now: number,
  still: boolean,
): Memory {
  const map = memoryFor(ctx);
  const counts = spec.events.map((event) => {
    const value = event.count(state);
    return Number.isFinite(value) ? value : 0;
  });
  const missCounts = (spec.misses ?? []).map((miss) => {
    const value = miss.count(state);
    return Number.isFinite(value) ? value : 0;
  });
  let m = map.get(spec.game);
  if (!m || state.tick < m.tick || m.cut !== demoCuts()) {
    m = freshMemory(state.tick, counts, missCounts, state);
    map.set(spec.game, m);
    return m;
  }
  if (state.tick !== m.tick) {
    spec.events.forEach((event, i) => {
      const before = m!.counts[i] ?? 0;
      const after = counts[i] ?? 0;
      if (after <= before) return;
      if (event.min !== undefined && after < event.min) return;
      if (
        event.every !== undefined &&
        Math.floor(after / event.every) <= Math.floor(before / event.every)
      )
        return;
      if (event.minDelta !== undefined && after - before < event.minDelta) return;
      if (event.when && !event.when(state)) return;
      spawn(m!, spec, event, state, after, after - before, now, still);
      feelSpawn(ctx, m!, spec, event, state, now, still);
    });
    (spec.misses ?? []).forEach((miss, i) => {
      const before = m!.missCounts[i] ?? 0;
      const after = missCounts[i] ?? 0;
      if (after <= before) return;
      if (miss.when && !miss.when(state)) return;
      spawnMiss(m!, miss.at?.(state, (m!.last as S | null) ?? null), now);
      // A miss's red pulse and puff (a crash, a hit, a life lost) is the game's own moment too.
      arcadeFxNoteMoment(spec.game, now + Math.max(ARCADE_FX_MISS_MS, ARCADE_FX_PUFF_MS));
    });
  }
  feelRunEnd(ctx, m, spec.game, now, still);
  m.tick = state.tick;
  m.counts = counts;
  m.missCounts = missCounts;
  m.last = state;
  return m;
}

/** The most feel particles one moment adds (inside ARCADE_FX_MAX_PARTICLES, the shared cap). */
export const FEEL_BURST_MAX = 16;

/**
 * The pilot games' feel on a moment (lane C, lib/feel/arcadeFeel.ts): a burst of sparks or shards. Only on a live board (lib/feel/live.ts: never a replay, reveal, demo, tile or check frame), so
 * every one of those draws exactly as before. Display only.
 */
function feelSpawn<S>(
  ctx: object,
  m: Memory,
  spec: ArcadeFxSpec<S>,
  event: ArcadeFxEvent<S>,
  state: S,
  now: number,
  still: boolean,
): void {
  const rule = arcadeFeelRule(spec.game, event.kind);
  if (!rule || still) return;
  const canvas = (ctx as { canvas?: unknown }).canvas;
  if (!feelLive(canvas)) return;
  const theme = ARCADE_WORLD_THEMES[spec.world];
  const point = event.at?.(state) ?? { x: spec.width / 2, y: spec.height / 2 };
  const colour = event.colour?.(state) ?? theme.highlight;
  const seed = (m.seed = (m.seed + 1) | 0);
  if (rule.burst) {
    const n = Math.min(FEEL_BURST_MAX, rule.burst.n);
    const shard = rule.burst.shape === "shard";
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2 + hash(seed, i + 1201) * 0.8;
      const speed = (shard ? 40 : 90) + hash(seed, i + 1301) * (shard ? 50 : 80);
      m.particles.push({
        x: point.x,
        y: point.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (shard ? 50 : 10),
        gravity: shard ? 260 : 90,
        born: now,
        life: (shard ? 760 : 460) * (0.8 + hash(seed, i + 1401) * 0.2),
        size: shard ? 3 + hash(seed, i + 1501) * 2.5 : 5 + hash(seed, i + 1601) * 4,
        colour: i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? colour : theme.primary,
        spin: hash(seed, i + 1701) * 14 - 7,
        shape: rule.burst.shape,
      });
    }
    if (m.particles.length > ARCADE_FX_MAX_PARTICLES)
      m.particles.splice(0, m.particles.length - ARCADE_FX_MAX_PARTICLES);
  }
}

/**
 * The hit-stop (lib/feel/hitStop.ts), only on the frame a pilot run ends (runEnd.ts: arcadeFeedback's first `over`),
 * when no input can matter any more; never during play. Live boards only, none under reduced motion.
 */
function feelRunEnd(ctx: object, m: Memory, game: string, now: number, still: boolean): void {
  if (!takeRunEnd(game) || still) return;
  if (!feelLive((ctx as { canvas?: unknown }).canvas) || !hitStopMayStart(now, m.holdAt)) return;
  const ms = hitStopMs(RUN_END_HOLD, { still, lite: arcadeReducedEffects() });
  if (ms <= 0) return;
  m.holdAt = now;
  m.holdMs = ms;
  m.holdTake = true;
}

let holdCanvasFactory: (() => HTMLCanvasElement | OffscreenCanvas) | null = null;
/** Checks: where the hit-stop's copy is made (Node has no document); null restores the page's own canvases. */
export function setArcadeFxHoldCanvas(factory: (() => HTMLCanvasElement | OffscreenCanvas) | null): void {
  holdCanvasFactory = factory;
}

/** One reusable copy of a canvas per canvas (the hit-stop's held picture); null where none can be made. */
const holdCopies = new WeakMap<object, { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D }>();
function takeHold(ctx: CanvasRenderingContext2D): CanvasImageSource | null {
  const source = ctx.canvas as HTMLCanvasElement | OffscreenCanvas | undefined;
  if (!source || !source.width || !source.height) return null;
  let copy = holdCopies.get(source);
  if (!copy) {
    let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
    if (holdCanvasFactory) canvas = holdCanvasFactory();
    else if (typeof document !== "undefined") canvas = document.createElement("canvas");
    else if (typeof OffscreenCanvas !== "undefined") canvas = new OffscreenCanvas(1, 1);
    const c = canvas?.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
    if (!canvas || !c) return null;
    copy = { canvas, ctx: c };
    holdCopies.set(source, copy);
  }
  if (copy.canvas.width !== source.width) copy.canvas.width = source.width;
  if (copy.canvas.height !== source.height) copy.canvas.height = source.height;
  copy.ctx.setTransform(1, 0, 0, 1, 0, 0);
  copy.ctx.clearRect(0, 0, source.width, source.height);
  copy.ctx.drawImage(source, 0, 0);
  return copy.canvas;
}

/** Diagnostics for checks: whether a hit-stop is holding the picture on this canvas for one game, and its length. */
export function arcadeFxHoldStats(ctx: object, game: string): { holding: boolean; ms: number } {
  const m = memories.get(ctx)?.get(game);
  if (!m) return { holding: false, ms: 0 };
  const age = clock() - m.holdAt;
  return { holding: age >= 0 && age < m.holdMs && m.holdImage !== null, ms: m.holdMs };
}

/** A miss: the red edge pulse, and a puff where it happened when the game names the place. */
function spawnMiss(m: Memory, point: ArcadeFxPoint | null | undefined, now: number): void {
  m.missAt = now;
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const seed = (m.seed = (m.seed + 1) | 0);
  m.puffs.push({ x: point.x, y: point.y, born: now, seed });
  if (m.puffs.length > ARCADE_FX_MAX_PUFFS) m.puffs.splice(0, m.puffs.length - ARCADE_FX_MAX_PUFFS);
}

/** The crack sprite's side in world px (each arm reaches at most 5 steps of 3 px from the centre). */
const CRACK_SPRITE = 36;
const crackCache = new Map<number, CanvasImageSource | null>();

/**
 * One of four pixel cracks (by variant), drawn once on its own canvas: 2 px squares along four jagged
 * arms and a 4 px centre, in the miss red. Null where no canvas can be made (the crack is then skipped).
 */
function crackSprite(variant: number): CanvasImageSource | null {
  if (crackCache.has(variant)) return crackCache.get(variant) ?? null;
  let sprite: CanvasImageSource | null = null;
  try {
    const size = CRACK_SPRITE;
    const canvas: HTMLCanvasElement | OffscreenCanvas | null =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(size, size)
        : typeof document !== "undefined"
          ? Object.assign(document.createElement("canvas"), { width: size, height: size })
          : null;
    const g = canvas?.getContext("2d") as
      CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
    if (canvas && g) {
      const seed = variant + 1;
      const c = size / 2;
      g.fillStyle = ARCADE_FX_MISS_RED;
      for (let arm = 0; arm < 4; arm++) {
        const angle = (arm / 4) * Math.PI * 2 + 0.4 + hash(seed, arm) * 0.8;
        const steps = 3 + Math.floor(hash(seed, arm + 11) * 3);
        let x = c;
        let y = c;
        for (let k = 0; k < steps; k++) {
          const wobble = (hash(seed, arm * 7 + k) - 0.5) * 1.2;
          x += Math.cos(angle + wobble) * 3;
          y += Math.sin(angle + wobble) * 3;
          g.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2);
        }
      }
      g.fillRect(c - 2, c - 2, 4, 4);
      sprite = canvas;
    }
  } catch {
    sprite = null;
  }
  crackCache.set(variant, sprite);
  return sprite;
}

/**
 * The miss moment's paint: a faint red pulse inside the edge (up in its first quarter, then
 * down, over ARCADE_FX_MISS_MS; a steady, fainter fade under reduced motion) and the puffs: on
 * Retro screens a pixel crack, elsewhere a small grey puff of smoke that spreads and
 * fades (in place under reduced motion). Edge and point only.
 */
function paintMisses(
  ctx: CanvasRenderingContext2D,
  world: ArcadeWorld,
  m: Memory,
  clip: { x: number; y: number; w: number; h: number },
  now: number,
  still: boolean,
  lite: boolean,
): void {
  const missAge = now - m.missAt;
  if (missAge >= 0 && missAge < ARCADE_FX_MISS_MS) {
    const p = missAge / ARCADE_FX_MISS_MS;
    // Up within the first quarter, then down: a quick red blink at the edge.
    const level = still ? 0.6 * (1 - p) : p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
    ctx.strokeStyle = ARCADE_FX_MISS_RED;
    for (const [inset, width, alpha] of lite ? ([[2, 4, 1]] as const) : ([[6, 12, 0.35], [2, 4, 1]] as const)) {
      ctx.globalAlpha = ARCADE_FX_MISS_ALPHA * alpha * level;
      ctx.lineWidth = width;
      ctx.strokeRect(clip.x + inset, clip.y + inset, clip.w - inset * 2, clip.h - inset * 2);
    }
  }
  if (!m.puffs.length) return;
  for (const puff of m.puffs) {
    const p = (now - puff.born) / ARCADE_FX_PUFF_MS;
    if (p < 0 || p >= 1) continue;
    const fade = 1 - p;
    if (world === "retro") {
      // A pixel crack: four jagged arms of square pixels from the point, in the miss red. It is painted
      // once on its own small canvas (crackSprite) and laid over the world in one blit, so the game's
      // own frame gets no extra pixel rects; it grows in over the first quarter and fades.
      const sprite = crackSprite(puff.seed & 3);
      const grow = still ? 1 : 0.5 + 0.5 * Math.min(1, p / 0.25);
      const half = (CRACK_SPRITE / 2) * grow;
      ctx.globalAlpha = 0.9 * fade;
      if (sprite) ctx.drawImage(sprite, Math.round(puff.x - half), Math.round(puff.y - half), half * 2, half * 2);
      continue;
    }
    // A puff of smoke: soft grey rounds that spread a little and fade, with a dark rim so it reads on light worlds.
    const blobs = lite ? 3 : 5;
    const spread = still ? 0 : 1 - (1 - p) * (1 - p);
    for (let k = 0; k < blobs; k++) {
      const angle = (k / blobs) * Math.PI * 2 + hash(puff.seed, k + 23) * 0.9;
      const dist = 3 + spread * (8 + hash(puff.seed, k + 37) * 6);
      const r = (still ? 5 : 3.5 + spread * 3.5) * (0.8 + hash(puff.seed, k + 51) * 0.4);
      const x = puff.x + Math.cos(angle) * dist;
      const y = puff.y + Math.sin(angle) * dist * 0.75 - spread * 4;
      ctx.globalAlpha = 0.5 * fade;
      ctx.fillStyle = "#2A2A30";
      ctx.beginPath();
      ctx.arc(x, y, r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75 * fade;
      ctx.fillStyle = "#D9D6D0";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const glowCache = new Map<string, CanvasImageSource | null>();

/** One soft radial sprite per colour, so glows never need shadowBlur. */
function glowSprite(colour: string): CanvasImageSource | null {
  if (glowCache.has(colour)) return glowCache.get(colour) ?? null;
  let sprite: CanvasImageSource | null = null;
  try {
    const size = 64;
    const canvas: HTMLCanvasElement | OffscreenCanvas | null =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(size, size)
        : typeof document !== "undefined"
          ? Object.assign(document.createElement("canvas"), { width: size, height: size })
          : null;
    const g = canvas?.getContext("2d") as
      CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
    if (canvas && g) {
      const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, colour);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, size, size);
      sprite = canvas;
    }
  } catch {
    sprite = null;
  }
  if (glowCache.size > 24) glowCache.clear();
  glowCache.set(colour, sprite);
  return sprite;
}

/**
 * A soft round glow from the shared cached sprite (no shadowBlur), for
 * renderers' own light touches. Sets globalAlpha; callers save/restore.
 */
export function drawFxGlow(
  ctx: CanvasRenderingContext2D,
  colour: string,
  x: number,
  y: number,
  radius: number,
  alpha: number,
): void {
  drawGlow(ctx, colour, x, y, radius, alpha);
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  colour: string,
  x: number,
  y: number,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  const sprite = glowSprite(colour);
  ctx.globalAlpha = alpha;
  if (sprite) ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  else {
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha * 0.35;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  shape: FxParticleShape,
  p: Particle,
  x: number,
  y: number,
  age: number,
): void {
  const s = p.size;
  ctx.fillStyle = p.colour;
  ctx.strokeStyle = p.colour;
  if (p.shape === "spark") {
    // A streak along the flight: its tail where it was a moment ago, thinning as it fades.
    const vy = p.vy + p.gravity * age;
    const speed = Math.hypot(p.vx, vy) || 1;
    const len = s * 1.6;
    ctx.lineWidth = Math.max(1, s * 0.28);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - (p.vx / speed) * len, y - (vy / speed) * len);
    ctx.lineTo(x, y);
    ctx.stroke();
    return;
  }
  if (p.shape === "shard") {
    // A tumbling splinter: a thin triangle turning as it falls.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.spin * age);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.55, s * 0.7);
    ctx.lineTo(-s * 0.45, s * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  switch (shape) {
    case "pixel":
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s));
      return;
    case "star":
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.lineTo(x + s, y);
      ctx.moveTo(x, y - s);
      ctx.lineTo(x, y + s);
      ctx.stroke();
      return;
    case "bubble":
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      return;
    case "drop":
    case "ember":
      ctx.beginPath();
      ctx.arc(x, y, s * (shape === "ember" ? 0.6 : 0.75), 0, Math.PI * 2);
      ctx.fill();
      return;
    case "confetti":
    case "leaf":
    case "diamond": {
      const a = p.spin * age;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      if (shape === "confetti") ctx.fillRect(-s / 2, -s / 4, s, s / 2);
      else {
        ctx.beginPath();
        if (shape === "leaf") ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
        else {
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.7, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.7, 0);
          ctx.closePath();
        }
        ctx.fill();
      }
      ctx.restore();
      return;
    }
  }
}

function paint<S>(
  ctx: CanvasRenderingContext2D,
  spec: ArcadeFxSpec<S>,
  m: Memory,
  now: number,
  still: boolean,
): void {
  const theme = ARCADE_WORLD_THEMES[spec.world];
  const clip = spec.clip ?? { x: 0, y: 0, w: spec.width, h: spec.height };
  // The frame effects follow the visible edge (visibleInset); everything else keeps the whole clip.
  const frame = visibleFrame(spec, clip);
  if (m.particles.length) m.particles = m.particles.filter((p) => now - p.born < p.life);
  if (m.pops.length) m.pops = m.pops.filter((p) => now - p.born < p.life);
  if (m.rings.length) m.rings = m.rings.filter((r) => now - r.born < r.life);
  if (m.lights.length) m.lights = m.lights.filter((l) => now - l.born < ARCADE_FX_LIGHTS_MS);
  if (m.puffs.length) m.puffs = m.puffs.filter((p) => now - p.born < ARCADE_FX_PUFF_MS);
  const flashAge = now - m.flashAt;
  const missAge = now - m.missAt;
  const edgeAge = now - m.edgeAt;
  const neonAge = now - m.neonAt;
  const sweepAge = now - m.sweepAt;
  const arenaAge = now - m.arenaAt;
  const bulbsAge = now - m.bulbsAt;
  if (
    !m.particles.length && !m.pops.length && !m.rings.length && !m.lights.length && flashAge > 260 && edgeAge > ARCADE_FX_MOMENT_MS &&
    neonAge > ARCADE_FX_NEON_MS && sweepAge > ARCADE_FX_SWEEP_MS &&
    arenaAge > m.arenaMs && bulbsAge > m.bulbsMs && missAge > ARCADE_FX_MISS_MS && !m.puffs.length
  )
    return;

  // Reduced effects (lib/fx/lowEnd.ts: only once frames run long on a slow device): no additive
  // light glows, every other particle, one stroke of the arena glow. Text, rings and borders stay.
  const lite = arcadeReducedEffects();
  ctx.save();
  ctx.beginPath();
  ctx.rect(clip.x, clip.y, clip.w, clip.h);
  ctx.clip();
  ctx.shadowBlur = 0;
  ctx.setLineDash?.([]);
  // With a band cut, the frame effects are clipped to the visible part, as the world's edge clips them elsewhere.
  const framed = frame !== clip;
  const held = framed && (visibleInset.top >= ARCADE_FX_HOLD_BAND || visibleInset.bottom >= ARCADE_FX_HOLD_BAND);
  if (framed) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.w, frame.h);
    ctx.clip();
  }

  if (!still && flashAge >= 0 && flashAge < 260) {
    ctx.globalAlpha = m.flashAlpha * (1 - flashAge / 260);
    ctx.fillStyle = m.flashColour;
    ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  }
  if (edgeAge >= 0 && edgeAge < ARCADE_FX_MOMENT_MS && arcadeFxEdgeless(spec)) {
    spec.moment?.(ctx, { kind: m.edgeKind, x: m.edgeX, y: m.edgeY, colour: m.edgeColour, ageMs: edgeAge, p: edgeAge / ARCADE_FX_MOMENT_MS, still, lite });
  } else if (edgeAge >= 0 && edgeAge < ARCADE_FX_MOMENT_MS) {
    const p = edgeAge / ARCADE_FX_MOMENT_MS;
    ctx.strokeStyle = m.edgeColour;
    for (let i = 0; i < 2; i++) {
      ctx.globalAlpha = Math.sin(Math.PI * p) * 0.22 * (1 - i / 2);
      ctx.lineWidth = 3 + i * 4;
      ctx.strokeRect(frame.x + 3, frame.y + 3, frame.w - 6, frame.h - 6);
    }
  }

  // Neon border pulse: three quick blinks alternating the world's two neon
  // colours, a thin bright line with a softer halo, inside the edge only.
  if (neonAge >= 0 && neonAge < (still ? 300 : ARCADE_FX_NEON_MS)) {
    const p = neonAge / ARCADE_FX_NEON_MS;
    const blink = still ? 0.5 : Math.abs(Math.sin(Math.PI * 3 * p)) * (1 - p * 0.6);
    const colour = still || Math.floor(p * 3) % 2 === 0 ? theme.primary : theme.secondary;
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.28 * blink;
    ctx.lineWidth = 8;
    ctx.strokeRect(frame.x + 4, frame.y + 4, frame.w - 8, frame.h - 8);
    ctx.globalAlpha = 0.85 * blink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(frame.x + 2, frame.y + 2, frame.w - 4, frame.h - 4);
  }
  // Arena glow: a slight pulsing glow inside the arena's edges while a success
  // text is up, alternating its colours; under reduced motion it holds steady.
  if (arenaAge >= 0 && arenaAge < m.arenaMs && m.arenaColours.length) {
    const p = arenaAge / m.arenaMs;
    const fade = p < 0.1 ? p / 0.1 : p > 0.7 ? (1 - p) / 0.3 : 1;
    const pulse = still ? 0.6 : 0.55 + 0.45 * Math.sin(arenaAge / 110);
    const colour = still ? m.arenaColours[0]! : m.arenaColours[Math.floor(arenaAge / 220) % m.arenaColours.length]!;
    ctx.strokeStyle = colour;
    for (const [inset, width, alpha] of lite ? ([[1.5, 3, 0.3]] as const) : ([[7, 14, 0.07], [4, 8, 0.12], [1.5, 3, 0.3]] as const)) {
      ctx.globalAlpha = alpha * pulse * fade;
      ctx.lineWidth = width;
      ctx.strokeRect(frame.x + inset, frame.y + inset, frame.w - inset * 2, frame.h - inset * 2);
    }
  }
  // Colour sweep: a three-colour band races left to right along the top edge
  // and right to left along the bottom edge, 5 px deep.
  if (!still && sweepAge >= 0 && sweepAge < ARCADE_FX_SWEEP_MS) {
    const p = sweepAge / ARCADE_FX_SWEEP_MS;
    const band = frame.w * 0.45;
    const colours = [theme.primary, theme.secondary, theme.highlight];
    const head = -band + p * (frame.w + band);
    ctx.globalAlpha = 0.9 * Math.sin(Math.PI * p);
    for (let i = 0; i < colours.length; i++) {
      ctx.fillStyle = colours[i]!;
      const seg = band / colours.length;
      const x = head + i * seg;
      ctx.fillRect(frame.x + x, frame.y, seg + 1, 5);
      ctx.fillRect(frame.x + frame.w - x - seg, frame.y + frame.h - 5, seg + 1, 5);
    }
  }

  paintBulbs(ctx, m, frame, now, still);
  paintMisses(ctx, spec.world, m, frame, now, still, lite);
  if (framed) ctx.restore();

  const previous = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  for (const r of lite ? [] : m.rings) {
    const p = (now - r.born) / r.life;
    drawGlow(ctx, r.colour, r.x, r.y, r.radius * (still ? 0.8 : 0.5 + p * 0.7), 0.55 * (1 - p));
  }
  for (const l of lite ? [] : m.lights) {
    const p = (now - l.born) / ARCADE_FX_LIGHTS_MS;
    if (p < 0) continue;
    // Ease out: the lights fly fast, then hang and fade.
    const e = 1 - (1 - p) * (1 - p);
    const alpha = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.85;
    const x = l.x + l.dx * e;
    const y = l.y + l.dy * e;
    drawGlow(ctx, l.colour, x, y, l.radius * (1 + p * 0.5), alpha);
    drawGlow(ctx, "#FFFFFF", x, y, l.radius * 0.35, alpha * 0.7);
  }
  ctx.globalCompositeOperation = previous;
  for (const r of m.rings) {
    const p = (now - r.born) / r.life;
    ctx.globalAlpha = 0.8 * (1 - p);
    ctx.strokeStyle = r.colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * (still ? 0.6 : 0.25 + p * 0.75), 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < m.particles.length; i += lite ? 2 : 1) {
    const p = m.particles[i]!;
    const age = (now - p.born) / 1000;
    if (age < 0) continue;
    const life = p.life / 1000;
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.2 * (1 - age / life)));
    // A deep band cut (Tilt's) holds each particle's centre inside the visible table, so the burst never reaches into
    // the cut band; every other draw (no band, or a shallow one) is exactly as before.
    const py = p.y + p.vy * age + 0.5 * p.gravity * age * age;
    drawParticle(
      ctx,
      theme.particle,
      p,
      p.x + p.vx * age,
      held ? Math.min(frame.y + frame.h - ARCADE_FX_BAND_PAD, Math.max(frame.y + ARCADE_FX_BAND_PAD, py)) : py,
      age,
    );
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const pop of m.pops) {
    if (pop.molten) {
      drawMoltenPop(ctx, pop, now, still, clip, theme.font);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      continue;
    }
    const p = (now - pop.born) / pop.life;
    const rise = still ? 0 : pop.banner ? 0 : p * 18;
    const scale =
      still || !pop.banner
        ? 1
        : p < 0.15
          ? 0.6 + (p / 0.15) * 0.5
          : p < 0.25
            ? 1.1 - ((p - 0.15) / 0.1) * 0.1
            : 1;
    // The Retro overhaul (Joe, 15 Nov 2026): Retro games' pops and banners never draw below 11 px, even popping in.
    const size = spec.world === "retro" ? Math.max(retroTextFloorFor(spec.width, spec.height), Math.round(pop.size * scale)) : Math.round(pop.size * scale);
    ctx.globalAlpha = p < 0.75 ? 1 : Math.max(0, 1 - (p - 0.75) / 0.25);
    ctx.font = `${theme.weight ?? 700} ${size}px ${theme.font}`;
    ctx.lineWidth = Math.max(2, size / 5);
    ctx.strokeStyle = pop.outline;
    // Keep the whole text inside the arena, wherever the event happened (an edge or the top).
    const inset = spec.textInset ?? 0;
    const half = ctx.measureText(pop.text).width / 2 + ctx.lineWidth + inset;
    const halfH = size / 2 + ctx.lineWidth + inset;
    const x = Math.min(Math.max(pop.x, clip.x + half), clip.x + clip.w - half);
    const y = Math.min(Math.max(pop.y - rise, clip.y + halfH), clip.y + clip.h - halfH);
    if (textTurn) {
      // A world drawn turned (Cue Ball's desktop table): the text turned back so it reads upright on screen.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(textTurn);
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.colour;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    } else {
      ctx.strokeText(pop.text, x, y);
      ctx.fillStyle = pop.colour;
      ctx.fillText(pop.text, x, y);
    }
  }
  ctx.restore();
}

/** Molten text's colours: a white-hot top, neon orange, a deep ember foot; the outline and drips. */
const MOLTEN = { hot: "#FFF2C2", neon: "#FF7A12", ember: "#E0360A", outline: "#2A0800", glow: "rgba(255,110,20,0.9)", drip: "#FF6A10" };

/**
 * A molten pop: bold neon orange text that looks hot enough to run (a white-hot top fading to an ember foot, a soft
 * orange glow) with three short drips sliding off its foot, all gone within the pop's life (about 0.6 s). It rises a
 * few pixels as it cools. Reduced motion: no rise and the drips held short and still; reduced effects: no glow.
 */
function drawMoltenPop(ctx: CanvasRenderingContext2D, pop: Pop, now: number, still: boolean, clip: { x: number; y: number; w: number; h: number }, font: string): void {
  const p = Math.max(0, Math.min(1, (now - pop.born) / pop.life));
  const size = Math.round(pop.size);
  ctx.save();
  ctx.font = `800 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const lw = Math.max(2, size / 6);
  const half = ctx.measureText(pop.text).width / 2 + lw;
  const halfH = size / 2 + lw + 6;
  const rise = still ? 0 : p * 6;
  const x = Math.min(Math.max(pop.x, clip.x + half), clip.x + clip.w - half);
  const y = Math.min(Math.max(pop.y - rise, clip.y + halfH), clip.y + clip.h - halfH);
  // Bright at once, cooling over the last 45 %.
  ctx.globalAlpha = p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
  const fill = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  fill.addColorStop(0, MOLTEN.hot);
  fill.addColorStop(0.42, MOLTEN.neon);
  fill.addColorStop(1, MOLTEN.ember);
  ctx.lineWidth = lw;
  ctx.strokeStyle = MOLTEN.outline;
  ctx.strokeText(pop.text, x, y);
  if (!arcadeReducedEffects()) {
    ctx.shadowColor = MOLTEN.glow;
    ctx.shadowBlur = size * (0.9 - 0.5 * p);
  }
  ctx.fillStyle = fill;
  ctx.fillText(pop.text, x, y);
  ctx.shadowBlur = 0;
  // Drips: three thin runs off the text's foot at seeded places, each a stem and a bead, growing then fading.
  const seed = pop.seed ?? 1;
  const grow = still ? 0.35 : Math.min(1, p / 0.7);
  ctx.fillStyle = MOLTEN.drip;
  for (let i = 0; i < 3; i++) {
    const dx = (hash(seed, i + 401) * 2 - 1) * (half - lw * 2);
    const len = (3 + hash(seed, i + 503) * 5) * grow;
    const w = Math.max(1.2, size / 10);
    const top = y + size * 0.36;
    ctx.fillRect(x + dx - w / 2, top, w, len);
    ctx.beginPath();
    ctx.arc(x + dx, top + len, w * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A canvas draws only faces that have loaded, and nothing on an arcade play screen
 * uses Archivo in the page, so the first world that needs it asks for it once.
 */
let displayFontAsked = false;
function askDisplayFont(): void {
  displayFontAsked = true;
  try {
    if (typeof document !== "undefined") void document.fonts?.load(`${DISPLAY_WEIGHT} 24px Archivo`).catch(() => undefined);
  } catch {
    /* Presentation only. */
  }
}

interface FxView {
  sx: number;
  sy: number;
  ox: number;
  oy: number;
}

function viewOf<S>(
  spec: ArcadeFxSpec<S>,
  size: { width: number; height: number } | undefined,
): FxView {
  const fit = spec.fit ?? "fit";
  if (!size || fit === "world") return { sx: 1, sy: 1, ox: 0, oy: 0 };
  if (fit === "stretch")
    return { sx: size.width / spec.width, sy: size.height / spec.height, ox: 0, oy: 0 };
  const s = Math.min(size.width / spec.width, size.height / spec.height);
  return {
    sx: s,
    sy: s,
    ox: (size.width - spec.width * s) / 2,
    oy: (size.height - spec.height * s) / 2,
  };
}

/**
 * Draws one frame of a game through the shared success layer: applies the
 * current shake (if any) around `drawWorld`, then paints bursts, rings, pops,
 * banners and flashes on top. `drawWorld` is the game's own unchanged drawing.
 * With `size`, effect coordinates (spec width × height) are mapped onto the
 * canvas the same way the game maps its world (see `fit`).
 */
export function arcadeFx<S extends { tick: number }>(
  ctx: CanvasRenderingContext2D,
  spec: ArcadeFxSpec<S>,
  state: S,
  drawWorld: () => void,
  size?: { width: number; height: number },
): void {
  if (!displayFontAsked && ARCADE_WORLD_THEMES[spec.world]?.font === DISPLAY) askDisplayFont();
  const now = clock();
  const still = reducedMotion();
  let m: Memory;
  try {
    m = observe(ctx, spec, state, now, still);
  } catch {
    // A presentation fault must never cost the game its frame.
    drawWorld();
    return;
  }
  const view = viewOf(spec, size);
  const shakeAge = now - m.shakeAt;
  // Hit-stop (lane C): while a hold runs, the canvas shows the moment's frame again; the game runs on underneath.
  const holdAge = now - m.holdAt;
  const held = m.holdImage;
  if (!still && held && !m.holdTake && holdAge >= 0 && holdAge < m.holdMs) {
    const c = ctx as CanvasRenderingContext2D;
    c.save();
    try {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.drawImage(held, 0, 0);
    } catch {
      drawWorld();
    } finally {
      c.restore();
    }
  } else if (!still && shakeAge >= 0 && shakeAge < m.shakeMs) {
    const fade = 1 - shakeAge / m.shakeMs;
    const dx = Math.sin(shakeAge * 0.11) * ARCADE_FX_SHAKE_PX * fade * view.sx;
    const dy = Math.cos(shakeAge * 0.13) * ARCADE_FX_SHAKE_PX * fade * 0.6 * view.sy;
    ctx.save();
    ctx.translate(dx, dy);
    try {
      drawWorld();
    } finally {
      ctx.restore();
    }
  } else drawWorld();
  if (m.holdTake) {
    // The moment's frame, kept for the hold (the world only: the effects are painted live on top).
    m.holdTake = false;
    try {
      m.holdImage = takeHold(ctx);
    } catch {
      m.holdImage = null;
    }
    if (!m.holdImage) m.holdMs = 0;
  }
  ctx.save();
  try {
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.sx, view.sy);
    paint(ctx, spec, m, now, still);
  } catch {
    /* Presentation only: a failed effect frame is skipped. */
  } finally {
    ctx.restore();
  }
}

/**
 * Wraps a game's top-level draw (ctx, state, size, ...rest) with the shared
 * success layer. Same signature, same drawing; effects on top.
 */
/**
 * Text turn (31 Oct 2026, display only): radians every pop and banner is turned by about its own centre.
 * 0 everywhere but a world drawn turned on the computer layout (Cue Ball's rotor, a quarter turn
 * clockwise), whose stage sets -π/2 around its draw so no text on it is ever drawn rotated on screen.
 */
let textTurn = 0;
export function setArcadeTextTurn(radians: number): void {
  textTurn = radians;
}

export function withArcadeFx<S extends { tick: number }, R extends unknown[]>(
  spec: ArcadeFxSpec<S>,
  draw: (
    ctx: CanvasRenderingContext2D,
    state: S,
    size: { width: number; height: number },
    ...rest: R
  ) => void,
): (
  ctx: CanvasRenderingContext2D,
  state: S,
  size: { width: number; height: number },
  ...rest: R
) => void {
  return (ctx, state, size, ...rest) =>
    arcadeFx(ctx, spec, state, () => draw(ctx, state, size, ...rest), size);
}

/** Diagnostics for checks: live effect counts on a canvas for one game. */
export function arcadeFxStats(
  ctx: object,
  game: string,
): { particles: number; pops: number; rings: number; lights: number; shaking: boolean; bulbs?: string } {
  const m = memories.get(ctx)?.get(game);
  if (!m) return { particles: 0, pops: 0, rings: 0, lights: 0, shaking: false };
  const now = clock();
  const bulbs = m.bulbs && now - m.bulbsAt >= 0 && now - m.bulbsAt < m.bulbsMs ? m.bulbs.pattern : undefined;
  return {
    ...(bulbs ? { bulbs } : {}),
    lights: m.lights.filter((l) => now - l.born < ARCADE_FX_LIGHTS_MS).length,
    particles: m.particles.filter((p) => now - p.born < p.life).length,
    pops: m.pops.filter((p) => now - p.born < p.life).length,
    rings: m.rings.filter((r) => now - r.born < r.life).length,
    shaking: now - m.shakeAt >= 0 && now - m.shakeAt < m.shakeMs,
  };
}

/**
 * Diagnostics for checks (the Action overhaul, stage 2): whether a success moment is live on this canvas, and whether it
 * is drawn as the edge glow (false on an edgeless spec, whose `moment` hook draws it instead).
 */
export function arcadeFxMomentStats(ctx: object, spec: { game: string; edgeGlow?: boolean }): { live: boolean; edgeGlow: boolean; at: ArcadeFxPoint | null } {
  const m = memories.get(ctx)?.get(spec.game);
  if (!m) return { live: false, edgeGlow: false, at: null };
  const age = clock() - m.edgeAt;
  const live = age >= 0 && age < ARCADE_FX_MOMENT_MS;
  return { live, edgeGlow: live && !arcadeFxEdgeless(spec), at: live ? { x: m.edgeX, y: m.edgeY } : null };
}

/** Diagnostics for checks: whether a miss's edge pulse is up, and its live puffs (Polish 1). */
export function arcadeFxMissStats(ctx: object, game: string): { pulse: boolean; puffs: ArcadeFxPoint[] } {
  const m = memories.get(ctx)?.get(game);
  if (!m) return { pulse: false, puffs: [] };
  const now = clock();
  return {
    pulse: now - m.missAt >= 0 && now - m.missAt < ARCADE_FX_MISS_MS,
    puffs: m.puffs.filter((p) => now - p.born >= 0 && now - p.born < ARCADE_FX_PUFF_MS).map((p) => ({ x: p.x, y: p.y })),
  };
}

/** Text of the pops currently on screen, for checks. */
export function arcadeFxPopTexts(ctx: object, game: string): string[] {
  const m = memories.get(ctx)?.get(game);
  const now = clock();
  return m ? m.pops.filter((p) => now - p.born < p.life).map((p) => p.text) : [];
}

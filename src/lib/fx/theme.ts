import type { PuzzleCategory, PuzzleType } from "@/lib/duel/types";
import { SOUND_MANIFEST, type SoundId } from "./manifest";

export const FX_HOOKS = [
  "onRoundStart",
  "onCountdown",
  "onPlace",
  "onMove",
  "onCorrect",
  "onWrong",
  "onStageComplete",
  "onComplete",
  "onCombo",
  "onTimerWarning10",
  "onTimerWarning5",
  "onTimeUp",
  "onSubmit",
  "onRevealScore",
  "onPodium",
  "onReaction",
] as const;
export type FxHook = (typeof FX_HOOKS)[number];
export type Primitive =
  "pop" | "shake" | "burst" | "trail" | "glow" | "scorePop" | "timerPulse" | "slideIn" | "slideOut";
export interface GameTheme {
  accent: PuzzleCategory;
  particleShape: "disc" | "square" | "diamond";
  sounds: Partial<Record<FxHook, SoundId>>;
  overrides: Partial<Record<FxHook, Primitive>>;
  /** In-round music bed, or null for silence. */
  music: SoundId | null;
}
/** Fallback for puzzle games without a per-game mapping. */
const CATEGORY_MUSIC: Partial<Record<PuzzleCategory, SoundId>> = {
  word: "music_word_1",
  number: "music_number_1",
  speed: "music_speed_1",
  attention: "music_attention_1",
  logic: "music_logic_1",
  pattern: "music_pattern_1",
};
/** Per-game puzzle round music (includes arcade-engine puzzle games such as Ten Drop). */
const PUZZLE_MUSIC: Partial<Record<PuzzleType, SoundId>> = {
  // Minefield keeps its arcade bed as a Logic game (13 Nov 2026).
  minesweeper: "music_minesweeper",
  wordsmith: "music_word_1",
  // Word Thief (Dec 2026): a Word bed until its own (music_word_wordthief) is recorded.
  wordthief: "music_word_2",
  letterwheel: "music_word_1",
  strikeout: "music_word_1",
  codeword: "music_word_2",
  swapword: "music_word_3",
  wordhunt: "music_word_2",
  wordsearch: "music_word_2",
  tilegrid: "music_word_3",
  wordslide: "music_word_3",
  wordfall: "music_word_2",
  target: "music_number_1",
  equation: "music_number_1",
  balance: "music_number_2",
  numpyramid: "music_number_2",
  trail: "music_logic_3",
  measure: "music_number_1",
  checkout: "music_number_2",
  numline: "music_number_3",
  tendrop: "music_number_3",
  // Snap (Dec 2026): a Speed bed until its own (music_speed_snap) is recorded.
  snap: "music_speed_2",
  // Who Blows First (27 Dec 2026): a Number bed until its own (music_number_blowfirst) is recorded.
  blowfirst: "music_number_3",
  // Trio (Dec 2026): a Pattern bed until its own (music_pattern_trio) is recorded.
  trio: "music_pattern_1",
  reaction: "music_speed_1",
  stopwatch: "music_speed_1",
  numhunt: "music_speed_2",
  chain: "music_speed_2",
  whack: "music_speed_3",
  clayshoot: "music_speed_3",
  sprint: "music_speed_2",
  spotdiff: "music_attention_1",
  countup: "music_attention_1",
  symscan: "music_attention_2",
  pairmatch: "music_attention_2",
  stroop: "music_attention_3",
  maze: "music_attention_3",
  tiles: "music_pattern_1",
  rings: "music_pattern_1",
  blockparty: "music_pattern_1",
  unblock: "music_pattern_2",
  iceslide: "music_pattern_2",
  gravity: "music_pattern_3",
  laser: "music_pattern_3",
  sudoku: "music_logic_1",
  nonogram: "music_logic_1",
  shikaku: "music_logic_1",
  fences: "music_logic_2",
  fillomino: "music_logic_1",
  bridges: "music_logic_3",
  kakuro: "music_number_2",
  lightup: "music_logic_1",
  tents: "music_logic_1",
  pipes: "music_logic_2",
  lightsout: "music_logic_2",
  flow: "music_logic_2",
  flood: "music_logic_2",
  safe: "music_logic_2",
  push: "music_logic_3",
  tower: "music_logic_3",
  tubes: "music_logic_3",
  bomb: "music_logic_3",
};
/** Arcade round music is per game; Beat has none (its chart is the music). */
const WORLD_MUSIC: Partial<Record<PuzzleType, SoundId>> = {
  hover: "music_hover",
  snake: "music_eatgrow",
  breaker: "music_breaker",
  // Pinball has no track of its own yet: it borrows Rally's Retro track.
  pinball: "music_rally",
  // Cards & Board (30 Oct 2026): no tracks of their own yet; all five borrow Gemstone's calm bed.
  minesweeper: "music_minesweeper",
  mahjong: "music_matchup",
  freecell: "music_matchup",
  tripeaks: "music_matchup",
  pokersquares: "music_matchup",
  fivehands: "music_matchup",
  pyramid: "music_matchup",
  golfsol: "music_matchup",
  rummy: "music_matchup",
  muggins: "music_matchup",
  // Blockfall and Alley Roll (1 Nov 2026): their own slots, on borrowed tracks (manifest.ts).
  blockfall: "music_blockfall",
  alleyroll: "music_alleyroll",
  // The Sports group (30 Oct 2026) has no tracks of its own yet: it borrows existing real-world beds.
  homerun: "music_skyline",
  // Iron Wall (id bastion, Action): its own slot, on Wavefront's driving bed until its own recording is set (manifest.ts).
  bastion: "music_bastion",
  // The Storm (Joulz, 18 Dec 2026): Iron Wall's driving bed until its own slot (music_storm, silent) has a file.
  storm: "music_bastion",
  // Charge & Bank (Joulz, 18 Dec 2026): Blockzone's bed until its own slot (music_chargebank, silent) has a file.
  chargebank: "music_blockfall",
  // Circuit Duel (Joulz, 18 Dec 2026): Blockzone's bed until its own slot (music_circuit, silent) has a file.
  circuit: "music_blockfall",
  // The Divide (Joulz, 19 Dec 2026): Iron Wall's driving bed until its own slot (music_divide, silent) has a file.
  divide: "music_bastion",
  // The Reactor (19 Dec 2026): no track of its own yet; it borrows Iron Wall's driving bed.
  reactor: "music_bastion",
  freekick: "music_cross",
  // Puck Rush (Dec 2026): no track of its own yet; it borrows Free Kick's bed.
  puckrush: "music_cross",
  racing: "music_junction",
  minigolf: "music_cross",
  pool: "music_matchup",
  curling: "music_skyline",
  rally: "music_rally",
  burst: "music_burst",
  orbit: "music_orbit",
  nightshift: "music_nightshift",
  // Vertigo (Dec 2026): no track of its own yet; it borrows Orbit's bed.
  vertigo: "music_orbit",
  wavefront: "music_wavefront",
  tilt: "music_tilt",
  balltrack: "music_balltrack",
  // Full-suite fallout (21 Dec 2026): these five had no round music at all (sound-controls-check needs a bed under every live game).
  // Each borrows an existing bed until its own slot has a file, like Puck Rush and Vertigo above; the picks are a stopgap for Codex/Joe to change.
  // Swerve (back from retirement) and Touchdown fly: Orbit's bed. Downhill and Slipstream race: Junction's bed. Gold Rush: Blockzone's bed.
  swerve: "music_orbit",
  touchdown: "music_orbit",
  downhill: "music_junction",
  slipstream: "music_junction",
  // Stampede (27 Dec 2026): Junction's bed until its own (music_stampede) is recorded.
  stampede: "music_junction",
  goldrush: "music_blockfall",
  bintoss: "music_bintoss",
  bullseye: "music_bullseye",
  inkbridge: "music_inkbridge",
  // Outpost (Dec 2026): no track of its own yet; it borrows Rainbow Bridge’s Strategy bed.
  outpost: "music_inkbridge",
  snip: "music_snip",
  flip: "music_flip",
  swing: "music_swing",
  // Moon Climb (Ricochet) has its own bed, music_ricochet (Joe's recording since 3 Nov 2026).
  ricochet: "music_ricochet",
  slice: "music_slice",
  skyline: "music_skyline",
  junction: "music_junction",
  cross: "music_cross",
  bubble: "music_bubble",
  matchup: "music_matchup",
};
/**
 * A game's own bed once its slot has a file (docs/sound-cues/music.md):
 * `music_<gameId>` for arcade, `music_<category>_<gameId>` for puzzles (so the
 * puzzle volume ramp still applies). Null until then: the shared bed plays.
 */
function ownMusic(id: string): SoundId | null {
  const entry = (
    SOUND_MANIFEST as Record<string, { channel: string; url: string | null } | undefined>
  )[id];
  return entry?.channel === "music" && entry.url ? (id as SoundId) : null;
}
function puzzleMusic(type: PuzzleType | undefined, category: PuzzleCategory): SoundId | null {
  return (
    (type ? (ownMusic(`music_${category}_${type}`) ?? PUZZLE_MUSIC[type]) : undefined) ??
    CATEGORY_MUSIC[category] ??
    null
  );
}
export function roundMusicFor(
  type: PuzzleType | undefined,
  category: PuzzleCategory,
): SoundId | null {
  // Tempo's own track is tick-locked to its chart (syncBeatTrack), never the round's bed.
  if (type === "beat") return null;
  return category === "arcade"
    ? type
      ? (ownMusic(`music_${type}`) ?? WORLD_MUSIC[type] ?? null)
      : null
    : puzzleMusic(type, category);
}
/** onSubmit is visual-only (lock pop); it has no sound. */
export const DEFAULT_SOUNDS: Partial<Record<FxHook, SoundId>> = {
  onRoundStart: "round_start",
  onCountdown: "countdown_step",
  onPlace: "place",
  onMove: "move",
  onCorrect: "correct",
  onWrong: "wrong",
  onStageComplete: "stage_complete",
  onComplete: "complete",
  onCombo: "combo",
  onTimerWarning10: "warning_10",
  onTimerWarning5: "warning_5",
  onTimeUp: "time_up",
  onRevealScore: "reveal_score",
  onPodium: "podium_fanfare",
  onReaction: "reaction",
};
/** Presentation overrides only. Category is supplied by the authoritative registry. */
export const GAME_THEME_OVERRIDES: Partial<Record<PuzzleType, Partial<GameTheme>>> = {};
export function gameTheme(
  type: PuzzleType | undefined,
  category: PuzzleCategory = "arcade",
): GameTheme {
  const override = type ? GAME_THEME_OVERRIDES[type] : undefined;
  return {
    accent: category,
    particleShape: "disc",
    ...override,
    sounds: { ...DEFAULT_SOUNDS, ...override?.sounds },
    overrides: override?.overrides ?? {},
    music: override?.music !== undefined ? override.music : roundMusicFor(type, category),
  };
}

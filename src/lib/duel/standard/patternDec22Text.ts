/**
 * The Pattern games' words on their 22 Dec 2026 stamps (patternDec22.ts; docs/gameplay/games/<type id>.md): the "?" help's
 * SCORE text and the round intro's SCORE line (at most 90 characters), from the numbers the graders use. Shared, pure.
 */
import { PUSH_PLATE_FULL_BY_S } from "@/lib/levels/pattern/push.levels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import { LEVEL_LABEL, type Level } from "@/lib/levels/levels";
import type { PuzzleType } from "../types";
import { puzzleScoreList } from "../scoreList";
import { PAR_MOVES_STD, PAR_STRICT_FULL_BY_S } from "../parMoves";
import { TOPSY_SWITCH_LEVELS } from "@/lib/levels/pattern/gravity.levels";
import { PIPES_VALVE_LEVELS } from "@/lib/levels/pattern/pipes.levels";
import { BLOCK_JOIN_STD, FLOW_LANES_STD, FLOW_REV3_FULL_BY_S, LASER_GLASS_STD, LASER_REV4_FULL_BY_S, PATTERN_STD, PIPES_VALVE_STD, PUSH_PLATE_STD, PUSH_STD } from "./patternRules";
import { settingsFullByS } from "./plLevelSpeed";
import { flowLevelTimes, laserLevelTimes } from "./patternText";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import { LEVEL_LABEL } from "@/lib/levels/levels";

/** The levels whose full-speed time is not Normal's, from the level tables the grader reads. */
function otherTimes(type: "unblock" | "blockparty" | "iceslide", normalS: number): string {
  return (["easy", "hard", "expert"] as const)
    .flatMap((level) => {
      const s = gameLevelSettings<{ speedFullByS?: number; fullByS?: number }>(type, level);
      const at = s?.speedFullByS ?? s?.fullByS;
      return at && at !== normalS ? [`${LEVEL_LABEL[level]} ${at} s`] : [];
    })
    .join(", ");
}

const total = "{max}" as unknown as number;

/** The levels' own full-speed times, from the levels registry: "Hard 28 s, Expert 38 s". */
function speedNote(type: PuzzleType, levels: readonly Exclude<Level, "normal">[]): string {
  return levels.map((level) => `${LEVEL_LABEL[level]} ${settingsFullByS(gameLevelSettings(type, level))} s`).join(", ");
}

export const PATTERN_DEC22_HELP = {
  unblock: puzzleScoreList({
    finish: "every glowing car at its gate at the same time",
    speed: { max: PATTERN_STD.unblock.speed, fullByS: PATTERN_STD.unblock.fullByS, note: speedNote("unblock", ["hard", "expert"]) },
    bonuses: [{ label: "Moves", how: "the fewest slides (par, shown) for all of it, less for each one over, nothing at twice that", max: PATTERN_STD.unblock.par! }],
    unfinished: "how many fewer slides the lot needs than at the start; a car at its gate earns nothing by itself",
    total,
  }),
  flow: puzzleScoreList({
    finish: "join every pair and fill the board",
    speed: { max: FLOW_LANES_STD.speed, fullByS: FLOW_REV3_FULL_BY_S, note: flowLevelTimes() || undefined },
    bonuses: [{ label: "Clean lines", how: `${FLOW_LANES_STD.perBreak} less for each finished line you break, by drawing, Undo or Reset; trimming an unfinished line is free`, max: FLOW_LANES_STD.clean }],
    unfinished: "the pairs you closed and the squares on their lines, half each; loose lines earn nothing",
    total,
  }),
  laser: puzzleScoreList({
    finish: "light all six gems in one shot that meets no bomb",
    speed: { max: LASER_GLASS_STD.speed, fullByS: LASER_REV4_FULL_BY_S, note: laserLevelTimes() || undefined },
    bonuses: [{ label: "Mirrors", how: "the fewest mirrors the board can be lit with (par, shown) on the winning shot, less for each one over, nothing at twice that; the splitter isn’t counted", max: LASER_GLASS_STD.mirrors }],
    unfinished: `your best single shot that met no bomb, ${LASER_GLASS_STD.perGem} a gem and up to ${LASER_GLASS_STD.earlyPerGem} more a gem for firing it early; a layout you never fired earns nothing`,
    total,
  }),
  gravity: puzzleScoreList({
    finish: "clear every board",
    speed: { max: PAR_MOVES_STD.speed, fullByS: TOPSY_SWITCH_LEVELS.normal.fullByS, note: `Easy ${TOPSY_SWITCH_LEVELS.easy.fullByS} s, Hard ${TOPSY_SWITCH_LEVELS.hard.fullByS} s, Expert ${TOPSY_SWITCH_LEVELS.expert.fullByS} s` },
    bonuses: [{ label: "Tilts", how: "clear every board in the fewest tilts (par, shown), less for each one over, nothing at one and a half times that; the marbles’ own rolls after a tray turn aren’t counted", max: PAR_MOVES_STD.par }],
    unfinished: "the share of the marbles home, more for doing it early; wasted tilts take it down",
    total,
  }),
  pipes: puzzleScoreList({
    finish: "fill every pipe with water, every opening joined",
    speed: { max: PIPES_VALVE_STD.speed, fullByS: PIPES_VALVE_LEVELS.normal.fullByS, note: `Easy ${PIPES_VALVE_LEVELS.easy.fullByS} s, Hard ${PIPES_VALVE_LEVELS.hard.fullByS} s, Expert ${PIPES_VALVE_LEVELS.expert.fullByS} s; the last pipe filling stops the clock` },
    bonuses: [{ label: "Turns", how: "the fewest quarter turns, either way (par, shown) for all of it, less for each one over, nothing at twice that; the valve isn’t a turn, and turning back counts", max: PIPES_VALVE_STD.turns }],
    unfinished: "the share of the pipes joined to the valve with every opening answered, beyond the deal’s; water alone earns nothing",
    total,
  }),
  push: puzzleScoreList({
    finish: "every crate on a mark at the same time",
    speed: { max: PUSH_PLATE_STD.speed, fullByS: PUSH_PLATE_FULL_BY_S },
    bonuses: [{ label: "Moves", how: "the fewest pushes (par, shown) for all of it, less for each one over, nothing at twice that; a push that stays and each Undo is a move, and Reset keeps the count", max: PUSH_PLATE_STD.moves }],
    unfinished: `${PUSH_STD.perCrate} for each more crate on a mark than at the start, up to ${PUSH_STD.earlyPerCrate} more for getting it there early; wasted moves take it down`,
    total,
  }),
  blockparty: puzzleScoreList({
    finish: "cover every free square with every stud in its socket",
    speed: { max: BLOCK_JOIN_STD.speed, fullByS: PATTERN_STD.blockparty.fullByS, note: speedNote("blockparty", ["hard", "expert"]) },
    bonuses: [{ label: "Clean fit", how: `${BLOCK_JOIN_STD.perClash} less for each drop that makes a clash; lifting a piece, hovering and a drop that is refused are free`, max: BLOCK_JOIN_STD.clean }],
    unfinished: `${BLOCK_JOIN_STD.covered} for the share of the squares covered and ${BLOCK_JOIN_STD.joins} for the share of the joins made; clashing pieces count for nothing`,
    total,
  }),
  iceslide: puzzleScoreList({
    finish: "reach the exit",
    speed: { max: PAR_MOVES_STD.speed, fullByS: PAR_STRICT_FULL_BY_S.iceslide, note: speedNote("iceslide", ["easy", "hard", "expert"]) },
    bonuses: [{ label: "Slides", how: "reach it in the fewest slides (par, shown), less for each one over, nothing at twice that", max: PAR_MOVES_STD.par }],
    unfinished: "how many fewer slides the exit needs than at the start, counting the ice you broke",
    total,
  }),
} as const;

export const PATTERN_DEC22_INTRO = {
  flow: "Join every pair, fill the board; bonuses for speed and unbroken lines. Up to {max}.",
  laser: "Light all six gems in one safe shot; bonuses for speed and few mirrors. Up to {max}.",
  gravity: "Clear every board; bonuses for speed and the fewest tilts. Up to {max}.",
  pipes: "Fill every pipe with water; bonuses for speed and the fewest turns. Up to {max}.",
  push: "Every crate on a mark; bonuses for speed and the fewest moves. Up to {max}.",
  blockparty: "Fill the board, studs in sockets; bonuses for speed and no clashes. Up to {max}.",
  iceslide: "Reach the exit; bonuses for speed and the fewest slides. Up to {max}.",
  unblock: "Every glowing car home at once; bonuses for speed and the fewest moves. Up to {max}.",
} as const;

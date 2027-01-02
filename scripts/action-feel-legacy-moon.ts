/** Moon Climb's checkpoint and run string, for action-feel-legacy-lib.ts (tool code). */
import { moonCheckpoint, NINJA_CHECKPOINT_INTERVAL } from "../src/lib/arcade/ricochetNinja";
import { encodeMoonRun } from "../src/lib/duel/ricochet";
export const MOON_PHONE = { checkpoint: moonCheckpoint, interval: NINJA_CHECKPOINT_INTERVAL, encode: encodeMoonRun };

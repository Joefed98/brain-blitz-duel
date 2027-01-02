/** The TV party games' sims, one line each: what the live server can play (../../crowd/games.ts) and the app replays. */
import { offBalance } from "./offBalance";
import { ringOut } from "./ringOut";
import { storm } from "./storm";
import { jumpStart } from "./jumpStart";
import { lastFloor } from "./lastFloor";
import { hotPotato } from "./hotPotato";
import { brink } from "./brink";
import { goldGrab } from "./goldGrab";
import { deadStill } from "./deadStill";
import { deflect } from "./deflect";
import { blastMaze } from "./blastMaze";
import { spitfire } from "./spitfire";
import { goingUp } from "./goingUp";
import { bluff } from "./bluff";
import { decoys } from "./decoys";
import type { AnyPartySim } from "./kit";

export const PARTY_SIMS = [offBalance, ringOut, storm, jumpStart, lastFloor, hotPotato, brink, goldGrab, deadStill, deflect, blastMaze, spitfire, goingUp, bluff, decoys] as unknown as readonly AnyPartySim[];
export const partySimFor = (id: string, rev: number): AnyPartySim | null => PARTY_SIMS.find((g) => g.id === id && g.rev === rev) ?? null;

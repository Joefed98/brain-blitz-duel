/** The live games a whole room plays on one field: one line each. No line: the Worker refuses the ticket. */
import { commonRoomGame } from "../games/common/room";
import { sprintLiveGame } from "../games/sprint/race";
import { trioRoomGame } from "../games/trio/room";
import type { AnyCrowdGame, CrowdGameLookup } from "./game";

const GAMES = [sprintLiveGame, commonRoomGame, trioRoomGame] as unknown as readonly AnyCrowdGame[];

export const crowdGameFor: CrowdGameLookup = (id, rev) => GAMES.find((g) => g.id === id && g.rev === rev) ?? null;
/** As `<id>@<rev>`, for the Worker's list. */
export const CROWD_SUPPORTED: readonly string[] = GAMES.map((g) => `${g.id}@${g.rev}`);

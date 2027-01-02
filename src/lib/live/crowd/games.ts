/** The live games a whole room plays on one field: one line each. No line: the Worker refuses the ticket. */
import { sprintLiveGame } from "../games/sprint/race";
import { PARTY_SIMS } from "../games/party/sims";
import type { AnyCrowdGame, CrowdGameLookup } from "./game";

const GAMES = [sprintLiveGame, ...PARTY_SIMS] as unknown as readonly AnyCrowdGame[];

export const crowdGameFor: CrowdGameLookup = (id, rev) => GAMES.find((g) => g.id === id && g.rev === rev) ?? null;
/** As `<id>@<rev>`, for the Worker's list. */
export const CROWD_SUPPORTED: readonly string[] = GAMES.map((g) => `${g.id}@${g.rev}`);

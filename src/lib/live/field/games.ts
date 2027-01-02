/**
 * The live games the server can run (a ticket naming anything else is refused). Adding one is its own folder under
 * src/lib/live/games/ and one line here: the only framework file another game's session touches. Append, never reorder.
 */
import { divideLiveGame } from "../games/divide/game";
import { puckRushLiveGame } from "../games/puckrush/game";
import { blockzoneLiveGame } from "../games/blockzone/game";
import { blockzoneTradeGame } from "../games/blockzone/trade";
import { cueBallLiveGame } from "../games/cueball/game";
import { curlChampLiveGame, curlChampLiveGame2 } from "../games/curlchamp/game";
import { rallyLiveGame } from "../games/rally/game";
import { stormLiveGame } from "../games/storm/game";
import { circuitLiveGame } from "../games/circuit/game";
import { commonLiveGame } from "../games/common/game";
import { trioLiveGame } from "../games/trio/game";
import { thiefLiveGame } from "../games/thief/game";
import type { AnyFieldGame } from "./game";

const GAMES: readonly AnyFieldGame[] = [
  rallyLiveGame as unknown as AnyFieldGame, //
  puckRushLiveGame as unknown as AnyFieldGame,
  blockzoneLiveGame as unknown as AnyFieldGame,
  cueBallLiveGame as unknown as AnyFieldGame,
  curlChampLiveGame as unknown as AnyFieldGame,
  curlChampLiveGame2 as unknown as AnyFieldGame,
  blockzoneTradeGame as unknown as AnyFieldGame,
  stormLiveGame as unknown as AnyFieldGame,
  divideLiveGame as unknown as AnyFieldGame,
  circuitLiveGame as unknown as AnyFieldGame,
  commonLiveGame as unknown as AnyFieldGame,
  trioLiveGame as unknown as AnyFieldGame,
  thiefLiveGame as unknown as AnyFieldGame,
];

/** Finds a game by its ticket. The checks and the try-it page pass their own. */
export type FieldGameLookup = (id: string, rev: number) => AnyFieldGame | null;

export const fieldGameFor: FieldGameLookup = (id, rev) => GAMES.find((g) => g.id === id && g.rev === rev) ?? null;

/** What GET …/supported answers: `<id>@<rev>`. */
export const FIELD_SUPPORTED: readonly string[] = GAMES.map((g) => `${g.id}@${g.rev}`);

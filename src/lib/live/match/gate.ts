/**
 * May this round be dealt live? (docs/live/server-plan.md section 16.) Asked before a room or a rated match is dealt, never
 * after: a stamped round can't be played as an ordinary one, so it is dealt only where everything it needs is there. Every
 * doubt is a no, and a no deals the ordinary round. Pure; `liveSupport` is its one question to the live server.
 */
import { LIVE_PUCK_RUSH_ENABLED } from "@/config/livePuckRushConfig";
import { LIVE_CUE_BALL_ENABLED } from "@/config/liveCueBallConfig";
import { LIVE_CURL_CHAMP_ENABLED } from "@/config/liveCurlChampConfig";
import { LIVE_RACES_ON } from "@/config/liveRacesConfig";
import { LIVE_RALLY_ENABLED } from "@/config/liveRallyConfig";
import { LIVE_STORM_ENABLED } from "@/config/liveStormConfig";
import { LIVE_DIVIDE_ENABLED } from "@/config/liveDivideConfig";
import { LIVE_CIRCUIT_ENABLED } from "@/config/liveCircuitConfig";
import { LIVE_COMMON_ENABLED } from "@/config/liveCommonConfig";
import { LIVE_TRIO_ENABLED } from "@/config/liveTrioConfig";
import { LIVE_THIEF_ENABLED } from "@/config/liveThiefConfig";
import { LIVE_COMMON_ROOM_ENABLED } from "@/config/liveCommonRoomConfig";
import { LIVE_TRIO_ROOM_ENABLED } from "@/config/liveTrioRoomConfig";
import { partyGamesOn, partyKey } from "@/lib/party/catalogue";
import { FIELD_PROTOCOL_VERSION } from "../field/protocol";
import { BLOCKZONE_LIVE_ENABLED } from "../games/blockzone/switch";

/** What the live server says of itself (GET /live/field/supported and /live/crowd/supported). */
export interface LiveSupport {
  on: boolean;
  games: readonly string[];
}

/**
 * The live games this build has a player's screen for, as `<id>@<rev>`: what a phone says it can play, and what the app may
 * deal once the switches are on: only those whose own switch is on too. A game is added here by the change that adds its screen and its result (screens.ts).
 */
export const LIVE_STAGES: readonly string[] = [
  ...(LIVE_RALLY_ENABLED ? ["rallylive@1"] : []),
  ...(LIVE_PUCK_RUSH_ENABLED ? ["puckrushlive@1"] : []),
  ...(LIVE_CUE_BALL_ENABLED ? ["cueball@1"] : []),
  ...(LIVE_CURL_CHAMP_ENABLED ? ["curlchamp@2"] : []),
  ...(BLOCKZONE_LIVE_ENABLED ? ["blockzonelive@2"] : []),
  ...(LIVE_STORM_ENABLED ? ["stormlive@1"] : []),
  ...LIVE_RACES_ON,
  ...(LIVE_DIVIDE_ENABLED ? ["dividelive@1"] : []),
  ...(LIVE_CIRCUIT_ENABLED ? ["circuitlive@1"] : []),
  ...(LIVE_COMMON_ENABLED ? ["commonlive@1"] : []),
  ...(LIVE_TRIO_ENABLED ? ["triolive@1"] : []),
  ...(LIVE_THIEF_ENABLED ? ["thieflive@1"] : []),
  ...(LIVE_COMMON_ROOM_ENABLED ? ["commonparty@1"] : []),
  ...(LIVE_TRIO_ROOM_ENABLED ? ["trioparty@1"] : []),
  ...partyGamesOn().map(partyKey),
];

export interface LiveDealAsk {
  /** `<id>@<rev>`. */
  game: string;
  /** The app's own switches for it: live games, and the game's. */
  switches: readonly boolean[];
  /** The live server's word, or null when it gave none. */
  support: LiveSupport | null;
  /** The live games each player's phone says it can play; null for one that said nothing (an older page still open). */
  phones: readonly (readonly string[] | null)[];
  /** The players it takes, at least and at most. */
  seats: readonly [number, number];
  stages?: readonly string[];
}

export type LiveDealAnswer = { ok: true } | { ok: false; why: "switched off" | "no screen for it" | "the live server isn't there" | "the live server is off" | "the live server hasn't this game" | "players" | "a phone can't play it" };

export function mayDealLive({ game, switches, support, phones, seats: [least, most], stages = LIVE_STAGES }: LiveDealAsk): LiveDealAnswer {
  const no = (why: Extract<LiveDealAnswer, { ok: false }>["why"]): LiveDealAnswer => ({ ok: false, why });
  if (!switches.length || !switches.every((on) => on)) return no("switched off");
  if (!stages.includes(game)) return no("no screen for it");
  if (!support) return no("the live server isn't there");
  if (!support.on) return no("the live server is off");
  if (!support.games.includes(game)) return no("the live server hasn't this game");
  if (phones.length < least || phones.length > most) return no("players");
  return phones.every((can) => can?.includes(game)) ? { ok: true } : no("a phone can't play it");
}

/** The live server's word, or null: no answer in time, not this protocol, or anything it doesn't expect. Never throws. */
export async function liveSupport(kind: "field" | "crowd", origin: string, ask: typeof fetch = fetch, waitMs = 1_500): Promise<LiveSupport | null> {
  try {
    const res = await ask(`${origin}/live/${kind}/supported`, { signal: AbortSignal.timeout(waitMs) });
    if (!res.ok) return null;
    const { v, on, games } = (await res.json()) as { v?: unknown; on?: unknown; games?: unknown };
    return v === FIELD_PROTOCOL_VERSION && typeof on === "boolean" && Array.isArray(games) && games.every((g) => typeof g === "string") ? { on, games } : null;
  } catch {
    return null;
  }
}

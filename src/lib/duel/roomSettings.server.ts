/**
 * Room settings on the server (31 Oct 2026; rules in roomSettings.ts): the only writer of a room's settings.
 * Host only, lobby only, validated, stored in `duels.selected_categories` (picks then `rounds:N`) and, when the
 * sheet sends it, the scoring choice in `duels.scoring_mode` (scoringMode.ts), written with
 * the room still waiting so a change racing the start can't land after it. room-settings-check runs this
 * against an in-memory duels table.
 */
import {
  clampRounds,
  encodeRoomSettings,
  readRoomSettings,
  roomFormatOf,
  roomSettingsUnlocked,
  storedJoulz,
  validateRoomSettings,
  withKind,
  withRoomFormat,
  type RoomSettings,
} from "./roomSettings";
import { offeredFormat } from "./roomFormats/format";
import { isScoringMode, type ScoringMode } from "./scoringMode";
import { dbError, orThrow } from "./dbError";
import { partyGamesBuilt } from "@/lib/party/games";
import { asKind, type RoomKind } from "@/lib/party/kind";
import type { Db } from "@/lib/data/db.server";
import { readRoomForSettings, writeRoomSettings } from "@/lib/data/rooms.server";
import { DEALING_MESSAGE, dealClaimFresh } from "./dealClaim";

export type SettingsChange = { ok: true; settings: RoomSettings } | { ok: false; message: string };

/** Host only, in the lobby: stores the room's settings. */
export async function changeRoomSettings(
  client: Db,
  roomId: string,
  userId: string,
  input: unknown,
): Promise<SettingsChange> {
  const { data: room, error } = await readRoomForSettings(client, roomId);
  if (error) throw dbError(error, "roomSettings");
  if (!room) return { ok: false, message: "That room no longer exists." };
  if (room.host_user_id !== userId)
    return { ok: false, message: "Only the host can change the room settings." };
  if (room.status !== "waiting" || room.disbanded_at)
    return { ok: false, message: "This game’s already started." };
  // Not while the rounds are being dealt (Security C1a): the deal reads the settings as they stood at its claim.
  if (dealClaimFresh(room.start_claimed_at, Date.now())) return { ok: false, message: DEALING_MESSAGE };
  if (!roomSettingsUnlocked())
    return { ok: false, message: "Room settings are part of Joulz Plus." };
  // A phone that doesn't send the Joulz switch (an older build) leaves the room's as it is.
  const valid = validateRoomSettings(input, storedJoulz(Array.isArray(room.selected_categories) ? room.selected_categories : []));
  if (!valid.ok) return valid;
  // Scoring (scoringMode.ts) is optional: a phone that doesn't send it (the column is missing, or an older
  // build) leaves the room's scoring as it is.
  const scoringIn = (input as { scoring?: unknown } | null)?.scoring;
  if (scoringIn !== undefined && !isScoringMode(scoringIn))
    return { ok: false, message: "Choose Total score or Placings." };
  const scoring = scoringIn as ScoringMode | undefined;
  const write = (withScoring: boolean) =>
    writeRoomSettings(client, roomId, encodeRoomSettings(valid.settings), withScoring ? scoring : undefined);
  let { data: written, error: writeError } = await write(true);
  if (writeError && scoring !== undefined && isMissingScoringColumn(writeError)) {
    // Before the migration: Total score is what every room plays already; Placings can't be stored yet.
    if (scoring === "placings")
      return { ok: false, message: "Placings scoring isn’t available yet." };
    ({ data: written, error: writeError } = await write(false));
  }
  if (writeError) throw dbError(writeError, "roomSettings");
  if (!written) {
    // A claim taken since the read holds the room; otherwise it has started.
    const now = orThrow(await readRoomForSettings(client, roomId), "roomSettings");
    return { ok: false, message: now?.status === "waiting" && !now.disbanded_at ? DEALING_MESSAGE : "This game’s already started." };
  }
  console.log(
    `[room-settings] room=${room.room_code} ${encodeRoomSettings(valid.settings).join(",")}${scoring ? ` scoring=${scoring}` : ""}`,
  );
  return { ok: true, settings: valid.settings };
}

/** PostgREST's "no such column" (the scoring migration not applied yet). */
function isMissingScoringColumn(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST204" ||
    error.code === "42703" ||
    /scoring_mode/.test(error.message ?? "")
  );
}

/**
 * A new room's stored settings, from the host's last room: settings as saved there, a legacy room's
 * categories read as settings (Arcade as its five groups, its 6 or 7 rounds), the defaults for a first room.
 */
export function rememberedSettings(previous: unknown): string[] {
  // A new room deals from today's games, whatever the last one dealt from.
  const { beforeJan2: _era, ...last } = readRoomSettings(previous ?? null).settings;
  // A new room always carries the Joulz switch: the last room's, or on after a room from before it.
  const joulz = last.joulz ?? true;
  const settings = { ...last, joulz, rounds: clampRounds(last.rounds, last.picks, joulz) };
  // A format carries over only while formats are on (stage 9), so a room never inherits one the server would refuse. The kind
  // of room never does: its host chooses it each time.
  return encodeRoomSettings(withKind(withRoomFormat(settings, offeredFormat(roomFormatOf(settings))), {}));
}

/** Why this host's rooms can't be of this kind now, or null: the door (roomFeatures/door.server.ts), then the games there are. */
export async function kindRefusal(client: Db, host: string, kind: RoomKind): Promise<string | null> {
  const { kindsOpen } = await import("@/lib/roomFeatures/door.server");
  if (!(await kindsOpen(client, host))) return "Kinds of room aren’t available yet.";
  return kind === "classic" || partyGamesBuilt() ? null : "The party games aren’t ready yet. Choose Classic.";
}

/** A new room's stored settings as the kind its host chose. */
export function rememberedAsKind(remembered: readonly string[], kind: RoomKind): string[] {
  return encodeRoomSettings(asKind(readRoomSettings(remembered).settings, kind));
}

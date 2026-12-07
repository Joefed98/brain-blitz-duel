/**
 * Lane D's moments, group 2 (room flow, final round, winner and podium; 5 Dec 2026, docs/sound-picks-dec-2026/moments.md): the sounds Joe picked for moments that had
 * no manifest slot, each with its file in public/sounds. Spread into the manifest by ./index.ts. Table and call sites: docs/sound-cues/moments-group2.md.
 *
 * Names: the room's own moments are `room.*` (the `room` sound group: loaded with a room, not on the first tap), the celebrations' strike and
 * meter sounds `shared.celebrate.*` (src/lib/fx/celebrations.ts keeps its slot names in that shape), the rated screens' `moment.rated.*`.
 * Every `ms` is the file's exact gapless length (src/lib/mp3Gapless.ts).
 */
import type { SoundEntry } from "../manifest";

/** One recording for the title of rounds 7 to 11 (the last round of a room is `room.finalRound`); a new entry each, as the checks edit entries in place. */
const lateRoundTitle = (): SoundEntry => ({ channel: "effects", frequency: 0, ms: 1917, url: "/sounds/room.round.late.mp3" });

export const GROUP2_MOMENTS = {
  // N049: the lobby's charge meter filling on a join (ChargeMeter, in place of the rotating crackles).
  "shared.celebrate.meterFill": { channel: "effects", frequency: 0, ms: 1000, url: "/sounds/shared.celebrate.meterFill.mp3", volume: 0.7, gapMs: 250 },
  // N050: a player leaves, is removed, or the host changes (the room route's lobby watch, beside player_joined).
  "room.playerLeft": { channel: "effects", frequency: 0, ms: 521, url: "/sounds/room.playerLeft.mp3", gapMs: 300 },
  // N051: the host opens Room settings (RoomSettingsSheet).
  "room.settings.open": { channel: "effects", frequency: 0, ms: 250, url: "/sounds/room.settings.open.mp3", gapMs: 200 },
  // N052: the dropout banner appears (DropoutBanner).
  "room.dropout": { channel: "effects", frequency: 0, ms: 739, url: "/sounds/room.dropout.mp3", gapMs: 4000 },
  // N055: the title of rounds 7 to 11 (rounds 1 to 6 are room.round.1 to 6 in the manifest, repointed to Joe's N053 and N054 picks).
  "room.round.7": lateRoundTitle(),
  "room.round.8": lateRoundTitle(),
  "room.round.9": lateRoundTitle(),
  "room.round.10": lateRoundTitle(),
  "room.round.11": lateRoundTitle(),
  // N059: GO of the room's final round (RoundIntro; goStrike("final")), in place of GO's strike sound.
  "shared.celebrate.finalGo": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/shared.celebrate.finalGo.mp3" },
  // N060: another player taps Ready on the round intro (RoundIntro's ready count rising).
  "room.ready": { channel: "effects", frequency: 0, ms: 477, url: "/sounds/room.ready.mp3", gapMs: 300 },
  // N061: GO (RoundIntro's goStrike(), in place of the zap and the thunder).
  "shared.celebrate.go": { channel: "effects", frequency: 0, ms: 1200, url: "/sounds/shared.celebrate.go.mp3" },
  // N077: the podium's medals drop, bronze, silver, gold (Podium).
  "room.podium.medals": { channel: "effects", frequency: 0, ms: 1154, url: "/sounds/room.podium.medals.mp3" },
  // N078: a top-three player's equipped win celebration or podium entrance plays (PodiumCelebrations).
  "room.podium.celebration": { channel: "effects", frequency: 0, ms: 1215, url: "/sounds/room.podium.celebration.mp3" },
  // N094: the rated VS screen's slam (VsScreen; goStrike("vs"), in place of the room's flash, the zap and the thunder).
  "shared.celebrate.vs": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/shared.celebrate.vs.mp3" },
  // N097: a rated match's room hands over to the result (RatedRoomHandOff).
  "moment.rated.handOver": { channel: "effects", frequency: 0, ms: 1468, url: "/sounds/moment.rated.handOver.mp3" },
  // N098: the rating counting up on a rated result (RatingCountUp, in place of the kit's ticks and landing pop).
  "moment.rated.ratingCount": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/moment.rated.ratingCount.mp3" },
  // N099: placement complete, the tier reveal (PlacementReveal).
  "moment.rated.placement": { channel: "effects", frequency: 0, ms: 2281, url: "/sounds/moment.rated.placement.mp3" },
  // N104: the final round's "Scores are in" screen (ScoresAreIn).
  "room.scoresAreIn": { channel: "effects", frequency: 0, ms: 1480, url: "/sounds/room.scoresAreIn.mp3" },
} satisfies Record<string, SoundEntry>;

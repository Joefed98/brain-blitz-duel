import { FINAL_VOICE_MS, LEAD_SHORT_VOICE_MS, LEAD_VOICE_MS } from "@/components/moments/stage/voiceTimes";
import { FINAL_TITLE_MS, LEAD_MS, LEAD_SHORT_MS, PACE_OVERALL_MS, PACE_TITLE_MS, PREPARE_AGAIN_MS } from "@/lib/duel/momentTimings";
import { STANDINGS_MS } from "@/lib/duel/types";
import { useEffect, useRef } from "react";

import { celebrationSound } from "@/lib/fx/celebrations";
import { roundMusicFor } from "@/lib/fx/theme";
import { puzzleInfo } from "@/lib/duel/catalogue";
import {
  DUEL_START_MS,
  DUEL_START_VOICE_MS,
  ROUND_TITLE_VOICE_CUTOFF_MS,
  ROUND_TITLE_VOICE_MS,
  WINNER_ROLL_END_MS,
  WINNER_ROLL_MS,
  WINNER_VOICE_MS,
} from "@/lib/duel/startPresentation";
import type { PuzzleType } from "@/lib/duel/types";
import { useRoundMusic } from "@/lib/duel/useRoundMusic";
import { topTier } from "@/lib/results/tiers";
import {
  holdMusicBed,
  playCueSlot,
  playSound,
  playVoice,
  queueVoice,
  releaseRoomMusic,
  screenMusic,
  startMusic,
  stopMusic,
  stopSound,
  type VoiceId,
} from "@/lib/sound";
import { useFinalRoundSound } from "@/lib/sound/useFinalRoundSound";
import type { TvView } from "@/lib/tv/tv";
import type { TvSounds } from "@/lib/tv/tvOnce";
import { TV_BEDS, type TvMoment } from "@/lib/tv/tvShow";

/** A moment's sound plays only if the TV is there for it (a TV opened late, or reloaded, never replays one). */
const LATE_MS = 1_000;
/**
 * The voice lines a TV a moment behind the phones still plays, late rather than never (the rooms audit's F2, Dec 2026: the
 * TV polls, so it can reach a moment up to two seconds after the phones did). "Prepare to duel" and "Time's up" up to 3 s
 * late (Prepare to Duel lasts 6 s, the reveal at least 9 s); the round title's number up to 1.8 s (its 3 s title is over
 * before a later line would end).
 */
export const TV_VOICE_LATE_MS = 3_000;
export const TV_TITLE_VOICE_LATE_MS = 1_800;

/** When the TV's podium names land, and the winner's crash with them (tvLayout's scene, stage 8's timings). */
export interface TvWinnerBeats {
  winnerName: number;
}

/**
 * Every room sound, played from the TV (the TV as the show, 5 Dec 2026; tvShow.ts): the screen beds, the round's music
 * on the room's own clock, the voice lines on each moment's own timings (the same constants the room's
 * screens use), the winner reveal's drumroll and crash, the tier sting for the round's top score, and the closing lines.
 * The room moments' named cues (room.prepare, room.round.N, room.finalRound) are played by the moment components
 * themselves (ShowPrepare, RoomMomentFx), as on the phones. Nothing plays until the TV's Sound on unlocks audio.
 * `sounds`: every sound but the beds plays once for the thing it announces, however often the TV is told of it (tvOnce.ts).
 */
export function useTvSound(view: TvView, moment: TvMoment, on: boolean, now: () => number, winner: TvWinnerBeats, sounds: TvSounds): void {
  const playing = view.status === "in_progress";
  const final = playing && view.roundCount > 0 && view.round >= view.roundCount;
  const started = view.phaseStartedAtMs;
  const left =
    moment === "live" && view.timeLimitMs !== null && started !== null ? Math.max(0, view.timeLimitMs - (now() - started)) : null;

  // Beds: the room's screen beds, the intro's, and the round's own music while it runs.
  useEffect(() => {
    if (!on) return;
    const bed = TV_BEDS[moment];
    if (bed === "intro_loop") {
      holdMusicBed("intro_loop");
      startMusic("intro_loop");
      return;
    }
    const track = bed?.startsWith("music_") ? screenMusic(bed as never) : (bed as never);
    if (track) startMusic(track);
    else if (moment !== "live") stopMusic(0);
  }, [on, moment]);
  useEffect(() => () => releaseRoomMusic(), []);
  const type = view.game?.type as PuzzleType | undefined;
  useRoundMusic(
    {
      key: on && playing ? `${view.roomCode}:${view.round}` : "",
      track: type ? roundMusicFor(type, puzzleInfo(type).category) : null,
      on: on && moment === "live" && (left ?? 0) > 0,
      remainingMs: left,
      reason: moment === "live" ? "timer" : "reveal",
    },
    "left-tv",
  );
  useFinalRoundSound(on && final);

  // The moments' voice lines and stings, each once per showing, on the phase's own clock.
  const sawWinner = useRef(false);
  const leader = useRef<number | null>(null);
  useEffect(() => {
    if (!on || started === null) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (event: string, ms: number, fn: () => void, lateMs = LATE_MS) => {
      const due = started + ms - now();
      if (due < -lateMs) return;
      timers.push(setTimeout(() => sounds.once(`${moment}:${event}`, fn), Math.max(0, due)));
    };
    // The phase's own length (momentTimings.ts): a room with the signed moments says it sooner or later than one without.
    const length = view.phaseDueAtMs !== null ? view.phaseDueAtMs - started : 0;
    /** The standings opened on a lead change this long (the pace between rounds has shorter standings). */
    const led = (ms: number) => length === STANDINGS_MS + ms || length === PACE_OVERALL_MS + ms;
    if (moment === "prepare" && length !== PREPARE_AGAIN_MS)
      at("voice", DUEL_START_VOICE_MS, () => now() - started < DUEL_START_MS && playVoice("prepareToDuel"), TV_VOICE_LATE_MS);
    if (moment === "title") {
      const voice: VoiceId | null = final ? "finalRound" : view.round >= 1 && view.round <= 11 ? (`round${view.round}` as VoiceId) : null;
      // The long final title says it with the Captain's fist.
      if (voice && final && (length === FINAL_TITLE_MS || length === PACE_TITLE_MS)) at("voice", FINAL_VOICE_MS, () => playVoice(voice), TV_TITLE_VOICE_LATE_MS);
      else if (voice) at("voice", ROUND_TITLE_VOICE_MS, () => playVoice(voice), Math.max(ROUND_TITLE_VOICE_CUTOFF_MS, TV_TITLE_VOICE_LATE_MS) - ROUND_TITLE_VOICE_MS);
    }
    if (moment === "reveal") at("timesUp", 0, () => playVoice("voice.timesUp"), TV_VOICE_LATE_MS);
    if (moment === "round" && view.roundScores?.length) {
      at("results", 0, () => playCueSlot("shared.roundResults"));
      // The round's top score: its tier sting (shared.tier.*) as the scores finish counting up.
      const tier = topTier(view.roundScores[0]!.score);
      if (tier) at("tier", 1_400, () => playCueSlot(`shared.tier.${tier.word.toLowerCase()}`), 2_000);
    }
    if (moment === "standings") {
      const first = view.standings.find((s) => s.position === 1)?.slot ?? null;
      const before = view.previousStandings.find((s) => s.position === 1)?.slot ?? null;
      if (first !== null && before !== null && first !== before && leader.current !== first)
        at("newLeader", led(LEAD_MS) ? LEAD_VOICE_MS : led(LEAD_SHORT_MS) ? LEAD_SHORT_VOICE_MS : 600, () => queueVoice("voice.newLeader"), 2_000);
      leader.current = first;
    }
    if (moment === "winner") {
      sawWinner.current = true;
      at("voice", WINNER_VOICE_MS, () => playVoice("winnerIs"));
      at("roll", WINNER_ROLL_MS, () => playSound("winner_drumroll"));
      const cut = Math.min(WINNER_ROLL_END_MS, winner.winnerName);
      timers.push(setTimeout(() => stopSound("winner_drumroll"), Math.max(0, started + cut - now())));
      at("crash", winner.winnerName, () => {
        playSound("winner_crash");
        celebrationSound("victory");
      });
    }
    return () => timers.forEach(clearTimeout);
  }, [on, moment, started, view.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // The finish: the fanfare and the room's closing line, only for a TV that watched the winner reveal.
  useEffect(() => {
    if (!on || moment !== "podium" || !sawWinner.current) return;
    sawWinner.current = false;
    sounds.once("podium", () => {
      playSound("podium_fanfare");
      const end = view.ending;
      if (end?.sharedFirst) queueVoice("voice.draw", 400);
      else if (end?.photoFinish) queueVoice("voice.photoFinish", 400);
      else if (end?.cleanSweep) queueVoice("voice.cleanSweep", 400);
      else queueVoice("gg", 400);
    });
  }, [on, moment]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Every cue the TV plays (the sound session is redoing many of them): for the PR's list and tv-check. */
export const TV_SOUND_CUES = [
  "lobby_loop",
  "music_prepare",
  "music_round_title",
  "intro_loop",
  "music_<category or game> (roundMusicFor)",
  "music_final_round",
  "music_reveal",
  "standings_loop",
  "music_winner",
  "podium_loop",
  "room.prepare",
  "room.prepare.flash",
  "room.round.N",
  "room.finalRound",
  "prepareToDuel",
  "round1–round11",
  "finalRound",
  "voice.timesUp",
  "shared.roundResults",
  "shared.tier.charged",
  "shared.tier.supercharged",
  "shared.tier.overload",
  "shared.tier.lightning",
  "voice.newLeader",
  "winnerIs",
  "winner_drumroll",
  "winner_crash",
  "shared.celebrate.victory",
  "podium_fanfare",
  "voice.draw",
  "voice.photoFinish",
  "voice.cleanSweep",
  "gg",
] as const;

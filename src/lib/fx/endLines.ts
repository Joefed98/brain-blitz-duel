/**
 * The room's spoken end lines with a sting before them (Joe's decisions of 6 Dec 2026, N075 on the podium, N080 on the
 * two-player final; presentation only): "draw", "photo finish" and "clean sweep" (roomVoices.ts) keep their voice line, and
 * the screen's sting plays just before it. Once the sting's file has decoded the line waits for the sting to end; until then
 * (a check, a first tap not yet decoded) the line plays exactly as it did, so it is never silent and never doubled.
 */
import { cueDurationMs, cueHasFile, playCueSlot, playVoice, queueVoice, voiceDurationMs, type VoiceId } from "@/lib/sound";
import type { SoundId } from "@/lib/fx/manifest";

export type EndLine = "voice.draw" | "voice.photoFinish" | "voice.cleanSweep";
/** The slot of the podium's sting (N075) and of the two-player final's (N080). */
export const END_LINE_STING = { podium: "moment.podium.endLine", final: "moment.final.endLine" } as const;
/** queueVoice's breath after a line that is still speaking (src/lib/sound.ts VOICE_GAP_MS). */
const VOICE_BREATH_MS = 250;

/**
 * Queues an end line behind the screen's first voice line (`firstLine`, or null when it plays none): the sting at the
 * moment the first line is done, the end line right after the sting.
 */
export function queueEndLine(id: EndLine, sting: string, firstLine: VoiceId | null): void {
  if (typeof window === "undefined" || !cueHasFile(sting)) {
    queueVoice(id);
    return;
  }
  const wait = firstLine ? voiceDurationMs(firstLine) + VOICE_BREATH_MS : 0;
  window.setTimeout(() => playCueSlot(sting), wait);
  queueVoice(id, wait + cueDurationMs(sting as SoundId));
}

/** An end line that is itself the screen's first voice line (a shared first place's "draw" on the podium): the sting now, the line after it. */
export function playEndLine(id: EndLine, sting: string): void {
  if (typeof window === "undefined" || !cueHasFile(sting)) {
    playVoice(id);
    return;
  }
  playCueSlot(sting);
  playVoice(id, cueDurationMs(sting as SoundId));
}

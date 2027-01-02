/**
 * What each moment sounds like: named cue slots (silent until they have a file, lib/fx/manifest.ts) and today's voices,
 * each at its time on the room's clock. A phone that arrives later than a sound never plays it late.
 */
import { useEffect } from "react";

import type { TierId } from "@/lib/data/ratings";
import { ROOM_CUE_LATE_MS } from "@/lib/fx/roomMoments";
import { soundCue } from "@/lib/fx/soundCues";
import { cueHasFile, playVoice, stopMusic, stopSound, voiceBusy, type VoiceId } from "@/lib/sound";

import { stageClock } from "./MomentStage";
import { CRACKS, CRACK_FROM, PROMOTE_SOUNDS, crackStep, promotionTimes } from "./promotion";
import { SEAL_FIRST_MS, sealGap, sealLastMs } from "./scenes/seal";
import { walkOns } from "./scenes/prepare";
import { TITLE_LAND_MS } from "./scenes/title";
import { FINAL_VOICE_MS, LEAD_SHORT_VOICE_MS, LEAD_VOICE_MS } from "./voiceTimes";

export interface StageCue {
  at: number;
  cue?: string;
  rate?: number;
  voice?: VoiceId;
  /** Not while a voice is speaking ("Time's up" has already said it). */
  unlessVoice?: true;
  /** Not if this cue has already been heard in this moment. */
  unlessHeard?: string;
  /** Whatever is under it fades. */
  hush?: true;
  /** How late it may still play. */
  late?: number;
}

export const startCues = (again: boolean): StageCue[] =>
  again
    ? [{ at: 0, cue: "room.start.down" }, { at: 311, cue: "room.start.floor" }]
    : [{ at: 0, cue: "room.start.down" }, { at: 300, cue: "room.start.lift" }, { at: 560, cue: "room.start.floor" }];

export function prepareCues(n: number, again: boolean): StageCue[] {
  if (again)
    return [
      { at: 0, cue: "room.prepare" },
      ...(n === 2 ? [{ at: 67, cue: "room.walkon.lamp" }] : []),
      { at: n === 2 ? 700 : 500, cue: "room.prepare.flash" },
      { at: 1900, cue: "room.walkon.off", hush: true },
    ];
  const say: StageCue = { at: 2000, voice: "prepareToDuel", late: 1000 };
  if (n === 2)
    return [
      { at: 60, cue: "room.prepare" },
      { at: 600, cue: "room.walkon.lamp" },
      { at: 1250, cue: "room.walkon.lamp", rate: 1.26 },
      say,
      { at: 2650, cue: "room.prepare.flash" },
      { at: 3000, cue: "room.prepare.tail" },
      { at: 5200, cue: "room.walkon.off" },
    ];
  const on = walkOns(n);
  return [
    { at: 60, cue: "room.prepare" },
    ...Array.from({ length: Math.ceil(n / on.group) }, (_, i) => ({ at: on.start + i * on.each, cue: "room.walkon.lamp" })),
    say,
    { at: on.all, cue: "room.prepare.flash" },
    { at: on.all + 350, cue: "room.prepare.tail" },
    { at: 5150, cue: "room.walkon.off" },
  ];
}

/** The announcer has a line for rounds 1 to 11. */
export function titleCues(round: number, short: boolean, long = false): StageCue[] {
  // The long title's number lands at TITLE_LAND_MS: its sound and its name land with it.
  if (long)
    return [
      { at: TITLE_LAND_MS, cue: `room.round.${round}` },
      ...(round >= 1 && round <= 11 ? [{ at: TITLE_LAND_MS, voice: `round${round}` as VoiceId, late: 800 }] : []),
      { at: 1_180, cue: "room.round.colour" },
    ];
  return [
    ...(round >= 1 && round <= 11 ? [{ at: short ? 0 : 200, voice: `round${round}` as VoiceId, late: 800 }] : []),
    { at: short ? 36 : 260, cue: `room.round.${round}` },
    { at: short ? 324 : 740, cue: "room.round.colour" },
  ];
}
/** When the final's own music may begin: with the Captain's fist. */
export const FINAL_MUSIC_MS = 1660;
export const finalCues: StageCue[] = [
  { at: 90, cue: "room.final.off" },
  { at: 480, cue: "room.captain.drop" },
  { at: 820, cue: "room.captain.land" },
  { at: 1660, cue: "room.finalRound" },
  { at: FINAL_VOICE_MS, voice: "finalRound", late: 800 },
  { at: 2080, cue: "room.final.face" },
];
export const handCues = (short: boolean): StageCue[] => [
  { at: 0, cue: "room.round.over", unlessVoice: true },
  { at: short ? 36 : 60, cue: "room.over.drain" },
  { at: short ? 371 : 660, cue: "room.over.open" },
];
export const leadCues = (short: boolean, level: boolean): StageCue[] => [
  ...(short ? [] : [{ at: 120, cue: "room.lead.lamp" }]),
  { at: short ? 0 : 520, cue: "room.lead.count" },
  { at: short ? 323 : 960, cue: "room.lead.move" },
  { at: short ? 388 : 1040, cue: "room.lead.take" },
  ...(level ? [] : [{ at: short ? LEAD_SHORT_VOICE_MS : LEAD_VOICE_MS, voice: "voice.newLeader" as const }]),
];
export function sealCues(n: number): StageCue[] {
  const each = n > 8 ? 2 : 1;
  return [
    ...Array.from({ length: Math.ceil(n / each) }, (_, i) => ({ at: SEAL_FIRST_MS + i * each * sealGap(n), cue: "room.seal.plate" })),
    { at: sealLastMs(n) + 60, cue: "moment.room.scoresAreIn" },
    { at: 2300, cue: "room.seal.dim" },
  ];
}
export const foundCues = (rematch: boolean): StageCue[] =>
  rematch ? [{ at: 133, cue: "shared.celebrate.vs" }] : [{ at: 260, cue: "rated.found.echo" }, { at: 600, cue: "shared.celebrate.vs" }];
/**
 * The promotion: the tier's own sound starts early, so its hit is on the burst (promotion.ts). `rated.promote`, on the
 * burst itself, is only heard when the tier's sound wasn't.
 */
export const forgeCues = (again: boolean, tier?: TierId): StageCue[] => {
  const { burst, sound } = promotionTimes(tier, again), own = tier && PROMOTE_SOUNDS[tier]?.cue;
  return [
    ...(again ? [] : Array.from({ length: CRACKS }, (_, i) => ({ at: CRACK_FROM + i * crackStep(burst), cue: "rated.forge.crack" }))),
    ...(own ? [{ at: sound, cue: own }] : []),
    { at: burst, cue: "rated.promote", ...(own ? { unlessHeard: own } : {}) },
    { at: burst + (again ? 95 : 120), cue: "rated.promoteSweep" },
  ];
};

/** Plays them on the moment's clock. `cues` must keep its identity while the moment runs. */
export function useStageCues(cues: readonly StageCue[], startedAt: number): void {
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const heard = new Set<string>();
    for (const c of cues) {
      const late = c.late ?? ROOM_CUE_LATE_MS;
      const left = () => startedAt + c.at - stageClock.now();
      if (-left() > late) continue;
      const fire = () => {
        const wait = left();
        if (wait > 0) return void timers.push(setTimeout(fire, wait));
        if (-wait > late) return;
        if (c.hush) {
          stopMusic(300);
          stopSound("room.prepare");
        }
        if (c.voice) playVoice(c.voice);
        else if (c.cue && !(c.unlessVoice && voiceBusy()) && !(c.unlessHeard && heard.has(c.unlessHeard))) {
          if (cueHasFile(c.cue)) heard.add(c.cue);
          soundCue(c.cue, c.rate);
        }
      };
      timers.push(setTimeout(fire, Math.max(0, left())));
    }
    return () => timers.forEach(clearTimeout);
  }, [cues, startedAt]);
}

/**
 * Lane D's placeholder sounds (stage 11, docs/sound-cues/joe-sound-list.md), for the sounds gallery on /dev-design: each
 * file with its slot, what it is, its length and its size. `scripts/ui-sounds-check.ts` proves the figures against the
 * files and the manifest. Each PR appends its own sounds.
 */
export interface LaneDSound {
  group: string;
  slot: string;
  label: string;
  what: string;
  file: string;
  ms: number;
  bytes: number;
}

export const LANE_D_SOUNDS: readonly LaneDSound[] = [
  { group: "UI sounds", slot: "shared.ui.tap", label: "tap", what: "a tap on any chrome control", file: "shared.ui.tap.mp3", ms: 250, bytes: 3761 },
  { group: "UI sounds", slot: "shared.ui.on", label: "switch on", what: "a switch turns on", file: "shared.ui.on.mp3", ms: 438, bytes: 5955 },
  { group: "UI sounds", slot: "shared.ui.off", label: "switch off", what: "a switch turns off", file: "shared.ui.off.mp3", ms: 480, bytes: 6582 },
  { group: "UI sounds", slot: "shared.ui.confirm", label: "confirm", what: "a gold button", file: "shared.ui.confirm.mp3", ms: 250, bytes: 3761 },
  { group: "UI sounds", slot: "shared.ui.error", label: "error", what: "an error toast", file: "shared.ui.error.mp3", ms: 480, bytes: 6582 },
  { group: "Brand sounds", slot: "brand.logo", label: "logo", what: "the sonic logo: a zap, a rising arpeggio, a ringing chord", file: "brand.logo.mp3", ms: 1480, bytes: 18494 },
  { group: "Brand sounds", slot: "brand.chime", label: "chime", what: "its small version, for small brand moments", file: "brand.chime.mp3", ms: 795, bytes: 10344 },
  { group: "Overcharge (for lane C)", slot: "shared.overchargeStart", label: "start", what: "a short rising charge as the 2× window opens", file: "shared.overchargeStart.mp3", ms: 781, bytes: 10031 },
  { group: "Overcharge (for lane C)", slot: "shared.overchargeEnd", label: "end", what: "a soft power-down as the 2× window closes", file: "shared.overchargeEnd.mp3", ms: 800, bytes: 10344 },
  { group: "Final round", slot: "music_final_round", label: "music", what: "the final round's bed: Joe's pick, a 58 s loop", file: "music_final_round.mp3", ms: 58000, bytes: 1393729 },
];

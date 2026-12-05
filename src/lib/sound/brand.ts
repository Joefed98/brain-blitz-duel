/**
 * The brand sounds (Lane D, stage 11, 29 Nov 2026; docs/sound-cues/brand.md): the Joulz sonic logo (`brand.logo`, about
 * 1.1 s) and its small version (`brand.chime`, about 0.4 s). Placeholders, synthesised (scripts/sound-lane-d/make-brand.ts (deleted 5 Dec 2026, when Joe's picks replaced its files));
 * Joe's real ones go into the same slots (docs/sound-cues/joe-sound-list.md).
 *
 * Where they play:
 *  - the logo: the launch screen, as the bolt finishes charging (`LaunchSplash`, `LOGO_SOUND_AT_MS`), and a new
 *    account's "You’re in" screen (`SignUpFlow`);
 *  - the chime: signing back in ("Signed in", `SignUpFlow`).
 * A cold open is silent: phones block sound before the first tap, so the launch logo is heard when sound is already
 * unlocked (a re-open), as the charge sound is. Mute, the sound-effects volume and the demo hush apply as to any
 * effect; a slot not decoded yet stays silent and is fetched (they sit in the `core` group).
 */
import { playCueSlot } from "../sound";

export type BrandSound = "logo" | "chime";
export const BRAND_SLOTS: Record<BrandSound, string> = { logo: "brand.logo", chime: "brand.chime" };

/** When the logo starts on the launch screen: as the bolt finishes filling (LaunchSplash's fill is 0.6 s). */
export const LOGO_SOUND_AT_MS = 650;

let player: (sound: BrandSound) => void = (sound) => {
  playCueSlot(BRAND_SLOTS[sound]);
};

/** The sonic logo. */
export function playBrandLogo(): void {
  player("logo");
}

/** Its small version, for a small brand moment. */
export function playBrandChime(): void {
  player("chime");
}

/** Checks only: stand in for the player (null puts the real one back). */
export function setBrandPlayer(next: ((sound: BrandSound) => void) | null): void {
  player =
    next ??
    ((sound) => {
      playCueSlot(BRAND_SLOTS[sound]);
    });
}

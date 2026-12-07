/**
 * Which profile a phone shows (stage 10 PR 10.6, Joe 5 Dec 2026): Puzzles (the Brain profile) or Arcade (the Game
 * profile), remembered on the device. Device storage only; a computer shows both side by side and never asks.
 */
import type { ProfileSide } from "./brainProfile";

export const PROFILE_SIDE_KEY = "duelz-you-profile-side:v1";

/** The side remembered on this device, or null before the player has chosen one. */
export function rememberedProfileSide(): ProfileSide | null {
  try {
    const v = typeof window === "undefined" ? null : window.localStorage.getItem(PROFILE_SIDE_KEY);
    return v === "puzzles" || v === "arcade" ? v : null;
  } catch {
    return null;
  }
}

export function rememberProfileSide(side: ProfileSide): void {
  try {
    window.localStorage.setItem(PROFILE_SIDE_KEY, side);
  } catch {
    /* private mode: the choice lasts the page */
  }
}

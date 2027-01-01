/**
 * Which of Meteor's two views this device shows (31 Dec 2026): the flat board, or the drum where it is switched on
 * (src/config/meteorDrumConfig.ts). Display only, and kept on the device. While the switch is off it is always flat.
 */
import { METEOR_DRUM_ENABLED } from "@/config/meteorDrumConfig";

export type MeteorView = "flat" | "drum";
const KEY = "joulz-meteor-view:v1";

export function meteorView(): MeteorView {
  if (!METEOR_DRUM_ENABLED || typeof window === "undefined") return "flat";
  try {
    return window.localStorage.getItem(KEY) === "drum" ? "drum" : "flat";
  } catch {
    return "flat";
  }
}
export function setMeteorView(view: MeteorView): void {
  try {
    window.localStorage.setItem(KEY, view);
  } catch {
    // Storage off: the choice lasts no longer than this screen.
  }
}

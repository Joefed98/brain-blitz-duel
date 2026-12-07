/**
 * The small helper behind Lane D's app-chrome moments (group 3, 5 Dec 2026; docs/sound-cues/moments-group3.md):
 * `useCueWhen(value, slot)` plays a named cue's own file once each time `value` becomes (or changes to) something
 * truthy, i.e. an inline error message appearing or a notice being drawn. A slot not decoded yet stays silent
 * (`playCueSlot`); mute, the sound-effects volume and the demo hush apply as to any effect.
 */
import { useEffect } from "react";

import { playCueSlot } from "../sound";

export function useCueWhen(value: unknown, slot: string): void {
  useEffect(() => {
    if (value) playCueSlot(slot);
  }, [value, slot]);
}

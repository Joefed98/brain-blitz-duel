/**
 * What a finish sounds like (docs/sound-cues/round-end.md): the game's own sound as its finish begins, then its category's
 * sting as that sound dies away. Sound only: the finish, the marquee and the box never wait for it.
 */
import { SOUND_MANIFEST, type SoundEntry } from "@/lib/fx/manifest";
import { soundCue } from "@/lib/fx/soundCues";

let sting: ReturnType<typeof setTimeout> | null = null;

/** Drops a sting that has not begun: the box is here, or the screen has moved on. */
export function cancelSting(): void {
  if (sting) clearTimeout(sting);
  sting = null;
}

/**
 * Announces a finish (`<id>.finish.win` or `.loss`) that has `ms` before the box. Its sting (`<id>.sting.win`) follows
 * only where it can be heard whole; reduced motion's still frame is too short for one.
 */
export function announceFinish(cue: string, ms: number, still: boolean): void {
  cancelSting();
  soundCue(cue, undefined, { onScreen: true });
  const id = cue.replace(".finish.", ".sting.");
  const entry = (SOUND_MANIFEST as Record<string, SoundEntry | undefined>)[id];
  if (still || !entry?.url) return;
  const after = entry.afterMs ?? 0;
  if (after + entry.ms > ms) return;
  sting = setTimeout(() => {
    sting = null;
    soundCue(id, undefined, { onScreen: true });
  }, after);
}

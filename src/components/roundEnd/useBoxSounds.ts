/**
 * The performance box's sounds (docs/sound-cues/round-end.md): it watches what the box draws and announces each moment
 * as it is drawn. Sound only: nothing here is waited for, and nothing it does reaches the box, the count or the round.
 */
import { useEffect, useRef } from "react";

import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { SOUND_MANIFEST, type SoundId } from "@/lib/fx/manifest";
import { soundCue } from "@/lib/fx/soundCues";
import { COUNT_TAKES, countUp, nextTake, scoreLandsAt, tally } from "@/lib/roundEnd/boxSounds";
import { stopBoxSound } from "@/lib/sound";

/** How fast the box's last sound goes when the screen moves on, ms. */
const LEAVE_FADE_MS = 90;

export function useBoxSounds(box: {
  type: string;
  win: boolean;
  /** The object is in place, so a score that is here counts. */
  arrived: boolean;
  /** The stored score, null until it is here, and the figure drawn now. */
  value: number | null;
  shown: number | null;
  /** Reduced motion: the final figure is drawn at once. */
  still: boolean;
  /** Which of the parts shown paid something. */
  paid: readonly boolean[];
  line: string;
}): { pressed: () => void } {
  const said = useRef({ arrived: false, counted: false, landed: false, pressed: false });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { value, still } = box;
  const perfect = value !== null && value >= 200;
  const counting = value !== null && box.arrived;
  const retro = arcadeGroupOf(box.type) === "retro";

  useEffect(() => {
    const now = said.current;
    if (now.pressed) return;
    if (!now.arrived) {
      now.arrived = true;
      // Drawn at once with its score: the arrival is the landing too.
      now.landed = still && value !== null;
      if (now.landed && perfect) soundCue(nextTake("perfect", retro));
      else if (!SOUND_MANIFEST[`${box.type}.box` as SoundId]?.url)
        soundCue(nextTake(box.win ? "win" : "loss"));
      if (now.landed) later(0);
    }
    if (!counting || now.landed) return;
    if (box.shown === value) {
      now.landed = true;
      soundCue(nextTake(perfect ? "perfect" : "land", retro));
      later(still ? 0 : scoreLandsAt(value));
    } else if (!now.counted) {
      now.counted = true;
      const cue = nextTake("count", retro);
      const at = countUp(
        COUNT_TAKES.find((t) => t.cue === cue)!,
        scoreLandsAt(value),
      );
      if (at) soundCue(cue, undefined, at);
    }

    /** The parts and the line, from the landing (`landedAt` ms into the count). */
    function later(landedAt: number) {
      const { parts, line } = tally(landedAt, perfect, box.paid);
      const say = (at: number, cue: () => string) =>
        timers.current.push(setTimeout(() => soundCue(cue()), at - landedAt));
      for (const at of parts) say(at, () => nextTake("part"));
      if (box.line) say(line, () => nextTake("line"));
    }
  });

  const quiet = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(
    () => () => {
      quiet();
      // Continue's own sound is the player's press: it finishes over the reveal.
      if (!said.current.pressed) stopBoxSound(LEAVE_FADE_MS);
    },
    [],
  );
  return {
    pressed: () => {
      if (said.current.pressed) return;
      said.current.pressed = true;
      quiet();
      soundCue("shared.box.continue");
    },
  };
}

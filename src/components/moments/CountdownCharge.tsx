import { useEffect, useState } from "react";

import { Charge } from "@/design/motifs";
import { ChargeRings } from "./ChargeRing";
import "./countdown.css";

/** The 3-2-1's steps: the bolt is a third fuller each second and full on 1. */
export const COUNTDOWN_STEPS = 3;

/** The bolt's fill with `secondsLeft` on the clock: 3 → ⅓, 2 → ⅔, 1 → full. Held, never running, so a late arrival or a reload shows the right frame. */
export function countdownLevel(secondsLeft: number): number {
  return Math.max(0, Math.min(1, (COUNTDOWN_STEPS + 1 - secondsLeft) / COUNTDOWN_STEPS));
}

/**
 * The round intro's 3-2-1 (lane B, 29 Nov 2026; display only). `rich` is the room moments' switch (celebrations on, full
 * effects: `useRichMoments`): without it the digit is drawn exactly as before. With it a bolt charges behind the digit
 * (Charge, held at the second's level, crackling on 1) and three charge rings light in turn round it. The digit, its
 * sound, its haptic and the clock are RoundIntro's and unchanged; nothing here is timed on its own.
 */
export function CountdownCharge({ secondsLeft, rich }: { secondsLeft: number; rich: boolean }) {
  const target = countdownLevel(secondsLeft);
  // The bolt starts empty and takes its level on the next frame, so the first number builds the fill instead of appearing full.
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!rich) return;
    const frame = requestAnimationFrame(() => setLevel(target));
    return () => cancelAnimationFrame(frame);
  }, [rich, target]);

  const digit = (
    <p key={secondsLeft} className="intro-countdown-number animate-countdown-number">
      {secondsLeft}
    </p>
  );
  if (!rich) return digit;
  return (
    <div className="countdown-stage" data-countdown-stage="" data-count={secondsLeft} data-level={target.toFixed(2)}>
      <ChargeRings secondsLeft={secondsLeft} />
      <span className="countdown-bolt" aria-hidden="true">
        <Charge level={level} crackle={secondsLeft <= 1} />
      </span>
      {digit}
    </div>
  );
}

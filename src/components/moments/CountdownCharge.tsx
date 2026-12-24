import { useEffect, useRef, useState } from "react";

import { CHARGE_BOLT } from "@/components/brand/logoGeometry";
import { Charge } from "@/design/motifs";
import { ChargeRings } from "./ChargeRing";
import { noteGoAnchor } from "./goRelease";
import "./countdown.css";

/** The 3-2-1's steps: the bolt is a third fuller each second and full on 1. */
export const COUNTDOWN_STEPS = 3;

/** The bolt's fill with `secondsLeft` on the clock: 3 → ⅓, 2 → ⅔, 1 → full. Held, never running, so a late arrival or a reload shows the right frame. */
export function countdownLevel(secondsLeft: number): number {
  return Math.max(0, Math.min(1, (COUNTDOWN_STEPS + 1 - secondsLeft) / COUNTDOWN_STEPS));
}

/**
 * The round intro's 3-2-1 (lane B, 29 Nov 2026; display only). `rich` is the room moments' switch (celebrations on, full
 * effects: `useRichMoments`): without it the digit is drawn exactly as before. With it one big solid gold bolt is the
 * hero (Charge, held at the second's level, glowing more as it fills, crackling when full), three charge rings light in
 * turn round it, and the number sits small below it, never over it. The number, its sound, its haptic and the clock are
 * RoundIntro's and unchanged; nothing here is timed on its own. Where the bolt and the number are is noted for GO!,
 * which takes the number's place as the bolt bursts (goRelease.ts).
 *
 * The final round (`final`, PR 4) is bigger: the dial grows from 86 % to 90 % of the screen's width, the bolt crackles from the
 * first second, not only on 1, and the rings are heavier. The same markup otherwise; nothing moves, nothing is timed here.
 * Behind it the round's opening board shows at a tenth of its strength (CountdownPreview.tsx).
 */
export function CountdownCharge({ secondsLeft, rich, final = false }: { secondsLeft: number; rich: boolean; final?: boolean }) {
  const target = countdownLevel(secondsLeft);
  // The bolt starts empty and takes its level on the next frame, so the first number builds the fill instead of appearing full.
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!rich) return;
    const frame = requestAnimationFrame(() => setLevel(target));
    return () => cancelAnimationFrame(frame);
  }, [rich, target]);

  const stage = useRef<HTMLDivElement>(null);
  const digit = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!rich) return;
    const note = () => noteGoAnchor(stage.current, digit.current);
    note();
    window.addEventListener("resize", note);
    return () => window.removeEventListener("resize", note);
  }, [rich, secondsLeft]);

  if (!rich)
    return (
      <p key={secondsLeft} className="intro-countdown-number animate-countdown-number">
        {secondsLeft}
      </p>
    );
  return (
    <div className="countdown-block" data-countdown-block="" data-final={final ? "" : undefined}>
      <div
        ref={stage}
        className="countdown-stage"
        data-countdown-stage=""
        data-count={secondsLeft}
        data-level={target.toFixed(2)}
        data-final={final ? "" : undefined}
        style={{ "--countdown-level": level } as React.CSSProperties}
      >
        <span className="countdown-shade" aria-hidden="true" />
        <ChargeRings secondsLeft={secondsLeft} />
        <svg className="countdown-halo" viewBox="0 0 24 34" aria-hidden="true">
          <path d={CHARGE_BOLT} />
        </svg>
        <span className="countdown-bolt" aria-hidden="true">
          {/* The smooth gold (signed Dec 2026): the fill takes this metal, a bright line rides its top. */}
          <svg className="countdown-face" viewBox="0 0 24 34">
            <defs>
              <linearGradient id="countdown-gold" x1="0.2" y1="0" x2="0.8" y2="1">
                <stop offset="0" className="countdown-gold-1" />
                <stop offset="0.3" className="countdown-gold-2" />
                <stop offset="0.52" className="countdown-gold-1" />
                <stop offset="0.76" className="countdown-gold-3" />
                <stop offset="1" className="countdown-gold-2" />
              </linearGradient>
              <clipPath id="countdown-bolt-clip">
                <path d={CHARGE_BOLT} />
              </clipPath>
            </defs>
            <path className="countdown-edge" d={CHARGE_BOLT} />
          </svg>
          <Charge level={level} crackle={final || secondsLeft <= 1} />
          <svg className="countdown-face" viewBox="0 0 24 34">
            <g clipPath="url(#countdown-bolt-clip)">
              <rect className="countdown-line" width="24" height="0.7" />
            </g>
          </svg>
        </span>
      </div>
      <p ref={digit} key={secondsLeft} className="intro-countdown-number animate-countdown-number countdown-digit">
        {secondsLeft}
      </p>
    </div>
  );
}

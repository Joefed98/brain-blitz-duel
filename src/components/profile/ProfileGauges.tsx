/**
 * You's three figures (24 Dec 2026, the platform Final; they were ring gauges from 22 Nov 2026): rated wins, stars and
 * the Daily streak, side by side on one lit panel, each a large figure over its label. Presentation only: every figure
 * is passed in from what Profile already reads (the server's rated win count, the account's star total, the Daily record).
 */
import type { ReactNode } from "react";

import { FitText } from "@/components/app/FitText";

/** One figure over its label; a button when it opens something. */
export function Gauge({
  figure,
  label,
  data,
  onClick,
  ariaLabel,
}: {
  figure: ReactNode;
  label: string;
  data?: Record<string, string | number | undefined>;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const body = (
    <>
      <FitText className="pf-gauge-figure" data-one-line="">
        {figure}
      </FitText>
      <FitText className="pf-gauge-label" data-one-line="">
        {label}
      </FitText>
    </>
  );
  return onClick ? (
    <button type="button" className="pf-gauge press" onClick={onClick} aria-label={ariaLabel} {...data}>
      {body}
    </button>
  ) : (
    <div className="pf-gauge" role="group" aria-label={ariaLabel} {...data}>
      {body}
    </div>
  );
}

/** The longest run of consecutive UK days in a list of day keys ("2026-11-20"), for the streak gauge's "best". */
export function bestStreak(days: readonly string[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let last: number | null = null;
  for (const key of sorted) {
    const at = Date.parse(`${key}T12:00:00Z`);
    if (!Number.isFinite(at)) continue;
    run = last !== null && Math.round((at - last) / 86_400_000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    last = at;
  }
  return best;
}

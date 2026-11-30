import { createContext, type CSSProperties, type ReactNode } from "react";

import { METER_MARKS, meterGeometry, meterPoint, meterShare } from "@/lib/results/meter";

import "./results.css";

/** True for what sits in the meter's centre (StoredScore draws its number large there). */
export const InArcMeter = createContext(false);

/** The ★ (the Joulz icon set's star shape, filled), 12 px, centred on its point. */
const STAR_PATH = "M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.5l1.3-6.6L2.5 9.3l6.6-.8z";

/**
 * The reveal meter (stage 4 PR 4.1; Joe's gallery v7): a fine gold arc charged to the stored score, on a hairline track
 * from 0 to 200, with faint marks at 150 and 190, the ★ at 175 and 200 (practice; plain marks in rooms and the Daily)
 * and your best as a cyan dashed mark. `children` sit in the arc's centre (the reveal's own score element, unchanged).
 * Static in PR 4.1: the charge, the star's spark and the tier words arrive in PR 4.3.
 */
export function ArcMeter({
  score,
  best = null,
  stars = false,
  size = 220,
  line = null,
  compact = false,
  children,
}: {
  score: number | null;
  best?: number | null;
  stars?: boolean;
  size?: number;
  line?: string | null;
  /** A small meter beside the verdict (a short phone's puzzle reveal): its score drawn smaller, no ★. */
  compact?: boolean;
  children?: ReactNode;
}) {
  const g = meterGeometry(size);
  const filled = g.length * meterShare(score);
  const ring = (props: Record<string, unknown>) => (
    <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" transform={`rotate(135 ${g.cx} ${g.cy})`} strokeLinecap="round" {...props} />
  );
  const bestIn = best !== null && Number.isFinite(best) ? meterPoint(size, best, g.r - 9) : null;
  const bestOut = best !== null && Number.isFinite(best) ? meterPoint(size, best, g.r + 9) : null;
  return (
    <div data-arc-meter="" data-arc-score={score ?? "pending"} data-compact={compact ? "" : undefined} className="arc-meter" style={{ width: size, "--arc-size": `${size}px` } as CSSProperties}>
      <div className="arc-meter-dial" style={{ height: g.height }}>
        <svg aria-hidden="true" width={size} height={g.height} viewBox={`0 0 ${size} ${g.height}`} className="arc-meter-svg">
          {ring({ className: "arc-meter-track", strokeDasharray: `${g.length} ${g.circumference}` })}
          {score !== null ? ring({ className: "arc-meter-fill", strokeDasharray: `${filled} ${g.circumference}` })
          : null}
          {METER_MARKS.map((m) => {
            const a = meterPoint(size, m.at, g.r + 5);
            const b = meterPoint(size, m.at, g.r + (m.star ? 12 : 10));
            const passed = score !== null && score >= m.at;
            return (
              <g key={m.at} data-arc-mark={m.at} data-passed={passed ? "" : undefined}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={m.star ? "arc-meter-mark arc-meter-mark-major" : "arc-meter-mark"} />
                {m.star && stars ? (
                  (() => {
                    const p = meterPoint(size, m.at, g.r + 21);
                    return <path data-arc-star={m.at} d={STAR_PATH} transform={`translate(${p.x - 6} ${p.y - 6}) scale(0.5)`} className="arc-meter-star" />;
                  })()
                ) : null}
              </g>
            );
          })}
          {bestIn && bestOut ? <line data-arc-best={best} x1={bestIn.x} y1={bestIn.y} x2={bestOut.x} y2={bestOut.y} className="arc-meter-best" /> : null}
        </svg>
        <div className="arc-meter-centre" style={{ top: g.cy }}>
          <InArcMeter.Provider value={true}>{children}</InArcMeter.Provider>
        </div>
      </div>
      {line ? (
        <p data-arc-line="" className="arc-meter-line">
          {line}
        </p>
      ) : null}
    </div>
  );
}

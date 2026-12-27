import { SHOP_KIT_ART } from "@/components/shop/shopKitArt.data";
import { createContext, useId, type CSSProperties, type ReactNode } from "react";

import { arcStepFor } from "@/lib/results/arcColour";
import { INLINE_METER_MARGIN, INLINE_METER_SIZE, METER_MARKS, bandArcGeometry, bandArcSlim, meterGeometry, meterPoint, meterShare } from "@/lib/results/meter";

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
  inline = false,
  band = false,
  colour = null,
  children,
}: {
  score: number | null;
  best?: number | null;
  stars?: boolean;
  size?: number;
  line?: string | null;
  /** A small meter beside the verdict (a short phone's puzzle reveal): its score drawn smaller, no ★. */
  compact?: boolean;
  /**
   * The answer reveal's dial in the verdict row, where the score line was: drawn in a 100-unit box and scaled by CSS to
   * the verdict mark's height (44 px, 36 on a short phone), its number small in the centre and "points" for screen
   * readers only; no ★, no line. The row is never taller than before, so no answer board lays out smaller.
   */
  inline?: boolean;
  /**
   * The answer reveal's band arc (answer reveal redesign, 4 Dec 2026): a 10 px arc in `colour` (the score's, arcColour.ts)
   * on a dark edge with a glow in its own colour (DESIGN.md rule 5's named exception), its box as tall as the arc's ends.
   */
  band?: boolean;
  /** The filled arc's colour as CSS (band only): `arcColourAt(score)`, or a blend while it charges. */
  colour?: string | null;
  children?: ReactNode;
}) {
  const glowId = `arc-glow-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  if (inline) {
    size = INLINE_METER_SIZE;
    stars = false;
    line = null;
  }
  const margin = inline ? INLINE_METER_MARGIN : 20;
  const g = band ? bandArcGeometry(size) : meterGeometry(size, margin);
  // The band's glow: 7 px at gold (a star), 5 px below it.
  const gold = arcStepFor(score) === 5;
  const filled = g.length * meterShare(score);
  const ring = (props: Record<string, unknown>) => (
    <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" transform={`rotate(135 ${g.cx} ${g.cy})`} strokeLinecap="round" {...props} />
  );
  const reach = inline ? 5 : band ? 10 : 9;
  // The slim band arc draws no marks and no best (too small to read them).
  if (band && bandArcSlim(size)) best = null;
  const bestIn = best !== null && Number.isFinite(best) ? meterPoint(size, best, g.r - reach) : null;
  const bestOut = best !== null && Number.isFinite(best) ? meterPoint(size, best, g.r + reach) : null;
  const filledRing = score !== null && score > 0;
  return (
    <div
      data-arc-meter=""
      data-arc-score={score ?? "pending"}
      data-compact={compact ? "" : undefined}
      data-inline={inline ? "" : undefined}
      data-band={band ? "" : undefined}
      data-slim={band && bandArcSlim(size) ? "" : undefined}
      data-arc-step={band ? arcStepFor(score) : undefined}
      className="arc-meter"
      style={
        inline
          ? ({ "--arc-aspect": `${size} / ${g.height}` } as CSSProperties)
          : ({ width: size, "--arc-size": `${size}px`, ...(band && colour ? { "--arc-colour": colour } : {}) } as CSSProperties)
      }
    >
      <div className="arc-meter-dial" style={inline ? undefined : { height: g.height }}>
        <svg aria-hidden="true" width={inline ? undefined : size} height={inline ? undefined : g.height} viewBox={`0 0 ${size} ${g.height}`} className="arc-meter-svg">
          {band ? (
            <defs>
              <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
                <feDropShadow dx="0" dy="0" stdDeviation={gold ? 3.5 : 2.5} style={{ floodColor: "var(--arc-colour, var(--jz-gold))" }} />
              </filter>
            </defs>
          ) : null}
          {ring({ className: "arc-meter-track", strokeDasharray: `${g.length} ${g.circumference}` })}
          {band && filledRing ? ring({ className: "arc-meter-edge", strokeDasharray: `${filled} ${g.circumference}` }) : null}
          {score !== null && (!band || filledRing)
            ? ring({ className: "arc-meter-fill", strokeDasharray: `${filled} ${g.circumference}`, filter: band ? `url(#${glowId})` : undefined })
            : null}
          {METER_MARKS.map((m) => {
            const passed = score !== null && score >= m.at;
            if (band) {
              // Across the band: 150, 175 and 190 as fine lines (the arc's own end is 200), the ★ at 175 and 200 on the
              // arc in practice.
              if ((m.at === 200 && !stars) || bandArcSlim(size)) return null;
              const a = meterPoint(size, m.at, g.r - 8);
              const b = meterPoint(size, m.at, g.r + 8);
              const p = meterPoint(size, m.at, g.r);
              return (
                <g key={m.at} data-arc-mark={m.at} data-passed={passed ? "" : undefined}>
                  {m.star && stars ? (
                    passed ? (
                      <image data-arc-star={m.at} href={SHOP_KIT_ART.star.urls[1]} x={p.x - 7} y={p.y - 7} width="14" height="14" />
                    ) : (
                      <path data-arc-star={m.at} d={STAR_PATH} transform={`translate(${p.x - 7} ${p.y - 7}) scale(0.5833)`} className="arc-meter-band-star" />
                    )
                  ) : (
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="arc-meter-mark arc-meter-band-mark" />
                  )}
                </g>
              );
            }
            const a = meterPoint(size, m.at, inline ? g.r - 3 : g.r + 5);
            const b = meterPoint(size, m.at, inline ? g.r + (m.star ? 5 : 3) : g.r + (m.star ? 12 : 10));
            return (
              <g key={m.at} data-arc-mark={m.at} data-passed={passed ? "" : undefined}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={m.star ? "arc-meter-mark arc-meter-mark-major" : "arc-meter-mark"} />
                {m.star && stars ? (
                  (() => {
                    const p = meterPoint(size, m.at, g.r + 21);
                    return passed ? (
                      <image data-arc-star={m.at} href={SHOP_KIT_ART.star.urls[1]} x={p.x - 6} y={p.y - 6} width="12" height="12" />
                    ) : (
                      <path data-arc-star={m.at} d={STAR_PATH} transform={`translate(${p.x - 6} ${p.y - 6}) scale(0.5)`} className="arc-meter-star" />
                    );
                  })()
                ) : null}
              </g>
            );
          })}
          {bestIn && bestOut ? <line data-arc-best={best} x1={bestIn.x} y1={bestIn.y} x2={bestOut.x} y2={bestOut.y} className="arc-meter-best" /> : null}
        </svg>
        <div className="arc-meter-centre" style={{ top: inline ? `${(g.cy / g.height) * 100}%` : g.cy }}>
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

import type { CSSProperties } from "react";

import { towerCanMove, type TowerPegs } from "@/lib/duel/tower";

/** One colour a size, smallest first, the same on every level (the signed rings). */
const RINGS = 12;
export const ringColour = (size: number): string => `var(--tw-ring-${Math.max(1, Math.min(RINGS, size))})`;

const SPARK = "M10 0L11.7 8.4L20 10L11.7 11.6L10 20L8.3 11.6L0 10L8.3 8.4Z";

/**
 * Hanoi's board (the December 2026 look): turned posts on one timber beam, the target post gold under a gold star, and
 * glazed rings whose size steps are as large as the deal allows. It fills its box; every length is worked out in
 * src/polish-logic/tower-dec24.css from the box and the number of rings. Used by play, the reveal and the intro.
 */
export function TowerBoard({
  pegs,
  discs,
  targetPeg,
  live,
  lifted,
  aim,
  message,
  onPeg,
  dropped,
  end,
}: {
  pegs: TowerPegs;
  discs: number;
  targetPeg: number;
  /** The play screen's board: phone sizes are kept, never scaled down. */
  live?: boolean;
  lifted?: number | null;
  aim?: number | null;
  message?: string;
  onPeg?: ((peg: number) => void) | undefined;
  /** The post whose top ring just landed; `glint`: on gold, in its final place. */
  dropped?: { peg: number; key: number; glint?: boolean } | null | undefined;
  /** The finish: a sunrise behind the tower on gold, or the sky cooling round the rings still off it. */
  end?: "win" | "loss" | undefined;
}) {
  const posts = Math.max(3, pegs.length);
  const held = lifted === null || lifted === undefined ? null : (pegs[lifted]?.at(-1) ?? null);
  // Seven rings step from 40 px, twelve from 20, so the smallest shrinks (and the posts thin) as rings are added.
  const small = Math.max(20, Math.min(40, 40 - 4 * (discs - 7)));
  const post = Math.max(12, Math.min(18, 18 - 1.2 * (discs - 7)));
  const ring = (size: number, extra?: Record<string, string | number>) =>
    ({ "--t": discs > 1 ? (size - 1) / (discs - 1) : 1, "--c": ringColour(size), ...extra }) as CSSProperties;

  return (
    <div className="tw" data-live={live ? "" : undefined} data-tw-end={end}>
      <div className="tw-board" style={{ "--n": discs, "--cols": posts, "--small": small, "--post": post } as CSSProperties}>
        <span aria-hidden="true" className="tw-beam" />
        {message ? <span role="status" className="tw-message">{message}</span> : null}
        {Array.from({ length: posts }, (_, peg) => {
          const stack = pegs[peg] ?? [];
          const target = peg === targetPeg;
          const slot = held !== null && lifted !== peg && lifted !== null && lifted !== undefined && towerCanMove(pegs, lifted, peg);
          return (
            <button
              key={peg}
              type="button"
              disabled={!onPeg}
              onClick={() => onPeg?.(peg)}
              aria-label={`Post ${peg + 1}`}
              aria-description={live ? [target && "Gold", stack.length ? `Ring ${stack.at(-1)} on top` : "Empty", slot && "Can drop here"].filter(Boolean).join(". ") : undefined}
              aria-pressed={live ? lifted === peg : undefined}
              data-tw-aim={peg === aim && peg !== lifted ? (slot ? "open" : "blocked") : undefined}
              className="tw-peg"
              data-tower-post={peg}
              data-target={target ? "" : undefined}
            >
              <span aria-hidden="true" className="tw-plinth" />
              <span aria-hidden="true" className="tw-post">
                <i />
              </span>
              {target ? (
                <svg aria-hidden="true" className="tw-star" viewBox="0 0 20 20" preserveAspectRatio="none">
                  <path d={SPARK} />
                </svg>
              ) : null}
              {held !== null && lifted === peg ? (
                <span className="hanoi-disc hanoi-lifted tw-ring tw-held" data-ring={held} style={ring(held)} />
              ) : null}
              <span className="tw-stack">
                {stack.map((size, i) => {
                  const top = i === stack.length - 1;
                  const landed = top && dropped?.peg === peg;
                  return (
                    <span
                      key={landed ? `${size}-${dropped?.key}` : size}
                      className={`hanoi-disc tw-ring${landed ? " tw-drop" : ""}${landed && dropped?.glint ? " tw-glint" : ""}`}
                      data-ring={size}
                      data-tower-home={target ? "" : undefined}
                      data-ghost={top && lifted === peg ? "" : undefined}
                      style={ring(size, { "--i": i })}
                    >
                      {end && target ? (
                        <svg aria-hidden="true" className="tw-spark" viewBox="0 0 20 20" preserveAspectRatio="none">
                          <path d={SPARK} />
                        </svg>
                      ) : null}
                    </span>
                  );
                })}
                {slot && held !== null ? <span aria-hidden="true" className="tw-slot" data-tower-slot={peg} style={ring(held)} /> : null}
                {/* Its place is the top of the stack: the light on gold, and the caps on what is still off it. */}
                {end && target ? (
                  <>
                    <span aria-hidden="true" className="tw-sky">
                      <i className="tw-rays" />
                      <i className="tw-disc" />
                    </span>
                    <span aria-hidden="true" className="tw-sky" data-front="">
                      <i className="tw-glow" />
                      <i className="tw-flare" />
                      <svg className="tw-flash" viewBox="0 0 20 20">
                        <path d={SPARK} />
                      </svg>
                    </span>
                  </>
                ) : null}
                {end === "loss" && !target && stack.length ? <span aria-hidden="true" className="tw-cap" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

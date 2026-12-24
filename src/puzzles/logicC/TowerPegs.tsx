import type { CSSProperties } from "react";

import { TOWER_DISCS } from "@/lib/duel/types";
import type { TowerPegs } from "@/lib/duel/tower";

/**
 * Hanoi's board as its tile and the old demos drew it (before the December 2026 look): kept for the tile's own scene
 * (scripts/shots/tile-scenes/logic.tsx) until the tile is drawn again. The game, its reveal and its intro use TowerBoard.
 */
const HANOI_SHADES = 9;

function discShade(size: number, discs = TOWER_DISCS): number {
  const step = discs <= 1 ? 1 : Math.round(((size - 1) * (HANOI_SHADES - 1)) / (discs - 1)) + 1;
  return Math.max(1, Math.min(HANOI_SHADES, step));
}

export function Pegs({
  pegs,
  discs,
  targetPeg,
  compact,
  discHeight,
}: {
  pegs: TowerPegs;
  discs: number;
  targetPeg: number;
  compact?: boolean;
  /** CSS length for one ring's thickness. */
  discHeight?: string;
}) {
  const ringH = discHeight ?? (compact ? "5px" : "10px");
  const ringWidth = (size: number) => `${(compact ? 30 : 51) + (size / discs) * (compact ? 65 : 47)}%`;
  const gap = compact ? "2px" : "4px";
  const lift = compact ? 6 : 12;
  return (
    <div
      className={`logic-hanoi flex h-full w-full items-end justify-center ${compact ? "gap-1.5" : "gap-3 px-2"}`}
      style={{ "--hanoi-ring": ringH, "--hanoi-gap": gap } as CSSProperties}
    >
      {Array.from({ length: Math.max(3, pegs.length) }, (_, peg) => {
        const stack = pegs[peg] ?? [];
        const target = peg === targetPeg;
        return (
          <button
            key={peg}
            type="button"
            disabled
            aria-label={`Post ${peg + 1}`}
            className={`relative flex h-full flex-1 flex-col items-center justify-end ${target ? "logic-hanoi-target" : ""}`}
            data-tower-post={peg}
          >
            <div
              className="relative flex w-full flex-col items-center justify-end"
              style={{ height: `calc(${discs + 1} * (var(--hanoi-ring) + var(--hanoi-gap)) + ${compact ? 8 : 16}px)`, minHeight: 0, maxHeight: "100%" }}
            >
              {/* The post spans this fixed box below the lift row, so an empty post stands as tall as the others. */}
              <div aria-hidden="true" data-hanoi-post="" className="logic-hanoi-post absolute bottom-0 rounded-t-full" style={{ top: `calc(var(--hanoi-ring) + ${lift}px)`, height: "auto" }} />
              <div className="flex w-full shrink-0 items-center justify-center" style={{ height: `calc(var(--hanoi-ring) + ${lift}px)` }} />
              <div className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-end" style={{ gap: "var(--hanoi-gap)" }}>
                {[...stack].reverse().map((size) => (
                  <div
                    key={size}
                    className="hanoi-disc logic-hanoi-ring relative z-10 shrink-0"
                    data-shade={discShade(size, discs)}
                    data-ring={size}
                    style={{ height: "var(--hanoi-ring)", width: ringWidth(size), backgroundColor: `var(--hanoi-${discShade(size, discs)})` }}
                  />
                ))}
              </div>
            </div>
            <div className={`logic-hanoi-base mt-1 w-full shrink-0 ${target ? "logic-hanoi-base-gold" : ""}`} style={{ height: compact ? 7 : 12 }} />
          </button>
        );
      })}
    </div>
  );
}

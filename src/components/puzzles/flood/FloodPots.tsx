/** Colour Flood's glossy paint buttons (signed December 2026): a round steel seat, the paint, and the white ring on the one in use. */
import { memo, useId } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { useMoreContrast } from "@/lib/motion";
import { paintOf } from "./paints";

export interface FloodPotProps {
  colour: number;
  label: string;
  state: "held" | "locked" | "join" | null;
  pressed?: boolean | undefined;
  ownKey?: string | undefined;
  onTap: () => void;
}

export function FloodPot({ colour, label, state, pressed, ownKey, onTap }: FloodPotProps) {
  const rim = `fldr${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={state === "held" || state === "locked" ? true : undefined}
      aria-pressed={pressed}
      data-puzzle-label=""
      data-pot={colour}
      data-own-key={ownKey}
      data-current={state === "held" ? "" : undefined}
      data-locked={state === "locked" ? "" : undefined}
      data-join={state === "join" ? "" : undefined}
      onPointerDown={onTap}
      className="fld-pot fw-pot"
    >
      <PotArt colour={colour} locked={state === "locked"} rim={rim} />
      {state === "join" ? <span className="fld-pot-join">Join</span> : null}
    </button>
  );
}

// The button keeps the current move handler. Its paint stays put between changes to colour, lock or contrast.
const PotArt = memo(function PotArt({ colour, locked, rim }: { colour: number; locked: boolean; rim: string }) {
  const marked = useMoreContrast();
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={rim} x1="0.35" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#3c5061" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="0.2" stopColor="#c4dae3" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="0.36" stopColor="#e6f3f7" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="0.52" stopColor="#8aa2af" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="0.7" stopColor="#4d6777" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="0.88" stopColor="#a5bec8" />{/* design-lint-ignore: game art (the steel rim) */}
          <stop offset="1" stopColor="#c9dae0" />{/* design-lint-ignore: game art (the steel rim) */}
        </linearGradient>
      </defs>
      <circle className="fld-pot-ring" cx="24" cy="24" r="22.6" />
      <circle className="fld-pot-seat" cx="24" cy="24.9" r="20.3" stroke={`url(#${rim})`} />
      <path className="fld-pot-lit" d="M9.6 39.2A20.3 20.3 0 0 0 26 45.1" />
      <path className="fld-pot-lip" d="M4.6 21A19.4 16.7 0 1 0 43.4 21" />
      <ellipse cx="24" cy="23" rx="18.6" ry="15.7" fill={paintOf(colour).mid} />
      <path className="fld-pot-edge" d="M29.5 37.3A17.6 14.7 0 0 0 40.8 26" />
      <ellipse className="fld-pot-shine" cx="18" cy="13" rx="5.6" ry="1.8" />
      <circle className="fld-pot-shine" cx="11" cy="17" r="1.4" />
      {marked ? <ColourMark of={colour} x={24} y={locked ? 16 : 23} size={locked ? 13 : 17} /> : null}
      {locked ? (
        <g className="fld-pot-lock">
          <circle cx="24" cy="34" r="10.8" />
          <path d="M20 32v-3.4a4 4 0 0 1 8 0V32" />
          <rect x="17" y="31.4" width="14" height="10.6" rx="1.8" />
          <circle className="fld-pot-hole" cx="24" cy="36.4" r="1.9" />
        </g>
      ) : null}
    </svg>
  );
});

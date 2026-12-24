/** Colour Flood's glossy paint buttons (signed December 2026): a round steel seat, the paint, and the white ring on the one in use. */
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
  const marked = useMoreContrast();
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
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="fld-pot-ring" cx="24" cy="24" r="22.6" />
        <circle className="fld-pot-under" cx="24" cy="25.2" r="19.4" />
        <path className="fld-pot-rim fld-pot-rim-lit" d="M10.4 39A19.4 19.4 0 0 0 31 43.3" />
        <ellipse className="fld-pot-seat" cx="24" cy="23" rx="20.6" ry="19" />
        <path className="fld-pot-lip" d="M6.2 28A18.6 16 0 0 0 41.8 28" />
        <ellipse cx="24" cy="23" rx="18.6" ry="15.7" fill={paintOf(colour).mid} />
        <path className="fld-pot-edge" d="M29.5 37.3A17.6 14.7 0 0 0 40.8 26" />
        <ellipse className="fld-pot-shine" cx="18" cy="13" rx="5.6" ry="1.8" />
        <circle className="fld-pot-shine" cx="11" cy="17" r="1.4" />
        {marked ? <ColourMark of={colour} x={24} y={state === "locked" ? 16 : 23} size={state === "locked" ? 13 : 17} /> : null}
        {state === "locked" ? (
          <g className="fld-pot-lock">
            <circle cx="24" cy="34" r="10.8" />
            <path d="M20 32v-3.4a4 4 0 0 1 8 0V32" />
            <rect x="17" y="31.4" width="14" height="10.6" rx="1.8" />
            <circle className="fld-pot-hole" cx="24" cy="36.4" r="1.9" />
          </g>
        ) : null}
      </svg>
      {state === "join" ? <span className="fld-pot-join">Join</span> : null}
    </button>
  );
}

import { useState } from "react";
import type { readTakeoffs } from "./sprintTakeoffs";

export function SprintJumps({
  jumps,
  width,
  height,
}: {
  jumps: ReturnType<typeof readTakeoffs>;
  width: number;
  height: number;
}) {
  const [index, choose] = useState(() =>
    Math.max(
      0,
      jumps.findIndex((j) => !j.crossed),
    ),
  );
  const j = jumps[index] ?? jumps[0];
  if (!j) return null;
  const cycle = (step: number) => choose((index + step + jumps.length) % jumps.length);
  const button = (step: number) =>
    jumps.length < 2 ? null : (
      <button
        type="button"
        aria-label={step < 0 ? "Previous hurdle" : "Next hurdle"}
        onClick={() => cycle(step)}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path
            d={step < 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    );
  return (
    <>
      <div className="spl-jumps">
        {button(-1)}
        <span aria-live="polite" aria-atomic="true">
          Hurdle {j.index + 1} · {j.detail}
        </span>
        {button(1)}
      </div>
      <span
        aria-hidden
        className="spl-focus"
        style={{ left: 12 + ((width - 26) * j.at) / 100000, top: height * 0.62 - 24 }}
      />
    </>
  );
}

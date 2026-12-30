import {
  SPRINT_AIR_MS,
  SPRINT_DIP_BEST_MM,
  SPRINT_DIP_ZONE_MM,
  SPRINT_DISTANCE_MM,
  SPRINT_STUMBLE_MS,
  type SprintPuzzleData,
  type SprintReplay,
} from "@/lib/duel/sprint";
import type { SprintView } from "./sprintLook.renderer";

function Sole({ side, lit }: { side: "L" | "R"; lit: boolean }) {
  return (
    <svg viewBox="0 0 25 40" aria-hidden="true" data-foot={side} data-lit={lit ? "" : undefined}>
      <g
        transform={
          side === "L" ? "rotate(-10 12 20)" : "translate(25 0) scale(-1 1) rotate(-10 12 20)"
        }
        fill="currentColor"
      >
        <path d="M6 22Q1 16 4 9C6 2 12 0 17 4C21 7 22 12 20 17L17 24Z" />
        <path d="M7 25L17 27L16 33Q15 39 9 37Q4 36 6 31Z" />
        <path
          d="M4 10L10 14L19 10M5 16L11 20L19 16M7 30L16 32"
          stroke="var(--jz-surface)"
          strokeWidth="1.85"
          fill="none"
        />
      </g>
    </svg>
  );
}

/** Gold soles are legal steps. The flight/recovery arc drains until either
 * foot can land. The arrow below the runner marks the live contact point. */
export function SprintSignals({
  puzzle,
  run,
  elapsed,
  view,
}: {
  puzzle: SprintPuzzleData;
  run: SprintReplay;
  elapsed: number;
  view: SprintView;
}) {
  const now = run.end.t;
  const air = run.end.airUntil - now;
  const fallen = run.end.stumbleAt + SPRINT_STUMBLE_MS - now;
  const rest = Math.max(0, air / SPRINT_AIR_MS, fallen / SPRINT_STUMBLE_MS);
  const foot = run.end.nextFoot;
  const next = run.hurdles.indexOf(null);
  const to = next < 0 ? Infinity : puzzle.hurdles[next]! - run.distanceMm;
  const jump = to >= puzzle.zoneNearMm && to <= puzzle.zoneFarMm;
  const tape = SPRINT_DISTANCE_MM - run.distanceMm;
  const dip = !run.dip && !run.badDips && tape <= SPRINT_DIP_ZONE_MM;
  const marker = jump || (dip && rest === 0);
  const nudge = elapsed > puzzle.goMs + 1200 && run.end.v < 300;
  const y = view.lanes[6]!.y;
  return (
    <>
      <div
        className="spl-feet"
        data-next-foot={rest > 0 ? "wait" : (foot ?? "both")}
        data-nudge={nudge ? "" : undefined}
        aria-hidden
      >
        <Sole side="L" lit={rest === 0 && foot !== "R"} />
        <Sole side="R" lit={rest === 0 && foot !== "L"} />
        {rest > 0 ? (
          <svg className="spl-ready-in" viewBox="0 0 76 8">
            <path
              d="M2 3Q38 8 74 3"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              pathLength="1"
              fill="none"
              strokeDasharray={Math.min(1, rest) + " 1"}
            />
          </svg>
        ) : null}
      </div>
      {elapsed >= puzzle.goMs &&
      air <= 0 &&
      ((to >= puzzle.zoneNearMm && to <= puzzle.zoneFarMm + 2300) ||
        (rest === 0 && !run.dip && !run.badDips && tape < 5100)) ? (
        <svg
          viewBox="0 0 44 44"
          className="spl-timing"
          aria-hidden
          style={{ top: y + 4, left: view.RUNNER_X }}
          data-motion={next < 0 ? "dip" : "jump"}
          data-ready={marker ? "" : undefined}
          data-full={jump || tape <= SPRINT_DIP_BEST_MM ? "" : undefined}
        >
          <g
            transform={next < 0 ? "rotate(180 22 22)" : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path d="M9 22L22 9L35 22M22 10V35" stroke="var(--jz-surface)" strokeWidth="9" />
            <path d="M9 22L22 9L35 22M22 10V35" stroke="currentColor" strokeWidth="5" />
          </g>
        </svg>
      ) : null}
    </>
  );
}

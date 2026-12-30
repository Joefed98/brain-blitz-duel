import { Check, Clock, Snowflake, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { FragilePuzzleData } from "@/lib/duel/fragile";
import { flightResult, flightTip, fragileReview } from "./fragileReview";
import "./fragileReview.css";

export function FragileReviewPanel({
  puzzle,
  answer,
}: {
  puzzle: FragilePuzzleData;
  answer: string;
}) {
  const view = useMemo(() => fragileReview(puzzle, answer), [puzzle, answer]);
  const [picked, setPicked] = useState<number | null>(null);
  const f = (picked === null ? null : view.flights[picked]) ?? view.first;
  if (!f)
    return (
      <p className="text-center text-sm">Flick up from the stand to launch your first globe.</p>
    );
  const tip = flightTip(f);
  return (
    <div
      className="flex min-h-0 w-full flex-col items-center gap-2 overflow-y-auto text-center text-sm"
      data-fragile-reveal=""
    >
      <p>
        <span className="whitespace-nowrap">
          {view.marked} {view.marked === 1 ? "snowflake" : "snowflakes"}
        </span>
        {" · "}
        <span className="whitespace-nowrap">{view.most} up at once</span>
        {" · "}
        <span className="whitespace-nowrap">{view.broken} broken</span>
      </p>
      <div role="group" aria-label="Globes in launch order" className="fragile-flight-grid">
        {view.flights.map((g) => {
          const Icon =
            g.outcome === "marked"
              ? Snowflake
              : g.outcome === "home"
                ? Check
                : g.outcome === "air"
                  ? Clock
                  : X;
          return (
            <button
              type="button"
              key={g.id}
              data-flight={g.outcome}
              aria-label={`Globe ${g.id + 1}. ${flightResult(g)}`}
              aria-pressed={g.id === f.id}
              onClick={() => setPicked(g.id)}
            >
              <Icon size={22} aria-hidden />
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="flex flex-col gap-1">
        <p className="font-bold">
          Globe {f.id + 1} · {flightResult(f)}
        </p>
        <p>
          {f.lifts} {f.lifts === 1 ? "lift" : "lifts"} · {((f.end - f.start) / 60).toFixed(1)} s
          aloft
        </p>
        {tip && <p>{tip}</p>}
      </div>
      {view.left > 0 && <p className="text-xs text-muted-foreground">{view.left} unlaunched</p>}
    </div>
  );
}

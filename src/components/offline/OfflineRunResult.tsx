
import { GameIcon } from "@/components/app/GameIcon";
import { PUZZLE_REGISTRY } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";

import { PendingClock } from "./PendingClock";
import { useQueuedRun } from "./useOfflinePractice";
import { Button, Icon } from "@/design/components";
import { FxCountUp, FxNewBest } from "@/components/fx/GameFx";

/**
 * The end of a practice run played away from the server (offline practice, 31 Oct 2026), in place of the
 * answer reveal (which needs the graded puzzle). An arcade run shows the phone's own score as provisional; a
 * puzzle shows "Score pending". Both carry the clock until the server has graded the run (sent as soon as
 * there is a connection, even while this screen is up); then the server's score shows, or "Couldn't be
 * confirmed" if it rejected the run. Back and Play again as on the practice reveal.
 */
export function OfflineRunResult({
  runId,
  type,
  checking = null,
  onPlayAgain,
  onBack,
}: {
  runId: string | null;
  /** A live run whose score is still on its way (Practice, 24 Dec 2026): the phone is online and nothing is queued. */
  checking?: { provisional: number | null } | null;
  type: PuzzleType;
  onPlayAgain: () => void;
  onBack: () => void;
}) {
  const run = useQueuedRun(runId);
  const status = run?.status ?? "queued";
  const provisional = checking ? checking.provisional : (run?.provisional ?? null);
  return (
    <div data-offline-result={status} className="flex w-full flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
      <GameIcon type={type} size={72} />
      <h1 className="jz-text-heading font-extrabold leading-tight text-foreground">{PUZZLE_REGISTRY[type]?.name ?? type}</h1>
      {status === "confirmed" ? (
        <div className="flex flex-col items-center gap-2">
          <FxCountUp data-offline-score value={run?.score ?? 0} className="of-result-score" />
          <span className="jz-meta-line">
            {["Confirmed", run?.improved ? "new best" : null, run?.starEarned ? "star earned" : null].filter(Boolean).join(", ")}
          </span>
          {run?.improved ? <FxNewBest /> : null}
        </div>
      ) : status === "rejected" ? (
        <div className="flex flex-col items-center gap-2">
          <span data-offline-score data-pending className="of-result-score">
            Couldn’t be confirmed
          </span>
          <span className="jz-meta-line max-w-[300px] whitespace-normal">The server couldn’t check this run, so it doesn’t count.{/* design-lint-ignore: styles unchanged, curly quotes only (F4) */}</span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <span data-offline-score data-pending={provisional === null || undefined} className="of-result-score inline-flex items-center gap-2">
            <PendingClock className="of-clock-lg" px={24} />
            {provisional !== null ? provisional : "Score pending"}
          </span>
          <span data-offline-note className="jz-meta-line flex max-w-[300px] flex-col items-center gap-0.5 whitespace-normal" /* design-lint-ignore: the note's measure */>
            {provisional !== null ? <span>Provisional score</span> : null}
            {checking ? <span data-score-checking="">Still checking your score. It will count even if you leave.</span> : <span>
              <Icon name="offline" size={18} className="mr-1 inline" style={{ width: 14, height: 14, verticalAlign: -2 }} />
              Confirmed when you’re back online
            </span>}
          </span>
        </div>
      )}
      <div data-practice-reveal-actions className="flex w-full max-w-[320px] gap-2.5">
        <Button variant="secondary" size={50} onClick={onBack} className="flex-1">
          Back
        </Button>
        <Button variant="gold" size={50} onClick={onPlayAgain} className="flex-1">
          Play again
        </Button>
      </div>
    </div>
  );
}

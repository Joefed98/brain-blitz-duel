import { RevealBreakdownRows } from "@/components/duel/RevealBreakdown";
import { Button, Icon, Sheet } from "@/design/components";
import type { BreakdownRow } from "@/lib/duel/revealBreakdown";

/**
 * The breakdown sheet (answer reveal PR 4, the canvas's FitSheet board, 5 Dec 2026): "See breakdown" opens the shared
 * Sheet (drag to dismiss, ✕, the scrim) in place of the inline list that squeezed the stage. "How you scored N", a row
 * and a bar per part ("of N" for its maximum), Overcharge in gold, penalties in red, "Capped at 200" written out, the
 * total last (the rows add up to the stored score, stage 4.2's rules), then "Your run": the stored facts, so the stage
 * keeps the board or chart alone. Display only: every row is read from what was stored.
 */
export function BreakdownSheet({
  open,
  onClose,
  score,
  rows,
  run,
}: {
  open: boolean;
  onClose: () => void;
  score: number;
  rows: readonly BreakdownRow[];
  /** "Your run": stored facts as label / value rows. */
  run: readonly { label: string; value: string }[];
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`How you scored ${score}`}
      skin="room"
      data={{ "data-breakdown-sheet": "" }}
      className="breakdown-sheet"
      header={
        <div className="jz-sheet-head breakdown-sheet-head">
          <h2>
            How you scored <span data-breakdown-sheet-score="" className="breakdown-sheet-score">{score}</span>
          </h2>
          <Button variant="icon" onClick={onClose} aria-label="Close breakdown">
            <Icon name="close" size={20} />
          </Button>
        </div>
      }
    >
      <div className="breakdown-sheet-body">
        <RevealBreakdownRows rows={rows} play={open} />
        {run.length > 0 ? (
          <section data-breakdown-run="" className="breakdown-sheet-run">
            <h3 className="breakdown-sheet-section">Your run</h3>
            <ul className="reveal-breakdown">
              {run.map((tile) => (
                <li key={tile.label} data-breakdown-kind="tile" className="reveal-breakdown-row">
                  <span className="reveal-breakdown-name">{tile.label}</span>
                  <span className="reveal-breakdown-points">{tile.value}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </Sheet>
  );
}

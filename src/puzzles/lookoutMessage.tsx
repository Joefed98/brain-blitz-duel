/**
 * Lookout's final challenge (wordSearchRev 8, the Word gameplay build, 22 Dec 2026): the leftover letters in reading order
 * with a gap to tap between each pair, the guide the level shows, and the message as spaced so far. Drawn plainly with
 * the shared pieces; the look comes later.
 */
import { spaced } from "@/lib/duel/wordPlay/lookout";

/** Letters a row, so every gap is wide enough to tap on the narrowest phone. */
const PER_ROW = 13;

export function LookoutMessage({ letters, gaps, onGap, lengths, words, disabled }: { letters: string; gaps: readonly number[]; onGap: (gap: number) => void; lengths?: readonly number[] | undefined; words?: number | undefined; disabled: boolean }) {
  const on = new Set(gaps);
  const rows = Array.from({ length: Math.ceil(letters.length / PER_ROW) }, (_, r) => r * PER_ROW);
  const guide = lengths ? `Word lengths: ${lengths.join(", ")}` : words ? `${words} words` : null;
  return (
    <div data-game-controls="clue" data-ws-message="" className="flex w-full shrink-0 flex-col items-center gap-1">
      <p className="text-center text-xs font-semibold text-muted-foreground">Tap the gaps to space the message</p>
      {guide ? <p data-ws-message-guide="" className="text-center text-xs font-semibold text-foreground">{guide}</p> : null}
      <div className="flex w-full flex-col items-center gap-1">
        {rows.map((from) => (
          <div key={from} className="flex">
            {[...letters.slice(from, from + PER_ROW)].map((ch, k) => {
              const gap = from + k + 1;
              const set = on.has(gap);
              return (
                <span key={gap} className="relative flex h-9 w-6 items-center justify-center text-base font-bold text-foreground">
                  {ch}
                  {gap < letters.length ? (
                    // The button is a letter wide and centred on the gap, so the nearest gap always takes the tap.
                    <button
                      type="button"
                      data-ws-gap={gap}
                      aria-label={`${set ? "Remove" : "Add"} the space after letter ${gap}, ${ch}`}
                      aria-pressed={set}
                      disabled={disabled}
                      onClick={() => onGap(gap)}
                      className="absolute inset-y-0 left-1/2 z-10 flex min-h-0 w-6 items-center justify-center p-0"
                    >
                      <span aria-hidden="true" className={set ? "h-7 w-1 rounded-full bg-primary" : "h-3 w-px bg-muted-foreground"} />
                    </button>
                  ) : null}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p data-ws-message-text="" className="min-h-10 text-balance text-center text-sm font-bold text-primary">{spaced(letters, gaps)}</p>
    </div>
  );
}

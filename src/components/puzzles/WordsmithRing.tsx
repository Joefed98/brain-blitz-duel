import { Button } from "@/components/ui/button";
import { WORDSMITH_CENTRE_INDEX } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import "@/polish-word/word-look.css";

/** Shared circular atom board for play, fixed examples and reveal. */
export function WordsmithRing({ letters, selected = [], disabled = true, onTap, order, charges }: {
  letters: readonly string[];
  selected?: readonly number[];
  disabled?: boolean;
  onTap?: (index: number) => void;
  order?: readonly number[];
  /**
   * The Word redesign's Charge (wordsmithRev 7; wordRedesign.ts): charges left on each tile (the centre's -1, unlimited),
   * drawn as three pips inside each outer disc (towards the centre, as the gallery draws them) and ∞ under the centre; a disc at 0 goes dark. Absent: today's ring.
   */
  charges?: readonly number[];
}) {
  const outer = (order ?? letters.map((_, index) => index)).filter(index => index !== WORDSMITH_CENTRE_INDEX);
  return <div className="wordsmith-ring relative aspect-square w-full select-none" data-ws-charge={charges ? "" : undefined} aria-label={`${gameDisplayName("wordsmith")} atom board`}>
    <svg className="wordsmith-ring-lines" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="wordsmith-orbit" cx="50" cy="50" r="37" />
    </svg>
    {letters.map((letter, index) => {
      const centre = index === WORDSMITH_CENTRE_INDEX;
      const angle = -Math.PI / 2 + outer.indexOf(index) * Math.PI * 2 / outer.length;
      const x = centre ? 50 : 50 + Math.cos(angle) * 37;
      const y = centre ? 50 : 50 + Math.sin(angle) * 37;
      const used = selected.includes(index);
      const left = charges ? (charges[index] ?? 0) : null;
      const dark = left !== null && !centre && left <= 0;
      const pips = left !== null ? <span key={`pips-${index}`} aria-hidden="true" data-ws-pips={centre ? "centre" : left}
        className="wordsmith-ring-pips" style={centre ? { left: "50%", top: "64%" } : { left: `${50 + Math.cos(angle) * 26}%`, top: `${50 + Math.sin(angle) * 26}%` }}>
        {centre ? "∞" : [0, 1, 2].map((p) => <i key={p} data-on={p < (left ?? 0) ? "" : undefined} />)}
      </span> : null;
      return [pips, <Button key={index} type="button" variant="ghost" disabled={disabled}
        data-wordsmith-tile={index} aria-pressed={used}
        data-wa="disc" data-wa-tone={centre ? "sapphire" : used ? "gold" : dark ? "dim" : "black"}
        data-ws-dark={dark && !used ? "" : undefined}
        data-wa-ring={centre && used ? "" : undefined}
        aria-label={centre ? `Centre letter ${letter}` : `Letter ${letter}, tile ${index + 1}${left !== null ? `, ${left} ${left === 1 ? "charge" : "charges"} left` : ""}`}
        onClick={() => onTap?.(index)}
        className={`wordsmith-ring-tile letter-shuffle-tile ${centre ? "wordsmith-ring-centre" : "wordsmith-ring-outer"} ${used ? "wordsmith-ring-used" : ""}`}
        style={{ left: `${x}%`, top: `${y}%` }}>
        <span className="wordsmith-ring-letter">{letter}</span>
      </Button>];
    })}
  </div>;
}

/**
 * Bonk's performance box (signed, December 2026): the fairground mallet turns broadside with the score burnt into its head,
 * and two hard hats pop out of the holes at its foot with the two stored parts. Every figure is usePerformanceBox()'s.
 */
import { useBoxCounting } from "@/components/puzzles/boxCounting";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

/** The stored parts under the signed picture's words. */
const PART_WORDS: Readonly<Record<string, string>> = { Hits: "Matching hats", "Quick hits": "Reaction" };

export function BonkBox() {
  const box = usePerformanceBox();
  const counting = useBoxCounting(box);
  return (
    <div className="bonk-box" data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} data-result={box.outcome.result}>
      <div className="bonk-box-mallet">
        <span className="bonk-box-handle" />
        <span className="bonk-box-head" />
        <span className="bonk-box-band" />
        <span className="bonk-box-band is-right" />
        <strong className="bonk-box-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
        <span className="bonk-box-hole" />
        <span className="bonk-box-hole is-right" />
      </div>
      {box.parts.slice(0, 2).map((part, i) => (
        <div key={part.name} className={i ? "bonk-box-hat is-right" : "bonk-box-hat"}>
          <b data-words={part.value === null ? "" : undefined}>{part.text}</b>
          <span>{PART_WORDS[part.name] ?? part.name}</span>
        </div>
      ))}
      <p className="bonk-box-line" data-long={(box.line?.length ?? 0) > 23 ? "" : undefined}>{box.line}</p>
      <button type="button" className="bonk-box-button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}

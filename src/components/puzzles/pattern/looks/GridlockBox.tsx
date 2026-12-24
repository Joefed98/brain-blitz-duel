/** Gridlock's performance box: the exit barrier swings down under its lit sign, its lane panels carrying the round's parts. */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

export function GridlockBox() {
  const box = usePerformanceBox();
  return (
    <div className="gl-box" data-still={box.still || undefined}>
      <i className="gl-box-leg" data-n="1" aria-hidden="true" />
      <i className="gl-box-leg" data-n="2" aria-hidden="true" />
      <div className="gl-box-sign">
        <strong className="gl-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
      </div>
      <i className="gl-box-post" aria-hidden="true" />
      <div className="gl-box-arm" data-parts={box.parts.length}>
        {box.parts.map((part) => (
          <p key={part.name}>
            <span>{part.name}</span>
            <b data-words={part.value === null || undefined}>{part.text}</b>
          </p>
        ))}
      </div>
      <i className="gl-box-pivot" aria-hidden="true" />
      <div className="gl-box-foot">
        <p>{box.line}</p>
        <button type="button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}

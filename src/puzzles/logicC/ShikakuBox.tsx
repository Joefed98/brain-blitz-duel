import { usePerformanceBox, type BoxPart } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";

/**
 * Shikaku's performance box: a small tray cut like its own board, whose glass panes slide in and lock together, each figure
 * on a pane of its own. The same tray for a win and a loss; a part that is not there leaves two plain panes. Every figure
 * is the server's (usePerformanceBox). Look in src/polish-logic/shikaku-dec24.css.
 */
export function ShikakuBox() {
  const box = usePerformanceBox();
  const [first, ...rest] = box.parts;
  const rows: (BoxPart | null)[] = rest.length >= 2 ? rest.slice(0, 3) : [rest[0] ?? null, null];
  return (
    <div className="shkbox" data-result={box.outcome.result} data-still={box.still ? "" : undefined}>
      <div className="shkbox-pane" data-pane="score" data-tint="teal">
        <strong className="shkbox-score" data-words={box.score.pending ? "" : undefined}>
          {box.score.text}
        </strong>
      </div>
      <i className="shkbox-pane" data-pane="d1" data-tint="pink" />
      <i className="shkbox-pane" data-pane="d2" data-tint="amber" />
      <i className="shkbox-pane" data-pane="d3" data-tint="purple" />
      <div className="shkbox-pane" data-pane="first" data-tint="blue">
        {first ? (
          <>
            <span className="shkbox-name">{first.name}</span>
            <b className="shkbox-big" {...boxFigure(first)} />
          </>
        ) : null}
      </div>
      <div className="shkbox-rows">
        {rows.map((part, i) =>
          part ? (
            <div key={part.name} className="shkbox-pane shkbox-row" data-tint={i === 0 ? "purple" : i === 1 ? "pink" : "teal"} data-i={i}>
              <span className="shkbox-name">{part.name}</span>
              <b className="shkbox-fig" {...boxFigure(part)} />
            </div>
          ) : (
            <span key={`blank${i}`} className="shkbox-pair" data-i={i}>
              <i className="shkbox-pane" data-tint="pink" />
              <i className="shkbox-pane" data-tint="teal" />
            </span>
          ),
        )}
      </div>
      <div className="shkbox-pane" data-pane="line" data-tint="amber">
        {box.line}
      </div>
      <i className="shkbox-pane" data-pane="f1" data-tint="pink" />
      <button type="button" className="shkbox-pane shkbox-go" data-pane="go" data-tint="green" onClick={box.button.onPress}>
        {box.button.label}
      </button>
      <i className="shkbox-pane" data-pane="f2" data-tint="blue" />
    </div>
  );
}

/** Heave's performance box: a crate lid prised up and set straight, its slats screwed into steel corners, the score burnt in. */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;

export function HeaveBox() {
  const box = usePerformanceBox();
  return (
    <div className="hv-box" data-still={box.still || undefined} data-rows={box.parts.length}>
      <i className="hv-box-lid" aria-hidden="true" />
      <div className="hv-box-slat hv-box-top">
        <strong className="hv-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
      </div>
      {box.parts.map((part) => (
        <p key={part.name} className="hv-box-slat hv-box-part">
          <span>{part.name}</span>
          <b data-words={part.value === null || undefined}>{part.text}</b>
        </p>
      ))}
      {/* A round with one part still has its lid's full height: hazard-painted slats stand where rows would. */}
      {Array.from({ length: Math.max(0, 3 - box.parts.length) }, (_, i) => (
        <i key={i} className="hv-box-slat hv-box-bar" aria-hidden="true" />
      ))}
      <div className="hv-box-slat hv-box-foot">
        <p className="hv-box-line">{box.line}</p>
        <button type="button" className="hv-box-button" onClick={box.button.onPress}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          {box.button.label}
        </button>
      </div>
      {CORNERS.map(([x, y]) => (
        <svg key={`${x}${y}`} className="hv-box-corner" data-x={x} data-y={y} viewBox="0 0 48 48" aria-hidden="true">
          <path d="M0 0h48v17H17v31H0z" fill="#5a4a42" />
          <path d="M.8.8h46.4v14.7H15.5v31.7H.8z" fill="#b3aca0" />
          <path d="M1.3 46.5V1.3h45.2" fill="none" stroke="#f6efd6" strokeWidth="1.3" />
          {[[34.5, 8], [9, 34]].map(([cx, cy]) => (
            <g key={`${cx}${cy}`} transform={`translate(${cx} ${cy})`}>
              <circle r="5" fill="#3a2f2b" />
              <circle r="4.1" fill="#e6e1d4" />
              <circle r="3.1" fill="#5d5650" />
              <path d="M-2.2 2.2 2.2-2.2" stroke="#efeadd" strokeWidth="1.5" />
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}

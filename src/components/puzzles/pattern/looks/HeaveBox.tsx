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
          <path d="M2 8q0-6 6-6h34q4 0 4 4v11q0 4-4 4H21v21q0 4-4 4H6q-4 0-4-4z" fill="#3d4650" />
          <path d="M3.5 9q0-5.5 5.5-5.500h32q3.5 0 3.5 3.500v9.500q0 3-3 3H19.500v22q0 3-3 3H7q-3.5 0-3.5-3.500z" fill="#8f9aa5" />
          <path d="M5 40V10q0-5 5-5h31" fill="none" stroke="#dfe6eb" strokeWidth="1.6" />
          {[[12, 12], [36, 12], [12, 36]].map(([cx, cy]) => (
            <g key={`${cx}${cy}`} transform={`translate(${cx} ${cy})`}>
              <circle r="4.4" fill="#3a434c" />
              <circle r="3.5" fill="#c6ced5" />
              <path d="M-2.2 2.2 2.2-2.2" stroke="#3a434c" strokeWidth="1.4" />
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}

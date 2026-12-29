/** Untangle's performance box: threads pull taut between eight beads and weave a net round the score. */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const NODES = [[90, 14], [240, 14], [315, 116], [275, 212], [232, 284], [98, 284], [55, 212], [15, 116]] as const;
const HULL = `M${NODES.map(([x, y]) => `${x} ${y}`).join("L")}z`;
/** The fine weave behind the words: fans from the corners. */
const WEAVE = [
  ...[110, 135, 160, 185, 210].map((x) => `M${x} 14L${x < 150 ? 124 : 128 + (x - 150) * 0.2} 84`),
  ...[30, 45, 60, 75].map((y, i) => `M${78 - i * 14} ${y}L124 84M${252 + i * 14} ${y}L207 84`),
  ...[132, 150, 168, 186].map((y, i) => `M${22 + i * 8} ${y}L68 183M${308 - i * 8} ${y}L262 183`),
  ...[222, 240, 258, 272].map((y, i) => `M${61 + i * 10} ${y}L70 190M${269 - i * 10} ${y}L260 190`),
  ...[120, 145, 170, 195, 215].map((x) => `M${x} 284L${x + 30} 240`),
].join("");

export function UntangleBox() {
  const box = usePerformanceBox();
  const top = 84 + Math.max(0, 3 - box.parts.length) * 18;
  const rows = box.parts.map((part, i) => ({ ...part, y: top + i * 36, x: i % 2 ? 81 : 60 }));
  return (
    <div className="us-box" data-result={box.outcome.result} data-still={box.still || undefined}>
      <svg className="us-box-net" viewBox="0 0 330 300" aria-hidden="true">
        <path d={HULL} className="us-box-bed" />
        <path d={WEAVE} className="us-box-weave" />
        <path d="M90 14L240 84L315 116M240 14L90 84L15 116M98 284L230 244M232 284L100 244" className="us-box-weave" data-strong="" />
        {rows.map((r) => (
          <path key={r.name} d={`M15 116L${r.x - 4} ${r.y + 14}h6M${r.x + 158} ${r.y + 14}h6M${r.x + 198} ${r.y + 14}L315 116`} className="us-box-tie" />
        ))}
        <path d={HULL} className="us-box-hull" pathLength={1} />
        {NODES.map(([x, y]) => (
          <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
            <circle r="10" className="us-box-ring" />
            <circle r="7" className="us-box-bead" />
            <circle cx="-2" cy="-2.5" r="2.2" fill="#fff" fillOpacity=".75" />
          </g>
        ))}
      </svg>
      <strong className="us-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
      {rows.map((r) => (
        <p key={r.name} className="us-box-part" style={{ left: r.x, top: r.y }}>
          <span>{r.name}</span>
          <b data-words={r.value === null || undefined}>{r.text}</b>
        </p>
      ))}
      <p className="us-box-line">{box.line}</p>
      <button type="button" className="us-box-button" onClick={box.button.onPress}>
        {box.button.label}
      </button>
    </div>
  );
}

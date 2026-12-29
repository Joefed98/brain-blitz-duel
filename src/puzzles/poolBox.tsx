/**
 * Cue Ball's performance box (signed December 2026): the hall's wooden scoreboard. It arrives as the shut bead rack and
 * opens out: the score on the black in its baize square, a brass rail with a gold bead for each stored part, the result
 * line and the button on the bottom edge. A part that came to nothing is a bare rail with its red beads pushed back.
 * Every figure is the server's (usePerformanceBox).
 */
import "@/polish-layout/pool-box.css";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const SCREWS = [
  [16, 46],
  [308, 46],
  [16, 195],
  [308, 195],
] as const;
const TEN = Array.from({ length: 10 }, (_, i) => i);

/** The signed names of the stored parts. */
const SIGNED: Readonly<Record<string, string>> = { "Your balls": "Colours", Position: "Clear shots" };

export function PoolBox() {
  const box = usePerformanceBox();
  return (
    <section className="pool-board" data-still={box.still || undefined} aria-label="Scoreboard">
      <div className="pool-board-open">
        <div className="pool-board-wood" aria-hidden="true" />
        <svg className="pool-board-edge" viewBox="0 0 324 217" aria-hidden="true">
          <path d="M39 29V1H122V29H308.5L323 46V199L298 216H17L1 200V46L15 29Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {TEN.slice(0, 7).map((i) => (
            <ellipse key={i} cx={50.5 + i * 10} cy={18} rx={4.6} ry={3.9} fill="url(#pool-board-brass)" />
          ))}
          {SCREWS.map(([x, y]) => (
            <g key={`${x}:${y}`}>
              <circle cx={x} cy={y} r={4.4} fill="#3a1a0c" />
              <circle cx={x} cy={y} r={3.7} fill="url(#pool-board-brass)" />
              <path d={`M${x - 2.4} ${y + 1.6}L${x + 2.4} ${y - 1.6}`} stroke="#4a2410" strokeWidth="1.3" />
            </g>
          ))}
          <defs>
            <linearGradient id="pool-board-brass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbdc84" />
              <stop offset="0.45" stopColor="#d9902f" />
              <stop offset="0.6" stopColor="#ffe59a" />
              <stop offset="1" stopColor="#a4591a" />
            </linearGradient>
          </defs>
        </svg>
        <div className="pool-board-baize">
          <strong className="pool-board-score" data-words={box.score.shown === null || undefined}>
            {box.score.text}
          </strong>
        </div>
        <ul className="pool-board-parts">
          {box.parts.map((part, i) => {
            const none = part.value === 0;
            return (
              <li key={part.name} data-side={i === 0 ? "right" : "left"} data-none={none || undefined} aria-label={`${SIGNED[part.name] ?? part.name}: ${part.text}`}>
                {none ? (
                  <i className="pool-board-missed" />
                ) : (
                  <>
                    <i className="pool-board-rings" />
                    <span>{SIGNED[part.name] ?? part.name}</span>
                    <b>{part.text}</b>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p className="pool-board-line">{box.line}</p>
        <button type="button" className="pool-board-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
      <div className="pool-board-rack" aria-hidden="true">
        <i />
        <i />
      </div>
    </section>
  );
}

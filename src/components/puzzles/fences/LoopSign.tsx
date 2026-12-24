/**
 * Loopline's performance box: the enamel sign (signed December 2026). Two steel posts rise, the wire is threaded through
 * their pins, and it pulls the sign taut between them: the round score inside the wire's own tab, a tag a part joined to
 * the wire, the result and Continue where the wire closes. Gold on a win, mint on a loss; the same sign for both. Every
 * figure is the stored one from usePerformanceBox(). Look: src/polish-logic/fences.css.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factLines, factOf } from "@/components/puzzles/looksA/box";

const W = 300;
const H = 303;
/** The parts' rows: three as signed, two spread as the loss's picture has them. */
const ROWS: Record<number, readonly number[]> = { 1: [135], 2: [121.5, 161.5], 3: [121.5, 149.5, 179.5], 4: [117, 142, 167, 192] };
const LEFT = 71;
const RIGHT = 229;

export function LoopSign() {
  const box = usePerformanceBox();
  const parts = box.parts.slice(0, 4);
  const rows = ROWS[parts.length] ?? [];
  const tail = rows.length ? Math.min(209.5, rows[rows.length - 1]! + (rows.length === 2 ? 39 : 30)) : 0;
  const win = box.outcome.result === "win";
  // The wire's way between the tags: from the left rail to the first, on to each name's plate, and back to a rail.
  const links = rows.map((y, i) => {
    const left = i % 2 === 0;
    const x = left ? LEFT : RIGHT;
    const next = rows[i + 1];
    const out = next !== undefined ? `M${x} ${y + 11}V${next}H${left ? 87 : 213}` : `M${x} ${y + 11}V${tail}H${left ? 32 : 268}`;
    return `${i === 0 ? `M32 ${y}H49` : ""}${out}`;
  });
  return (
    <section className="la-box ll-sign" data-tone={win ? "win" : "loss"} data-still={box.still || undefined} style={{ width: W, height: H }} aria-label="Round score">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="ll-post" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5d7f9e" />{/* design-lint-ignore: game art (a steel post) */}
            <stop offset="0.35" stopColor="#a9c4da" />{/* design-lint-ignore: game art (a steel post) */}
            <stop offset="1" stopColor="#48637e" />{/* design-lint-ignore: game art (a steel post) */}
          </linearGradient>
          <radialGradient id="ll-knob" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#f7fbff" />{/* design-lint-ignore: game art (a post's knob) */}
            <stop offset="0.5" stopColor="#c5d6e4" />{/* design-lint-ignore: game art (a post's knob) */}
            <stop offset="1" stopColor="#8fa6ba" />{/* design-lint-ignore: game art (a post's knob) */}
          </radialGradient>
          <linearGradient id="ll-pin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe9a6" />{/* design-lint-ignore: game art (a brass pin) */}
            <stop offset="0.45" stopColor="#f0a92e" />{/* design-lint-ignore: game art (a brass pin) */}
            <stop offset="1" stopColor="#ffdf80" />{/* design-lint-ignore: game art (a brass pin) */}
          </linearGradient>
          <linearGradient id="ll-enamel" x1="0.2" y1="0" x2="0.5" y2="1">
            <stop offset="0" stopColor="#1f4763" />{/* design-lint-ignore: game art (the enamel) */}
            <stop offset="0.45" stopColor="#13284a" />{/* design-lint-ignore: game art (the enamel) */}
            <stop offset="1" stopColor="#132a4c" />{/* design-lint-ignore: game art (the enamel) */}
          </linearGradient>
        </defs>
        <g className="ll-sign-posts">
          {[10, 290].map((x) => (
            <g key={x}>
              <rect x={x - 6} y="16" width="17" height="288" rx="4" className="ll-sign-shade" />
              <rect x={x - 7.8} y="14" width="15.6" height="287.5" rx="3" fill="url(#ll-post)" />
              <rect x={x - 7.8} y="17" width="15.6" height="4" className="ll-sign-collar" />
              <circle cx={x} cy="9.6" r="9.8" fill="url(#ll-knob)" />
            </g>
          ))}
        </g>
        <g className="ll-sign-posts ll-sign-threads">
          <path d="M10 50.7Q150 230 290 50.7M10 243.4Q150 343 290 243.4" />
          {[66, 122, 178, 234].map((x) => (
            <circle key={x} cx={x} cy={50.7 + 358.6 * (((x - 10) / 280) * (1 - (x - 10) / 280))} r="5.4" fill="url(#ll-knob)" />
          ))}
        </g>
        <g className="ll-sign-face">
          <path d="M20 34H77L98 12.7H202.5L223.5 34H280.5V280H20Z" fill="url(#ll-enamel)" className="ll-sign-plate" />
          {rows.map((y, i) => (
            <rect key={i} x="86" y={y - 12} width="128" height="24" rx="4" className="ll-sign-row" />
          ))}
          <g className="ll-sign-wire">
            <path d="M68 48.7H95.7V27.7H204.3V48.7H232M68 48.7V82H32V265H80M232 48.7V82H268V265H220" />
            {links.map((d, i) => (
              <path key={i} d={d} className="ll-sign-link" />
            ))}
          </g>
          {[32, 268].flatMap((x) => [82, 121.5, 165.5, 209.5, 265].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.9" fill="url(#ll-knob)" />))}
          {[68, 232].map((x) => (
            <g key={x} transform={`translate(${x} 48.7)`}>
              <circle r="10" className="ll-sign-tag" />
              <path d="M-3.8 -1.9H3.8M-3.8 2.1H3.8" className="ll-sign-equal" />
            </g>
          ))}
        </g>
        <g className="ll-sign-posts">
          {[10, 290].flatMap((x) =>
            [50.7, 243.4].map((y) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
                <rect x="-10.6" y="-7.8" width="21.2" height="15.6" rx="2.4" fill="url(#ll-pin)" />
                <circle r="5" className="ll-sign-screw" />
                <path d="M-2.4 2.4L2.4 -2.4" className="ll-sign-slot" />
              </g>
            )),
          )}
        </g>
      </svg>
      <div className="ll-sign-words">
        <BoxAt x={150} y={47.7} className="ll-sign-label">
          Round score
        </BoxAt>
        <BoxAt x={150} y={83} className={`ll-sign-score${box.score.pending ? " ll-sign-wait" : ""}`}>
          {box.score.text}
        </BoxAt>
        {parts.map((part, i) => (
          <div key={part.name}>
            <BoxAt x={150} y={rows[i]!} w={118} className="ll-sign-part">
              {part.name}
            </BoxAt>
            <BoxAt x={i % 2 ? RIGHT : LEFT} y={rows[i]!} w={46} className={`ll-sign-figure${factOf(part) === undefined ? "" : " ll-sign-fact"}`}>
              {factOf(part) === undefined ? part.text : factLines(part.text)}
            </BoxAt>
          </div>
        ))}
        <BoxAt x={150} y={224.5} w={226} className="ll-sign-line">
          {box.line}
        </BoxAt>
        <BoxButton box={box} x={150} y={265} w={156} h={43} className="ll-sign-button" />
      </div>
    </section>
  );
}

/** Trio's performance box: a red crest, a green wedge and a violet bolt of enamel snap onto gold rails under the score. */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const CREST = "M3 3h100v70l-8 17-21 20-21 13-21-13-21-20-8-17z";
const WEDGE = "M56 4 110 126H2z";
const BOLT = "M25 4h86L82 42h31L20 126l21-36H4l25-36H4z";

export function TrioBox() {
  const box = usePerformanceBox();
  const pieces = [
    { d: CREST, w: 106, h: 126, name: "crest" },
    { d: WEDGE, w: 112, h: 130, name: "wedge" },
    { d: BOLT, w: 116, h: 132, name: "bolt" },
  ] as const;
  // Three pieces, three parts; a fourth would share the bolt's rail as a small plate under the line.
  const more = box.parts.slice(3);
  return (
    <div className="tr-box" data-still={box.still || undefined}>
      <i className="tr-box-bar" data-n="1" aria-hidden="true" />
      <i className="tr-box-bar" data-n="2" aria-hidden="true" />
      <i className="tr-box-bar" data-n="3" aria-hidden="true" />
      <strong className="tr-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
      {pieces.map(({ d, w, h, name }, i) => {
        const part = box.parts[i];
        return (
          <div key={name} className="tr-box-piece" data-piece={name}>
            <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
              <defs>
                <linearGradient id={`tr-${name}`} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={["#ee3c5b", "#04b3a2", "#a35cff"][i]} />
                  <stop offset="1" stopColor={["#93102d", "#035c52", "#51249f"][i]} />
                </linearGradient>
              </defs>
              <path d={d} fill={`url(#tr-${name})`} stroke="#6d4312" strokeWidth="5.6" strokeLinejoin="round" />
              <path d={d} fill="none" stroke="#f0b94c" strokeWidth="4" strokeLinejoin="round" />
              <path d={d} fill="none" stroke="#ffe79b" strokeWidth="2.4" strokeLinejoin="round" />
              {!part ? <path d={name === "wedge" ? "M40 84h32M38 92h36M36 100h40" : "M48 38h34M45 46h34M42 54h34"} stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" /> : null}
            </svg>
            {part ? (
              <p>
                <b data-words={part.value === null || undefined}>{part.value === null ? part.text.replace(" of ", "\nof ") : part.text}</b>
                <span>{part.name}</span>
              </p>
            ) : null}
          </div>
        );
      })}
      <div className="tr-box-foot">
        <p className="tr-box-line">
          {more.map((part) => `${part.name} ${part.text} · `)}
          {box.line}
        </p>
        <button type="button" className="tr-box-button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}

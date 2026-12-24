/**
 * Home Run's performance box (signed December 2026): the ballpark's own out-of-town board, a green diamond that swings
 * round from square to stand on its corner. The score is in its lamps, each stored part has a base, the result is on the
 * strip and home plate is the button. Every figure is the server's (usePerformanceBox).
 */
import "@/polish-layout/homerun-box.css";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { storedWords } from "@/lib/roundEnd/storedWords";

/** Five lamps by seven, a digit a row of bits. */
const DIGITS = ["0e11131519110e", "040c040404040e", "0e11010204081f", "1f02040201110e", "02060a121f0202", "1f101e0101110e", "0608101e11110e", "1f010204080808", "0e11110e11110e", "0e11110f01020c"];

function Lamps({ value }: { value: string }) {
  const digits = value.padStart(3, "0").slice(-3);
  let on = "";
  let off = "";
  [...digits].forEach((d, n) => {
    const rows = DIGITS[Number(d)]!;
    for (let r = 0; r < 7; r++) {
      const bits = Number.parseInt(rows.slice(r * 2, r * 2 + 2), 16);
      for (let c = 0; c < 5; c++) {
        const dot = `M${120 + n * 34 + c * 6} ${74.8 + r * 7.1}h.01`;
        if (bits & (16 >> c)) on += dot;
        else off += dot;
      }
    }
  });
  return (
    <g strokeLinecap="round" fill="none">
      <path d={off} stroke="#4b3f1c" strokeWidth="4.2" />
      <path d={on} stroke="#f5a83a" strokeOpacity="0.3" strokeWidth="8.5" />
      <path d={on} stroke="#ffd97c" strokeWidth="4.8" />
      <path d={on} stroke="#fff4c9" strokeWidth="2.6" />
    </g>
  );
}

/** Under each base, the stored count in the signed words: "10 runs", "10 hits or walks" (the last word on its own row). */
const countOf = (words: string | null) => words?.split(", ")[0]?.replace(/ hits and /, "\u00a0hits\u00a0or ").replace(/ hit or /, "\u00a0hit\u00a0or ");

export function HomerunBox() {
  const box = usePerformanceBox();
  const known = box.score.shown !== null;
  return (
    <section className="hr-board" data-still={box.still || undefined} aria-label="Scoreboard">
      <div className="hr-board-face" aria-hidden="true">
        <svg viewBox="0 0 332 337">
          <defs>
            <pattern id="hr-board-slats" width="8" height="7" patternUnits="userSpaceOnUse">
              <path d="M0 0h8v7H0z" fill="#17392f" />
              <path d="M0 6h8v1H0z" fill="#0e2a23" />
            </pattern>
            <pattern id="hr-board-rope" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M0 0h10v10H0z" fill="#f0a63c" />
              <path d="M0 3h7" stroke="#7d4a12" strokeWidth="1.6" />
            </pattern>
          </defs>
          <path d="M166 0 332 165 166 330 0 165Z" fill="url(#hr-board-rope)" />
          <path d="M166 8 324 165 166 322 8 165Z" fill="url(#hr-board-slats)" />
          <path d="M166 17.5 314 165 166 312.5 18 165Z" fill="none" stroke="#fbf1c8" strokeWidth="1.2" />
          <path d="m166 20 11 11-11 11-11-11Z" fill="#fff4c9" />
          {known ? (
            <>
              <path d="M115 67h102v58H115z" fill="#0a1e19" />
              <Lamps value={String(box.score.shown)} />
            </>
          ) : null}
          <path d="m90 107 57 56-57 56-57-56Zm152 0 57 56-57 56-57-56Z" fill="#0d2823" stroke="#fff4c9" strokeWidth="3.4" />
        </svg>
      </div>
      <strong className="hr-board-score" data-words={!known || undefined}>
        {box.score.text}
      </strong>
      <ul className="hr-board-parts">
        {box.parts.map((part) => (
          <li key={part.name}>
            <b>{part.text}</b>
            <span>{countOf(storedWords(box.stored, part.name)) ?? part.name}</span>
          </li>
        ))}
      </ul>
      <p className="hr-board-line">{box.line}</p>
      <button type="button" className="hr-board-go" onClick={box.button.onPress}>
        <svg viewBox="0 0 140 74" aria-hidden="true">
          <path d="M1.5 1.5h137v34L70 71.5 1.5 35.5Z" fill="#fff4c4" stroke="#8a4d12" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <span>{box.button.label}</span>
      </button>
    </section>
  );
}

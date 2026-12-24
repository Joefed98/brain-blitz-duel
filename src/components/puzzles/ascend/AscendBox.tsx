/**
 * Ascend's performance box (signed, December 2026): four gold stones climb into a summit cairn, and a flag goes up over the
 * score. Every figure is usePerformanceBox()'s.
 */
import { useBoxCounting } from "@/components/puzzles/boxCounting";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

/** The stored parts in the signed picture's words, and its order. */
const PARTS: readonly (readonly [stored: string, shown: string])[] = [["Finish", "Completion"], ["Progress", "Numbers found"], ["Speed", "Speed"], ["Clean", "Accuracy"]];
const placeOf = (name: string) => { const at = PARTS.findIndex(([stored]) => stored === name); return at < 0 ? PARTS.length : at; };

/** Three chevrons, on each stone while it climbs. */
const Climb = () => (
  <i aria-hidden="true">
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#a45a0c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 10 13 2l11 8M2 17 13 9l11 8M2 24l11-8 11 8" />
    </svg>
  </i>
);

export function AscendBox() {
  const box = usePerformanceBox();
  const counting = useBoxCounting(box);
  const parts = [...box.parts].sort((a, b) => placeOf(a.name) - placeOf(b.name)).slice(0, 3);
  return (
    <div className="ascend-box" data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} data-result={box.outcome.result}>
      <svg className="ascend-box-flag" viewBox="0 0 48 50" aria-hidden="true">
        <radialGradient id="ascend-flag-glint"><stop offset="0" stopColor="#f2ffff" stopOpacity="0.95" /><stop offset="0.35" stopColor="#8ff4ff" stopOpacity="0.5" /><stop offset="1" stopColor="#6ff2ff" stopOpacity="0" /></radialGradient>
        <path d="M5 3v47" stroke="#ffd75c" strokeWidth="4" />
        <path d="M7 4.5 48 14 7 25z" fill="#6ff2ff" />
        <circle cx="5" cy="3" r="17" fill="url(#ascend-flag-glint)" />
        <ellipse cx="5" cy="3" rx="24" ry="1.1" fill="#e9ffff" opacity="0.75" />
      </svg>
      <div className="ascend-stone s1"><Climb /><strong className="ascend-box-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong></div>
      <div className="ascend-stone s2">
        <Climb />
        {parts.map((part) => <span key={part.name} className="ascend-box-row">{PARTS[placeOf(part.name)]?.[1] ?? part.name}<b data-words={part.value === null ? "" : undefined}>{part.text}</b></span>)}
      </div>
      <div className="ascend-stone s3"><Climb /><p className="ascend-box-line">{box.line}</p></div>
      <div className="ascend-stone s4"><Climb /><button type="button" className="ascend-box-button" onClick={box.button.onPress}>{box.button.label}</button></div>
    </div>
  );
}

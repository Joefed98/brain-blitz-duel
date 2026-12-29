/**
 * Curl Champ's performance box (signed December 2026): a curling stone seen from above, slid in and come to rest. The
 * score is cut into the granite's running band, each stored part is a small house beside it, and the gold handle is the
 * button. Every figure is the server's (usePerformanceBox).
 */
import "@/polish-layout/curling-box.css";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

/** The granite's flecks: one tile, worked out once. */
const FLECKS = (() => {
  let h = 20261224;
  const next = () => ((h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x9e3779b9) >>> 0) / 4294967296;
  let light = "";
  let grey = "";
  let dark = "";
  for (let i = 0; i < 900; i++) {
    const x = (next() * 72).toFixed(1);
    const y = (next() * 72).toFixed(1);
    const w = (0.6 + next() * 1.2).toFixed(1);
    const d = `M${x} ${y}h${w}v${(0.5 + next() * 0.9).toFixed(1)}h-${w}z`;
    if (i % 3 === 0) dark += d;
    else if (i % 3 === 1) grey += d;
    else if (i % 2 === 0) light += d;
  }
  return { light, grey, dark };
})();

/** The signed names of the stored parts: the stones' part is all four (the best six before curlRev 8), the final house what is left in it. */
const signedName = (name: string, rev: number | null): string =>
  name === "Final house" ? "In the house" : name !== "Stones" ? name : rev !== null && rev < 8 ? "Best six" : "All four";

export function CurlingBox() {
  const box = usePerformanceBox();
  const rev = typeof box.stored["curlRev"] === "number" ? box.stored["curlRev"] : null;
  return (
    <section className="curl-stone" data-still={box.still || undefined} aria-label="Curling stone">
      <div className="curl-stone-body" aria-hidden="true">
        <svg viewBox="0 0 317 317">
          <defs>
            <pattern id="curl-stone-flecks" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d={FLECKS.dark} fill="#0c0f14" />
              <path d={FLECKS.grey} fill="#59626c" />
              <path d={FLECKS.light} fill="#b4bbc0" />
            </pattern>
            <radialGradient id="curl-stone-lit" cx="0.3" cy="0.22" r="0.95">
              <stop offset="0" stopColor="#56616c" />
              <stop offset="0.42" stopColor="#363d47" />
              <stop offset="1" stopColor="#1d2127" />
            </radialGradient>
          </defs>
          <circle cx="158.5" cy="158.5" r="147" fill="url(#curl-stone-lit)" />
          <circle cx="158.5" cy="158.5" r="147" fill="url(#curl-stone-flecks)" />
          <circle cx="158.5" cy="158.5" r="143.5" fill="none" stroke="#0a0d12" strokeWidth="1.6" />
          <circle cx="158.5" cy="158.5" r="142" fill="none" stroke="#8b949e" strokeOpacity="0.6" strokeWidth="0.8" />
          <circle cx="159" cy="96" r="63" fill="#1c2026" fillOpacity="0.72" stroke="#0a0c10" strokeWidth="2" />
          <circle cx="159" cy="96" r="64" fill="none" stroke="#a3a9ae" strokeWidth="1.2" />
        </svg>
      </div>
      <strong className="curl-stone-score" data-words={box.score.shown === null || undefined}>
        {box.score.text}
      </strong>
      <ul className="curl-stone-parts">
        {box.parts.map((part) => (
          <li key={part.name}>
            <b>{part.text}</b>
            <span>{signedName(part.name, rev)}</span>
          </li>
        ))}
      </ul>
      <p className="curl-stone-line">{box.line}</p>
      <button type="button" className="curl-stone-go" onClick={box.button.onPress}>
        <span>{box.button.label}</span>
      </button>
    </section>
  );
}

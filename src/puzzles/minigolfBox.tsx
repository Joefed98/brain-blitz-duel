/**
 * Crazy Golf's performance box (signed December 2026): the round's scorecard. It arrives shut, its red flag on the front,
 * and opens on two pages: the score, the card of five holes and the result on the left, the score's stored parts and the
 * button on the right. Every figure of the score is the server's (usePerformanceBox); the holes, pars and strokes are the
 * run that was just played.
 */
import { useMemo } from "react";

import "@/polish-layout/minigolf-box.css";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { storedWords } from "@/lib/roundEnd/storedWords";
import { MG_PRESENT } from "@/lib/arcade/minigolfV5.renderer";
import { MINIGOLF_HOLES, MINIGOLF_REV_CLUB } from "@/lib/arcade/minigolf";

/** The green rule just inside a page's edge, leaning with the page. */
function Rule({ left }: { left: boolean }) {
  return (
    <svg className="golf-card-rule" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={left ? "M100 11.5L6 4V88.5L100 96" : "M0 11.5L94 4V88.5L0 96"} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const HOLES = Array.from({ length: MINIGOLF_HOLES }, (_, i) => i);

/** The signed names of the stored parts: the holes with their stored count ("4 of 5 holed"), and par. */
function signed(name: string, words: string | null): string {
  if (name === "Par") return "On target";
  const holed = name === "Holes" ? words?.split(" of ")[0] : undefined;
  return holed ? `${holed} ${holed === "1" ? "hole" : "holes"} completed` : name;
}

export function MinigolfBox() {
  const box = usePerformanceBox();
  // The card as it was filled in when play ended; it never changes under the box.
  const card = useMemo(() => {
    const s = MG_PRESENT.state;
    return s ? { club: s.rev >= MINIGOLF_REV_CLUB, par: HOLES.map((i) => String(s.pars[i] ?? "")), taken: HOLES.map((i) => (s.holed[i] ? String(s.taken[i]) : "–")) } : null;
  }, []);
  const row = (name: string, cells: readonly string[] | undefined, kind: string) => (
    <tr data-row={kind}>
      <th scope="row">{name}</th>
      {HOLES.map((i) => (
        <td key={i}>{cells?.[i] ?? ""}</td>
      ))}
    </tr>
  );
  return (
    <section className="golf-card" data-club={card?.club || undefined} data-still={box.still || undefined} aria-label="Scorecard">
      <div className="golf-card-page" data-page="left">
        <Rule left />
        <strong className="golf-card-score" data-words={box.score.shown === null || undefined}>
          {box.score.text}
        </strong>
        <table className="golf-card-holes">
          <tbody>
            {row("Hole", HOLES.map((i) => String(i + 1)), "hole")}
            {row("Par", card?.par, "par")}
            {row("Taken", card?.taken, "taken")}
          </tbody>
        </table>
        <p className="golf-card-line">{box.line}</p>
      </div>
      <div className="golf-card-page" data-page="right">
        <Rule left={false} />
        <ul className="golf-card-parts" data-count={box.parts.length}>
          {box.parts.map((part) => (
            <li key={part.name}>
              <b>{part.text}</b>
              <span>{signed(part.name, storedWords(box.stored, part.name))}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="golf-card-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
      <div className="golf-card-cover" aria-hidden="true">
        <svg className="golf-card-edge" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 0L100 6.5V100L0 93.5Z" fill="none" stroke="currentColor" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg viewBox="0 0 92 98" width="64%">
          <ellipse cx="46" cy="85" rx="44" ry="12" fill="#14543f" />
          <path d="M37 86V1h4v85z" fill="#114534" />
          <path d="M41 2l46 16-46 16z" fill="#a8233a" />
        </svg>
      </div>
    </section>
  );
}

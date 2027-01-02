/**
 * Who Blows First's look: the mockup Joe picked (draft PR 1003), glass bombs with a live charge in each and a
 * bright number on it, set in its own place (Joe, 27 Dec 2026): an olive ammunition crate in hazard yellow, with caged lamps. The pictures are the mockup's own models, each part rendered alone
 * (public/number/blowfirst/, docs/design/looks-dec-2026/new-games-e/); the numbers and words are live text. Presentation
 * only: everything is drawn from the deal and the same replay the stage and the server run.
 */
import type { CSSProperties, ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BLOW_CLIMB, BLOW_HALF, BLOW_SHIELDS, bombNumber, type Bomb } from "@/lib/duel/blowFirst";
import { boxRows, type PartWords } from "./speedBoxParts";
import "@/polish-number/blowfirst.css";

const ART = "/number/blowfirst";
export const blowArt = (name: string): string => `${ART}/${name}.webp`;
const PICTURES = ["rack", "empty", "drop0", "drop1", "climb0", "climb1", "half0", "half1", "hot0", "hot1", "jam", "plate", "lamp-on", "lamp-off", "cut", "blast", "out", "safe", "box"] as const;

let asked = false;
/** Asks for every picture once, as the intro or the stage opens, so none arrives mid-round. */
export function preloadBlowArt(): void {
  if (asked || typeof Image === "undefined") return;
  asked = true;
  for (const name of PICTURES) new Image().src = blowArt(name);
}

/** What a bomb's plate says it does each beat. */
export const bombPlate = (b: Bomb): string => (b.k === BLOW_HALF ? "÷2" : `${b.k === BLOW_CLIMB ? "+" : "−"}${b.r}`);
export const bombLook = (b: Bomb): "drop" | "climb" | "half" => (b.k === BLOW_CLIMB ? "climb" : b.k === BLOW_HALF ? "half" : "drop");

/** One socket's glass, and whatever is in it. `beat` flickers the charge. */
export function BlowOrb({ bomb, age = 0, beat = 0, plate, hot, jam, state }: { bomb?: Bomb | null; age?: number; beat?: number; plate?: boolean; hot?: boolean; jam?: boolean; state?: "empty" | "out" | "safe" }) {
  if (!bomb || state)
    return <img className="blw-glass" src={blowArt(state ?? "empty")} alt="" aria-hidden="true" draggable={false} />;
  const shown = bombNumber(bomb, age);
  const look = jam ? "jam" : `${hot ? "hot" : bombLook(bomb)}${beat & 1}`;
  return (
    <>
      <img className="blw-glass" src={blowArt(look)} alt="" aria-hidden="true" draggable={false} />
      <b className="blw-number" data-digits={String(shown).length} data-up={plate ? "" : undefined} data-jam={jam ? "" : undefined}>{shown}</b>
      {plate ? <i className="blw-plate" data-kind={bombLook(bomb)}>{bombPlate(bomb)}</i> : null}
    </>
  );
}

/** Round a bomb in a call: hazard stripes going round it while it can be named, a gold lock once it has been. */
export function BlowRing({ open }: { open: boolean }) {
  return (
    <span className="blw-ring" data-ring={open ? "open" : "named"} aria-hidden="true">
      <i />
      <b>{open ? "1st?" : "1st"}</b>
    </span>
  );
}

/** The five shields: lamps along the top of the rack. A blast puts one out for good; `lost` (when) flares the one that has just gone. */
export function BlowLamps({ shields, lost }: { shields: number; lost?: number }) {
  return (
    <div className="blw-lamps" role="img" aria-label={`${shields} of ${BLOW_SHIELDS} shields left`} data-shields={shields}>
      {Array.from({ length: BLOW_SHIELDS }, (_, i) => (
        <img key={i === shields && lost ? `${i}:${lost}` : i} data-lost={i === shields && lost ? "" : undefined} src={blowArt(i < shields ? "lamp-on" : "lamp-off")} alt="" aria-hidden="true" draggable={false} data-lamp={i < shields ? "on" : "off"} />
      ))}
    </div>
  );
}

/** A still rack for the intro and the pictures: the same parts, no clock. */
export function BlowStill({ bombs, ages, plates, tell, call, children }: { bombs: readonly Bomb[]; ages: readonly number[]; plates: boolean; tell?: boolean; call?: readonly number[]; children?: ReactNode }) {
  return (
    <div className="blw-still" aria-hidden="true">
      <div className="blw-rack" data-rows={Math.ceil(bombs.length / 2)}>
        {bombs.map((b, i) => (
          <span key={i} className="blw-cell" data-kind={bombLook(b)}>
            <span className="blw-orb">
              <BlowOrb bomb={b} age={ages[i] ?? 0} beat={i} plate={plates} hot={Boolean(tell && i === 0)} />
            </span>
            {call?.includes(i) ? <BlowRing open /> : null}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Sparks thrown over the rack as it is won: fixed places, so every phone shows the same burst. */
const SPARKS = Array.from({ length: 90 }, (_, i) => {
  const a = i * 2.39996;
  const r = 10 + ((i * 37) % 48);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 1.5, turn: (i * 67) % 180, gold: i % 5 !== 1, late: (i % 6) * 60 };
});

/** The finish, drawn over the rack: gold rings and sparks for a win, the last blast for a loss. */
export function BlowFinish({ win, at, rows, still, close }: { win: boolean; close: boolean; at: number; rows: number; still: boolean }) {
  return (
    <div className="blw-finish" data-close={close || undefined} data-result={win ? "win" : "loss"} data-still={still || undefined}>
      {win ? (
        <span className="blw-sparks" aria-hidden="true" style={{ left: at % 2 ? "74%" : "26%", top: `${((Math.floor(at / 2) + 0.5) / rows) * 100}%` }}>
          {SPARKS.map((s, i) => (
            <i key={i} data-gold={s.gold || undefined} style={{ "--x": `${s.x}cqw`, "--y": `${s.y}cqw`, "--turn": `${s.turn}deg`, "--late": `${s.late}ms` } as CSSProperties} />
          ))}
        </span>
      ) : (
        <img className="blw-blast" data-last="" src={blowArt("blast")} alt="" aria-hidden="true" style={{ left: at % 2 ? "74%" : "26%", top: `${((Math.floor(at / 2) + 0.5) / rows) * 100}%` }} />
      )}
      <strong className="blw-verdict">{win ? "All safe!" : "Too late!"}</strong>
    </div>
  );
}

/** The parts in the box's three windows: the finish and nerve, or the credit; then the calls named right, or the lamps out. */
const PARTS: PartWords = [["Finish", "Rack cleared"], ["Nerve", "Nerve"], ["Progress", "Made safe"]];

/** The performance box: the last bomb, opened and made safe, the score in its glass and the parts in its windows. */
export function BlowBox() {
  const box = usePerformanceBox();
  const settled = box.stage === "ready" || box.still;
  const rows = boxRows(box, PARTS).filter((row) => !row.fact);
  const { called, calls, last, total } = box.stored;
  const count = (key: string, name: string, n: unknown, of: unknown) => (typeof n === "number" && typeof of === "number" ? [{ key, name: settled ? name : "", text: settled ? `${n} of ${of}` : "", fact: false }] : []);
  const windows = [...rows, ...count("called", "Named first", called, calls), ...count("last", "On the last beat", last, total)].slice(0, 3);
  return (
    <section className="blw-box" data-box="blowfirst" data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      <img src={blowArt("box")} alt="" aria-hidden="true" draggable={false} />
      <strong className="blw-box-score" data-words={/^\d*$/.test(box.score.text) ? undefined : ""}>
        {box.score.text}
        {/^\d+$/.test(box.score.text) ? <small>out of 200</small> : null}
      </strong>
      <ul>
        {windows.map((row, i) => (
          <li key={row.key} style={{ "--i": i } as CSSProperties}>
            <span>{row.name}</span>
            <b>{row.text}</b>
          </li>
        ))}
      </ul>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </section>
  );
}

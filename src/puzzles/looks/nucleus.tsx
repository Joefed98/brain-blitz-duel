import { LoadingMark } from "@/design/components/LoadingMark";
/**
 * Nucleus' look, finish and performance box (the December looks build, round 8 and "Specimen slide"; wordsmithRev 8): a tall
 * gold orbit of cream discs, each with its three charges as beads, the amber centre, the target left to reach on the sky
 * above and the word with its worth below. Older stamps keep their own look (WordsmithPuzzle.tsx). Display only: every
 * tap, check, charge and score is WordsmithPuzzle.tsx's, as before.
 */
import { memo, useLayoutEffect, useState, type RefObject } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { WORDSMITH_CENTRE_INDEX } from "@/lib/duel/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import "@/polish-word/looks/nucleus.css";
import { Flare, LookButton, NoInstructions, partLabel, Spark, storedFigure, type LookFinish } from "./kit";

/** How far the discs stand from the middle, percent of the orbit's box each way. */
const ORBIT = 37.7;
const at = (k: number, n: number, r: number): [number, number] => {
  const a = -Math.PI / 2 + (k * Math.PI * 2) / n;
  return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
};
/** The dial's ticks, every fifth one running on over the inner band. */
const TICKS = Array.from({ length: 120 }, (_, k) => {
  const [x1, y1] = at(k, 120, 49.4);
  const [x2, y2] = at(k, 120, k % 5 === 0 ? 47.1 : 48.5);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
}).join("");
const arc = (r: number, from: number, to: number, middle = 0) => {
  const p = (deg: number) => `${(middle + Math.cos((deg * Math.PI) / 180) * r).toFixed(2)} ${(middle + Math.sin((deg * Math.PI) / 180) * r).toFixed(2)}`;
  return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`;
};
/** The rings a spent letter's shadow throws: they run from its lower left round to its upper right. */
const SHADE = [54.5, 62.5, 70].map((r) => arc(r, 145, 310)).join("");
/** Half a disc and the middle one, percent of the orbit's width: where a link leaves the one and meets the other. */
const LINK_EDGE = 12.8;

/** The orbit of discs, for play, the intro's example and the reveal. */
export function NucleusOrbit({ letters, order, selected = [], charges, spends = false, disabled = true, onTap, links = [], tall = 1.34, fin }: {
  letters: readonly string[];
  order?: readonly number[];
  selected?: readonly number[];
  /** Charges left on each tile; without them the discs carry letters only. */
  charges?: readonly number[];
  /** A picked disc's last bead shows it is about to go (never for the free every-tile word). */
  spends?: boolean;
  disabled?: boolean;
  onTap?: (index: number) => void;
  /** The winning word's discs: their charges run into the centre. */
  links?: readonly number[];
  /** The orbit's height for its width, which the links need to leave each disc square to the ring. */
  tall?: number;
  fin?: LookFinish | null;
}) {
  const outer = (order ?? letters.map((_, i) => i)).filter((i) => i !== WORDSMITH_CENTRE_INDEX);
  const n = Math.max(3, outer.length);
  const size = Math.min(25.4, 0.9 * 2 * ORBIT * Math.sin(Math.PI / n));
  return (
    <div className="nu-orbit" style={{ ["--disc" as string]: `${size.toFixed(2)}cqw` }}>
      <svg className="nu-rings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <g className="nu-dial">
          <ellipse className="nu-band" cx="50" cy="50" rx="49.7" ry="49.7" />
          <ellipse className="nu-band-in" cx="50" cy="50" rx="48.4" ry="48.4" />
          <ellipse className="nu-floor" cx="50" cy="50" rx="46.4" ry="46.4" />
          <ellipse className="nu-edge" cx="50" cy="50" rx="45.9" ry="45.9" />
          <path className="nu-ticks" d={TICKS} />
          <path className="nu-shine" d={arc(48.4, 206, 236, 50)} />
          <path className="nu-shine" data-soft="" d={arc(47.2, 22, 52, 50) + arc(45.7, 26, 50, 50)} />
          <ellipse className="nu-groove" cx="50" cy="50" rx="36.8" ry="36.8" />
          <path className="nu-shine" data-soft="" d={arc(37, 28, 54, 50)} />
          <ellipse className="nu-line" cx="50" cy="50" rx="35.2" ry="35.2" />
          <ellipse className="nu-gold" cx="50" cy="50" rx="16.5" ry="16.6" />
          <ellipse className="nu-rim" cx="50" cy="50" rx="49.7" ry="49.7" />
        </g>
      </svg>
      {fin ? <div className="nu-glow" aria-hidden="true" /> : null}
      {links.length ? (
        <svg className="nu-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {links.map((i, k) => {
            const slot = outer.indexOf(i);
            const [x, y] = at(slot, n, ORBIT);
            const [dx, dy] = at(slot, n, LINK_EDGE);
            const d = `M${(x + 50 - dx).toFixed(2)} ${(y + (50 - dy) / tall).toFixed(2)}L${dx.toFixed(2)} ${(50 + (dy - 50) / tall).toFixed(2)}`;
            return <g key={i} style={{ ["--k" as string]: k }}><path d={d} data-halo="" /><path d={d} /></g>;
          })}
        </svg>
      ) : null}
      {fin?.kind === "win" ? <div className="nu-burst" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ rotate: `${k * 30}deg` }} />)}</div> : null}
      {letters.map((letter, index) => {
        const centre = index === WORDSMITH_CENTRE_INDEX;
        const [x, y] = centre ? [50, 50] : at(outer.indexOf(index), n, ORBIT);
        const on = selected.includes(index);
        const left = centre || !charges ? null : Math.max(0, charges[index] ?? 0);
        const dark = left === 0;
        return (
          <button
            key={index}
            type="button"
            disabled={disabled}
            data-wordsmith-tile={index}
            data-centre={centre ? "" : undefined}
            data-on={on ? "" : undefined}
            data-dark={dark ? "" : undefined}
            aria-pressed={on}
            aria-label={centre ? `Centre letter ${letter}` : `Letter ${letter}, tile ${index + 1}${left !== null ? `, ${left} ${left === 1 ? "use" : "uses"} left` : ""}`}
            onClick={() => onTap?.(index)}
            className="nu-disc letter-shuffle-tile"
            style={{ left: `${x}%`, top: `${y}%`, ["--k" as string]: Math.max(0, outer.indexOf(index)) }}
          >
            {fin?.kind === "loss" && dark ? <svg className="nu-shade" viewBox="-50 -50 100 100" aria-hidden="true"><path d={SHADE} /></svg> : null}
            <span className="nu-cap" aria-hidden="true" />
            <span className="wordsmith-ring-letter">{letter}</span>
            {centre ? <svg className="nu-ever" viewBox="0 0 36 20" aria-hidden="true"><path d="M18 10C14.5 4.5 11.5 2.2 8.4 2.2C4.8 2.2 2 5.6 2 10S4.8 17.8 8.4 17.8C11.5 17.8 14.5 15.5 18 10S24.5 2.2 27.6 2.2C31.2 2.2 34 5.6 34 10S31.2 17.8 27.6 17.8C24.5 17.8 21.5 15.5 18 10Z" /></svg> : left !== null ? (
              <span className="nu-beads" aria-hidden="true" data-ws-pips={left}>
                {[0, 1, 2].map((p) => <i key={p} data-bead={p < left ? (on && spends && p === left - 1 ? "going" : "on") : "gone"} />)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

const LiveOrbit = memo(NucleusOrbit);
const NO_LINKS: readonly number[] = [];

/** Streaks off the orbit's edge, each leaning a third of a turn past straight out; every sixth is broad. */
const LEAN = 31.6;
const RAYS = Array.from({ length: 72 }, (_, k) => {
  const broad = k % 6 === 0;
  const a = ((k * 5) * Math.PI) / 180, b = a + (LEAN * Math.PI) / 180;
  const out = broad ? 0 : (k * 37) % 17;
  const [x, y] = [50 + Math.sin(a) * 51.9 + Math.sin(b) * out, 50 - Math.cos(a) * 51.9 - Math.cos(b) * out];
  return { broad, d: `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.sin(b) * 110).toFixed(1)} ${(y - Math.cos(b) * 110).toFixed(1)}` };
});

/** What the finish's light needs of the laid-out board: the orbit's shape, and how far under it the buttons start. */
function useOrbitShape(ring: RefObject<HTMLDivElement | null>, on: boolean) {
  const [shape, setShape] = useState({ tall: 1.34, under: 120 });
  useLayoutEffect(() => {
    if (!on) return;
    const measure = () => {
      const orbit = ring.current?.getBoundingClientRect();
      const buttons = ring.current?.closest(".nu")?.querySelector(".nu-actions")?.getBoundingClientRect();
      if (orbit?.width && buttons) setShape({ tall: orbit.height / orbit.width, under: Math.max(0, buttons.top - 7 - orbit.bottom) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [ring, on]);
  return shape;
}

/** An eight-pointed star. */
const Star8 = () => (
  <svg className="wk-spark" viewBox="-50 -50 100 100" aria-hidden="true"><path fill="currentColor" d="M0 -50L5.5 -13.3L21 -21L13.3 -5.5L50 0L13.3 5.5L21 21L5.5 13.3L0 50L-5.5 13.3L-21 21L-13.3 5.5L-50 0L-13.3 -5.5L-21 -21L-5.5 -13.3Z" /></svg>
);

export interface NucleusLookProps {
  ring: RefObject<HTMLDivElement | null>;
  wordBox: RefObject<HTMLDivElement | null>;
  letters: readonly string[];
  order: readonly number[];
  selected: readonly number[];
  charges: readonly number[];
  /** The one refill (the first every-tile word) has been used. */
  refilled: boolean;
  target: number;
  value: number;
  word: string;
  /** The word's worth and the uses it would spend, once it is long enough and has the centre. */
  price: { value: number; uses: number | null; free: boolean } | null;
  banked: boolean;
  message: string | null;
  shake: number;
  words: readonly { word: string; points: number }[];
  locked: boolean;
  busy: boolean;
  stuck: boolean;
  onTap: (index: number) => void;
  onShuffle: () => void;
  onClear: () => void;
  onBank: () => void;
  onEnter: () => void;
  /** The last word's discs. */
  lastTiles: readonly number[];
  fin: LookFinish | null;
  /** How many words are in, for the framed game screen's side board (lib/deskFrame/frames.ts). */
  wordsPlayed: number;
}

export function NucleusLook(p: NucleusLookProps) {
  const { fin } = p;
  const [open, setOpen] = useState(false);
  const left = Math.max(0, p.target - p.value);
  const off = p.locked || Boolean(fin);
  const shape = useOrbitShape(p.ring, Boolean(fin));
  return (
    <div data-polish="wordsmith" data-look="nucleus" data-words-played={p.wordsPlayed} className="nu-root">
      <NoInstructions />
      <div className="nu" data-fin={fin?.kind} data-close={fin?.kind === "loss" && left > 0 && left <= 3 ? "" : undefined} data-boxed={fin?.boxed ? "" : undefined} data-fin-still={fin?.still ? "" : undefined} style={fin?.style}>
        {/* The target left to reach, with the one refill as a bead beside it; a tap lists the words banked so far. */}
        <div className="nu-top">
          <button type="button" className="nu-count" data-ws-target={left} aria-label={`${left} of ${p.target} points still to reach. ${p.refilled ? "Refill used" : "Refill still to come"}. Words banked`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11.6" /><circle cx="13" cy="13" r="6.9" /><circle cx="13" cy="13" r="2.2" className="nu-count-dot" /></svg>
            <strong>{left}</strong>
            <i className="nu-refill" data-ws-refill={p.refilled ? "used" : "ready"} aria-hidden="true" />
          </button>
          {open ? (
            <>
              <div className="nu-scrim" onPointerDown={() => setOpen(false)} aria-hidden="true" />
              <ul className="nu-words" data-ws-list="">
                {p.words.length ? p.words.map((w) => <li key={w.word}><span>{w.word}</span><b>{w.points}</b></li>) : <li><span>No words yet</span></li>}
              </ul>
            </>
          ) : null}
        </div>
        <div data-game-arena="word" data-word-first="" className="nu-arena">
          <div ref={p.ring} className="nu-place" inert={p.busy || undefined}>
            {fin ? (
              <svg className="nu-rays" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ clipPath: `inset(-400px -400px ${-shape.under.toFixed(0)}px)` }}>
                {RAYS.map((ray, k) => <path key={k} d={ray.d} data-broad={ray.broad ? "" : undefined} />)}
              </svg>
            ) : null}
            <LiveOrbit letters={p.letters} order={p.order} selected={fin ? [] : p.selected} charges={p.charges} spends={!p.price?.free} disabled={off} onTap={p.onTap} links={fin?.kind === "win" ? p.lastTiles : NO_LINKS} tall={shape.tall} fin={fin} />
            {fin ? <div className="nu-star" aria-hidden="true"><Flare /></div> : null}
            {fin?.kind === "win" ? <div className="nu-star" data-low="" aria-hidden="true"><Flare /></div> : null}
          </div>
        </div>
        {fin ? (
          <div className="nu-word nu-stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((k) => <span key={k} style={{ ["--k" as string]: k }}><Star8 /></span>)}</div>
        ) : (
          <div key={p.shake} ref={p.wordBox} data-game-controls="input" aria-live="polite" aria-label="Current word" className={`nu-word ${p.message ? "animate-shake" : ""}`} data-message={p.message ? "" : undefined}>
            {p.message ? <span data-ws-message="">{p.message}</span> : <span style={{ ["--n" as string]: p.word.length }}>{p.word}</span>}
            {p.busy ? <LoadingMark size={20} label="Checking word" /> : p.price && !p.message ? <b data-ws-price={p.price.uses ?? "out"} data-out={p.price.uses === null || p.banked ? "" : undefined}>{p.banked ? "Banked" : p.price.uses === null ? "Letter out" : `+${p.price.value}`}</b> : null}
          </div>
        )}
        <div data-game-controls="actions" className="nu-actions">
          <LookButton tone="violet" disabled={off || p.busy} onClick={p.onShuffle}>Shuffle</LookButton>
          {p.stuck && p.word.length === 0 ? (
            <LookButton tone="violet" disabled={off || p.busy} onClick={p.onBank}>Bank</LookButton>
          ) : (
            <LookButton tone="violet" disabled={off || p.busy} onClick={p.onClear}>Clear</LookButton>
          )}
          <LookButton tone="gold" disabled={off || p.busy} onClick={() => p.word && p.onEnter()}>Enter</LookButton>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ the performance box */

const DIAL = Array.from({ length: 36 }, (_, k) => {
  const [x1, y1] = at(k, 36, k % 3 === 0 ? 43 : 42.6);
  const [x2, y2] = at(k, 36, k % 3 === 0 ? 37.4 : 40.2);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
}).join("");

/** The signed slide's words for the stored parts. */
const LABELS = { Finish: "Target reached", Progress: "Word value", Letters: "Letter uses" };

/** The signed result line, from the stored counts ("Target met in 13 uses", "6 of 18 banked"). */
export function chargeLine(run: StoredRun): string | null {
  const banked = storedFigure(run, "points"), target = storedFigure(run, "target"), uses = storedFigure(run, "uses");
  if (run.correct) return uses > 0 ? `Target met in ${uses} uses` : null;
  return target > 0 && banked >= 0 ? `${banked} of ${target} banked` : null;
}

/** "Specimen slide": the lens comes out of the ring's centre, focuses, and its slide drops into view under it. */
export function SpecimenSlide() {
  const box = usePerformanceBox();
  const won = box.outcome.result === "win";
  return (
    <div className="nu-slide" data-fin-still={box.still ? "" : undefined}>
      <div className="nu-slide-panel">
        <svg className="nu-slide-frame" viewBox="0 0 298 237" aria-hidden="true">
          <defs>
            <linearGradient id="nu-slide-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f6e9ff" /><stop offset="0.3" stopColor="#a98be0" /><stop offset="0.72" stopColor="#5b3f9d" /><stop offset="1" stopColor="#c9a9ff" />
            </linearGradient>
            <linearGradient id="nu-slide-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4d2b80" /><stop offset="0.5" stopColor="#21134c" /><stop offset="1" stopColor="#52239a" />
            </linearGradient>
          </defs>
          <path d="M10 3H288L295 10V227L288 234H10L3 227V10Z" fill="#5a3ea0" transform="translate(0 3)" />
          <path d="M10 2.5H288L295.5 10V226L288 233.5H10L2.5 226V10Z" fill="#281a4a" stroke="url(#nu-slide-edge)" strokeWidth="5" />
          <path d="M34 28.500H264L279 43.500V153.500L264 168.500H34L19 153.500V43.500Z" fill="url(#nu-slide-glass)" stroke="#a888d8" strokeWidth="1.2" />
          <path className="nu-slide-ticks" d={Array.from({ length: 16 }, (_, k) => `M7 ${34 + k * 9}h${k % 5 === 0 ? 10 : 5}M291 ${34 + k * 9}h${k % 5 === 0 ? -10 : -5}`).join("")} />
        </svg>
        <div className="nu-slide-rows" data-n={box.parts.length}>
          {box.parts.map((part) => (
            <p key={part.name}><i aria-hidden="true" /><span>{partLabel(LABELS, part)}</span><b data-words={part.value === null && part.text ? "" : undefined}>{part.text}</b></p>
          ))}
        </div>
        <p className="nu-slide-line">{box.line}</p>
        <LookButton tone="gold" className="nu-slide-go" onClick={box.button.onPress}>{box.button.label}</LookButton>
      </div>
      <div className="nu-lens">
        {(["left", "right"] as const).map((side) => (
          <span key={side} className="nu-lens-bar" data-side={side} aria-hidden="true">{[0, 1, 2].map((k) => <i key={k} data-spent={won && (side === "left" ? k === 0 : k === 2) ? "" : undefined} />)}</span>
        ))}
        <span className="nu-lens-glass" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43.6" /><path d={DIAL} /><ellipse cx="35.9" cy="23.5" rx="20.5" ry="5.6" transform="rotate(-28 35.9 23.5)" /></svg></span>
        <strong data-pending={box.score.pending ? "" : undefined}>{box.score.text}</strong>
        <Spark />
      </div>
    </div>
  );
}

/** The run a player banked with nothing left to make: the stage banks by itself as the clock ends, so the press tells the two apart. */
export const bankedStuck: { answer: string | null } = { answer: null };

export const NUCLEUS_FINISH_MS = { win: 3700, loss: 3400 } as const;

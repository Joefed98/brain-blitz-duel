/**
 * Safe Cracker's clue card and brass drums (the signed look, December 2026; docs/build-dec-2026/). Display only: a clue's
 * line is read from its own words, so every clue ever dealt still reads as it did.
 */
import type { CSSProperties, ReactNode } from "react";

import { DIAL_MARKS } from "@/lib/duel/safe";

/** A clue as the card sets it: dial, sign, dial, answer. `text`: any other clue, as its own words. */
export type ClueLine = { a: number; sign: string; b: number; answer: string } | { text: string };

const M = "([①②③④⑤⑥])";
const WORDS: readonly [RegExp, (m: RegExpMatchArray) => { sign: string; answer: string }][] = [
  [new RegExp(`^${M} ([+−-]) ${M} = (\\d+)$`, "u"), (m) => ({ sign: m[2] === "+" ? "+" : "−", answer: `= ${m[4]}` })],
  [new RegExp(`^${M} is (?:greater|higher) than ${M}$`, "u"), () => ({ sign: ">", answer: "" })],
  [new RegExp(`^${M} is (?:less|lower) than ${M}$`, "u"), () => ({ sign: "<", answer: "" })],
  [new RegExp(`^${M} equals ${M}$`, "u"), () => ({ sign: "=", answer: "" })],
  // How far apart, never which is higher: a minus and a bare number would say too much.
  [new RegExp(`^${M} and ${M} differ by (\\d+)$`, "u"), (m) => ({ sign: "−", answer: `${m[3]} apart` })],
];

export function clueLine(text: string): ClueLine {
  for (const [shape, read] of WORDS) {
    const m = text.match(shape);
    if (!m) continue;
    const dials = [...text].map((c) => DIAL_MARKS.indexOf(c)).filter((d) => d >= 0);
    return { a: dials[0]!, b: dials[1]!, ...read(m) };
  }
  return { text };
}

/** A sealed clue: its dials and what it is about, without the answer. */
export const sealedLine = (slip: { kind: string; a: number; b: number }): ClueLine => ({ a: slip.a, b: slip.b, sign: slip.kind === "sum" ? "+" : slip.kind === "gap" ? "−" : "?", answer: "" });

const Ring = ({ dial }: { dial: number }) => <span className="sf-ring">{dial + 1}</span>;

/** A clue's words with each ①…⑥ drawn as a ringed dial number. */
export function ClueWords({ text }: { text: string }) {
  return (
    <>
      {text.split(/([①②③④⑤⑥])/u).filter((p) => p.trim() !== "").map((part, i) => {
        const dial = DIAL_MARKS.indexOf(part);
        return dial >= 0 ? <Ring key={i} dial={dial} /> : <span key={i}>{part}</span>;
      })}
    </>
  );
}

/** One clue on the card. `children` stands in the answer's place (a key, a lock). */
export function ClueCells({ line, children }: { line: ClueLine; children?: ReactNode }) {
  if ("text" in line) return <span className="sf-words"><ClueWords text={line.text} /></span>;
  return (
    <>
      <Ring dial={line.a} />
      <span className="sf-sign" data-word={line.sign === "?" ? "" : undefined}>{line.sign}</span>
      <Ring dial={line.b} />
      <span className="sf-answer" data-word={line.answer.endsWith("apart") ? "" : undefined}>{children ?? line.answer}</span>
    </>
  );
}

export function KeyArt() {
  return (
    <svg viewBox="0 0 30 17" width="30" height="17" aria-hidden="true">
      <defs>
        <linearGradient id="sf-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd77e" />
          <stop offset="0.45" stopColor="#ffedb4" />
          <stop offset="0.7" stopColor="#e3ac50" />
          <stop offset="1" stopColor="#a86a26" />
        </linearGradient>
      </defs>
      <path
        fill="url(#sf-brass)"
        fillRule="evenodd"
        d="M8 0.4a8 8 0 0 1 7.6 5.8H28.6a1.3 1.3 0 0 1 1.3 1.3V14a1.6 1.6 0 0 1-3.2 0V10.2H24v2.6a1.5 1.5 0 0 1-3 0V10.2H15.6A8 8 0 1 1 8 0.4ZM8 4.1a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2Z"
      />
    </svg>
  );
}

export function LockArt() {
  return (
    <svg viewBox="0 0 18 20" width="18" height="20" aria-hidden="true">
      <path d="M4.4 9V6.2a4.6 4.6 0 0 1 9.2 0V9" fill="none" stroke="#f6c95c" strokeWidth="2.2" />
      <rect x="1" y="8.6" width="16" height="11" rx="1.6" fill="#fdd064" />
    </svg>
  );
}

export const Arrow = ({ up }: { up: boolean }) => (
  <svg aria-hidden="true" className="sf-chevron" width="24" height="13" viewBox="0 0 24 13">
    <path d={up ? "M2.4 10.6 12 2.6l9.6 8" : "M2.4 2.4 12 10.4l9.6-8"} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The door's drums as a picture (the answer screen, the intro's still). */
export function DrumRow({ digits, small }: { digits: readonly number[]; small?: boolean }) {
  return (
    <span className="sf-mini" data-small={small ? "" : undefined} style={{ "--sf-n": digits.length } as CSSProperties}>
      {digits.map((digit, dial) => (
        <span key={dial} className="sf-mini-drum">
          <small>{dial + 1}</small>
          <span className="sf-drum">{digit}</span>
        </span>
      ))}
    </span>
  );
}

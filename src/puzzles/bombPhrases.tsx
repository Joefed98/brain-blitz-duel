/**
 * Bomb Defusal's clue cards (the signed December 2026 look): each clue in a few plain words, its wires, buttons and switch
 * drawn where the word would be. Teal: the panel changes or has to stand a certain way. Plum: what goes before what. Navy:
 * a step's own place. A tap on a card lights the parts it means on the case (bombPlayStage.tsx). Display only.
 */
import { memo, type CSSProperties, type ReactNode } from "react";

import { WIRE_HEX, isCut, type BombAction, type BombSwitch, type WireColour } from "@/lib/duel/bomb";
import type { BombClue } from "@/lib/duel/bombClues";
import "./bombPhrases.css";

/** What a card means on the case: the wires and keys it names, and whether it reads the switch. */
export interface PhraseParts {
  acts: BombAction[];
  gate: boolean;
}

export function phraseParts(clue: BombClue, wires: readonly WireColour[]): PhraseParts {
  switch (clue.kind) {
    case "before":
    case "next":
      return { acts: [clue.a, clue.b], gate: false };
    case "move":
    case "whenSwitch":
      return { acts: [clue.a], gate: true };
    case "turn":
    case "whenWire":
      return { acts: [...new Set<BombAction>([clue.a, `w${clue.wire}`])], gate: false };
    case "step":
    case "no":
      return { acts: [clue.a], gate: false };
    case "every":
    case "none":
      return { acts: wires.flatMap((c, i) => (c === clue.colour ? [`w${i}` as BombAction] : [])), gate: false };
    case "both":
      return { acts: ["bA", "bB"], gate: false };
    case "cuts":
      return { acts: [], gate: false };
  }
}

export type PhraseKind = "panel" | "order" | "place";
export function phraseKind(clue: BombClue): PhraseKind {
  if (clue.kind === "move" || clue.kind === "turn" || clue.kind === "whenSwitch" || clue.kind === "whenWire") return "panel";
  return clue.kind === "before" || clue.kind === "next" ? "order" : "place";
}

/** A wire's colour as light on a dark card (a black wire is drawn grey, so it can be seen). */
export const phraseColour = (c: WireColour) => (c === "BLACK" ? "#6d748a" : WIRE_HEX[c]);

function Act({ a, wires }: { a: BombAction; wires: readonly WireColour[] }) {
  if (!isCut(a)) return <i className="bph-key" data-key={a.slice(1)}>{a.slice(1)}</i>;
  const i = Number(a.slice(1));
  return (
    <i className="bph-wire" style={{ ["--wire" as string]: phraseColour(wires[i] ?? "WHITE") }}>
      <b>{i + 1}</b>
    </i>
  );
}
const Gate = ({ at }: { at: BombSwitch }) => (
  <i className="bph-gate" data-at={at}>
    <s />
    <s />
    <s />
  </i>
);

function Strip({ n, of, label }: { n: number; of: number; label: string }) {
  return (
    <i className="bph-strip" data-long={of > 4 ? "" : undefined}>
      {Array.from({ length: Math.max(of, n) }, (_, i) => (
        <u key={i} data-here={i === n - 1 ? "" : undefined}>{i === n - 1 ? label : "·"}</u>
      ))}
    </i>
  );
}

const SWITCH_WORD: Record<BombSwitch, string> = { LEFT: "left", MID: "middle", RIGHT: "right" };
const label = (a: BombAction) => (isCut(a) ? String(Number(a.slice(1)) + 1) : a.slice(1));

/** The phrase in its two halves: side by side where the card is wide enough, one over the other where it isn't. */
function phrase(clue: BombClue, wires: readonly WireColour[], steps: number): { parts: [ReactNode, ReactNode?]; stacked?: boolean } {
  const act = (a: BombAction) => <Act a={a} wires={wires} />;
  const doing = (a: BombAction) => (isCut(a) ? "Cut" : "Press");
  const ink = (c: WireColour) => <em style={{ color: c === "BLACK" ? "#aab1c6" : phraseColour(c) }}>{c.toLowerCase()}</em>;
  switch (clue.kind) {
    case "whenSwitch":
      return { parts: [<>{doing(clue.a)} {act(clue.a)}</>, <>only when <Gate at={clue.at} /></>] };
    case "whenWire":
      return clue.a === `w${clue.wire}`
        ? { parts: [<>Cut {act(clue.a)}</>, <>only while {ink(clue.is)}</>] }
        : { parts: [<>{doing(clue.a)} {act(clue.a)} only</>, <>when {act(`w${clue.wire}`)} is {ink(clue.is)}</>], stacked: true };
    case "move":
      return { parts: [<>Cutting {act(clue.a)}</>, <>moves <Gate at={clue.to} /> {SWITCH_WORD[clue.to]}</>], stacked: true };
    case "turn":
      return { parts: [<>Cutting {act(clue.a)}</>, <>turns {act(`w${clue.wire}`)} {ink(clue.to)}</>], stacked: true };
    case "before":
      return { parts: [<>{act(clue.a)} any time</>, <>before {act(clue.b)}</>] };
    case "next":
      return { parts: [<>{act(clue.a)} then {act(clue.b)}</>, <>straight after</>], stacked: true };
    case "step":
      return { parts: [<>{act(clue.a)} is step {clue.n}</>, <Strip n={clue.n} of={steps} label={label(clue.a)} />] };
    case "no":
      return { parts: [<>Never {doing(clue.a).toLowerCase()} {act(clue.a)}</>] };
    case "every":
      return { parts: [<>Cut every</>, <>{ink(clue.colour)} wire</>] };
    case "none":
      return { parts: [<>Never cut</>, <>a {ink(clue.colour)} wire</>] };
    case "cuts":
      return { parts: [<>Cut exactly</>, <>{clue.n} wires</>] };
    case "both":
      return { parts: [<>Press {act("bA")}</>, <>and {act("bB")}</>] };
  }
}

interface CardProps {
  clue: BombClue;
  /** The rule's own words, for a screen reader. */
  text: string;
  wires: readonly WireColour[];
  steps: number;
  lit?: boolean;
  broken?: boolean;
  /** The clue still open as the power went. */
  next?: boolean;
  /** Three cards to a row. */
  tight?: boolean;
  style?: CSSProperties;
  onTap?: () => void;
  cardRef?: (el: HTMLElement | null) => void;
}

export const PhraseCard = memo(function PhraseCard({ clue, text, wires, steps, lit, broken, next, tight, style, onTap, cardRef }: CardProps) {
  const { parts, stacked } = phrase(clue, wires, steps);
  const body = (
    <>
      <span className="bph-gold" aria-hidden="true" />
      <span className="bph-words" data-stacked={stacked ? "" : undefined} aria-hidden="true">
        {parts.map((p, i) => (
          <span key={i}>{p}</span>
        ))}
      </span>
    </>
  );
  const data = { "data-bomb-card": clue.kind, "data-kind": phraseKind(clue), "data-lit": lit ? "" : undefined, "data-broken": broken ? "" : undefined, "data-next": next ? "" : undefined, "data-tight": tight ? "" : undefined };
  return onTap ? (
    <button ref={cardRef} type="button" className="bomb-phrase" aria-label={text} aria-pressed={!!lit} style={style} onClick={onTap} {...data}>
      {body}
    </button>
  ) : (
    <span ref={cardRef} role="img" className="bomb-phrase" aria-label={text} style={style} {...data}>
      {body}
    </span>
  );
});

const KEY_WIRES: WireColour[] = ["RED", "BLUE", "WHITE", "YELLOW", "GREEN", "BLACK", "BLUE"];
const KEY_ROWS: [BombClue, string, string][] = [
  [{ kind: "step", n: 1, a: "w1" }, "Step 1: cut this wire", "The number is the wire’s place on the bomb, counting from the top. Tap the wire to cut it."],
  [{ kind: "before", a: "w0", b: "w6" }, "This one, then that one", "Do the first one before the second one. Other steps can come between."],
  [{ kind: "next", a: "bA", b: "w3" }, "This one, then that one straight after", "Nothing may come between them."],
  [{ kind: "no", a: "w5" }, "Leave this one alone", "Don’t cut this wire, or don’t press this button."],
  [{ kind: "move", a: "w3", to: "RIGHT" }, "This cut moves the switch", "It moves the moment you cut the wire. The card shows where it goes."],
  [{ kind: "turn", a: "w0", wire: 4, to: "YELLOW" }, "This cut turns another wire a new colour", "The other wire keeps its number."],
  [{ kind: "whenSwitch", a: "bA", at: "MID" }, "Only while the switch is here", "Do this step before the switch leaves, or after it arrives."],
  [{ kind: "whenWire", a: "w4", wire: 4, is: "YELLOW" }, "Only while the wire is this colour", "Do this step while the wire shows that colour."],
];

/** The How to play key (the "?" help): each kind of clue card and what it means. */
export function BombHelpKey() {
  return (
    <section className="bomb-help-key mt-4" data-bomb-help-key="" aria-label="The clue cards">
      <p className="intro-label">The clues</p>
      <p className="bomb-help-lead">Each card is one clue. Tap a card to light the parts it means. Do every clue on the bomb, then tap Defuse.</p>
      <ul>
        {KEY_ROWS.map(([clue, title, line]) => (
          <li key={title}>
            <PhraseCard clue={clue} text={title} wires={KEY_WIRES} steps={4} />
            <div>
              <b>{title}</b>
              <span>{line}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Bomb Defusal's icon clue cards and the How to play key (the Attention redesign, 14 Dec 2026; Joe's gallery, round 3:
 * the icons about 20 % bigger than round 2's). Drawn in SVG (game art), on a 96 × 52 card each; every card keeps its
 * rule's own words as its accessible name. Display only.
 */
import type { ReactNode } from "react";
import { WIRE_HEX, isCut, type BombAction, type BombButton, type BombSwitch, type WireColour } from "@/lib/duel/bomb";
import { bombClueDone, type BombClue } from "@/lib/duel/bombClues";
import "@/polish-attention/attention-redesign.css";

const INK = "#EEF2FF";
const GOLD = "#E2C07A";
const RED = "#FF3B5C";
const BUTTON_FILL: Record<WireColour, string> = { RED: "#C93A45", BLUE: "#3C6FD6", GREEN: "#2E9E5E", YELLOW: "#C9A21E", WHITE: "#8A93A8", BLACK: "#3A3D4A" };
const wireCol = (c: WireColour | undefined) => (c === "BLACK" ? "#3A3A48" : c ? WIRE_HEX[c] : "#8A93A8");

function Scissors({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round">
      <circle cx={-6} cy={7} r={3.6} />
      <circle cx={6} cy={7} r={3.6} />
      <path d="M-4 4 6 -9M4 4 -6 -9" />
    </g>
  );
}

function Wire({ x, y, w, n, colour }: { x: number; y: number; w: number; n: number | null; colour: string }) {
  const d = `M0 0 C ${w * 0.3} 7 ${w * 0.7} 7 ${w} 0`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={10} strokeLinecap="round" transform="translate(0 2.5)" />
      <path d={d} fill="none" stroke="#0A0B10" strokeWidth={10} strokeLinecap="round" />
      <path d={d} fill="none" stroke={colour} strokeWidth={8} strokeLinecap="round" />
      <path d={`M2 -2 C ${w * 0.3} 4 ${w * 0.7} 4 ${w - 2} -2`} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.8} strokeLinecap="round" />
      {n !== null ? (
        <>
          <circle cx={-3} cy={0} r={8.5} fill="#0B0F1C" stroke="#4A5680" strokeWidth={1.2} />
          <text x={-3} y={4.3} textAnchor="middle" fontFamily="Archivo" fontWeight={800} fontSize={12.5} fill={INK}>
            {n}
          </text>
        </>
      ) : null}
    </g>
  );
}

function Key({ x, y, label, fill, s = 1 }: { x: number; y: number; label: string; fill: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-13} y={-11} width={26} height={25} rx={6} fill="#000" opacity={0.5} />
      <rect x={-13} y={-13} width={26} height={24} rx={6} fill={fill} />
      <rect x={-10} y={-11} width={20} height={8} rx={4} fill="#fff" opacity={0.28} />
      <text x={0} y={5} textAnchor="middle" fontFamily="Archivo" fontWeight={800} fontSize={15} fill="#fff">
        {label}
      </text>
    </g>
  );
}

function Badge({ x, y, text, w = 34 }: { x: number; y: number; text: string; w?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-9} width={w} height={18} rx={9} fill={GOLD} />
      <text x={0} y={4.5} textAnchor="middle" fontFamily="Archivo" fontWeight={800} fontSize={12} fill="#04060C">
        {text}
      </text>
    </g>
  );
}

function Nope({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={RED} strokeWidth={3.2}>
      <circle r={r} />
      <path d={`M${-r * 0.7} ${r * 0.7} ${r * 0.7} ${-r * 0.7}`} />
    </g>
  );
}

function Arrow({ x, y, double = false }: { x: number; y: number; double?: boolean }) {
  return (
    <g fill="none" stroke={GOLD} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x - 7} ${y}h12m-5 -5 5 5-5 5`} />
      {double ? <path d={`M${x - 11} ${y}m0 -5 5 5-5 5`} /> : null}
    </g>
  );
}

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

export interface Ctx {
  wires: readonly WireColour[];
  buttons: readonly BombButton[];
}

/** One action drawn small in a slot: a numbered wire with scissors over it, or the button's key. */
function Act({ a, x, y, w, ctx }: { a: BombAction; x: number; y: number; w: number; ctx: Ctx }) {
  if (isCut(a)) {
    const i = Number.parseInt(a.slice(1), 10);
    return (
      <>
        <Wire x={x} y={y + 12} w={w} n={i + 1} colour={wireCol(ctx.wires[i])} />
        <Scissors x={x + w * 0.58} y={y - 2} s={0.8} />
      </>
    );
  }
  const label = a.slice(1);
  const colour = ctx.buttons.find((b) => b.label === label)?.colour ?? "RED";
  return <Key x={x + w / 2} y={y + 10} label={label} fill={BUTTON_FILL[colour]} s={w < 30 ? 0.8 : 1} />;
}

/** The switch drawn small at one of its three places. */
function MiniSwitch({ x, y, at }: { x: number; y: number; at: BombSwitch }) {
  const d = at === "LEFT" ? -11 : at === "RIGHT" ? 11 : 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-18} y={-6} width={36} height={12} rx={6} fill="#0B0F1C" stroke="#4A5680" strokeWidth={1.2} />
      <rect x={d - 5} y={-10} width={10} height={20} rx={3} fill={INK} />
    </g>
  );
}

/** "Only while": two gold bars, between an action and how the panel must be. */
function While({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 5} ${y - 4}h10M${x - 5} ${y + 4}h10`} fill="none" stroke={GOLD} strokeWidth={2.6} strokeLinecap="round" />;
}

/** The icon for a clue, in the card's 96 × 52 box (viewBox 0 4 96 52). */
export function ClueIcon({ clue, ctx }: { clue: BombClue; ctx: Ctx }) {
  switch (clue.kind) {
    case "before":
    case "next":
      return (
        <>
          <Act a={clue.a} x={12} y={20} w={22} ctx={ctx} />
          {clue.kind === "next" ? (
            <path d="M40 46 v4 h16 v-4" fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
          ) : (
            <g fill={GOLD}>
              <circle cx={44} cy={46} r={1.6} />
              <circle cx={48} cy={46} r={1.6} />
              <circle cx={52} cy={46} r={1.6} />
            </g>
          )}
          <Arrow x={48} y={32} double={clue.kind === "next"} />
          <Act a={clue.b} x={64} y={20} w={22} ctx={ctx} />
        </>
      );
    case "step":
      return (
        <>
          <Badge x={22} y={30} text={ORDINAL[clue.n] ?? String(clue.n)} />
          <Act a={clue.a} x={48} y={20} w={36} ctx={ctx} />
        </>
      );
    case "every": {
      const count = ctx.wires.filter((c) => c === clue.colour).length;
      return (
        <>
          <Wire x={14} y={36} w={44} n={null} colour={wireCol(clue.colour)} />
          <Scissors x={40} y={18} s={0.8} />
          <Badge x={76} y={30} text={count > 1 ? `all ${count}` : "all"} w={36} />
        </>
      );
    }
    case "none":
      return (
        <>
          <Wire x={14} y={36} w={44} n={null} colour={wireCol(clue.colour)} />
          <Scissors x={58} y={18} s={0.8} />
          <Nope x={58} y={26} r={18} />
        </>
      );
    case "no":
      return isCut(clue.a) ? (
        <>
          <Wire x={30} y={34} w={44} n={Number.parseInt(clue.a.slice(1), 10) + 1} colour={wireCol(ctx.wires[Number.parseInt(clue.a.slice(1), 10)])} />
          <Scissors x={56} y={18} s={0.8} />
          <Nope x={56} y={26} r={18} />
        </>
      ) : (
        <>
          <Act a={clue.a} x={32} y={20} w={32} ctx={ctx} />
          <Nope x={48} y={30} r={20} />
        </>
      );
    case "cuts":
      return (
        <>
          <Scissors x={30} y={26} s={1.15} />
          <text x={64} y={38} textAnchor="middle" fontFamily="Archivo" fontWeight={800} fontSize={22} fill={INK}>
            ×{clue.n}
          </text>
        </>
      );
    case "move":
      return (
        <>
          <Act a={clue.a} x={12} y={20} w={22} ctx={ctx} />
          <Arrow x={48} y={32} />
          <MiniSwitch x={74} y={32} at={clue.to} />
        </>
      );
    case "turn":
      return (
        <>
          <Act a={clue.a} x={12} y={20} w={22} ctx={ctx} />
          <Arrow x={48} y={32} />
          <Wire x={66} y={32} w={20} n={clue.wire + 1} colour={wireCol(clue.to)} />
        </>
      );
    case "whenSwitch":
      return (
        <>
          <Act a={clue.a} x={12} y={20} w={22} ctx={ctx} />
          <While x={48} y={32} />
          <MiniSwitch x={74} y={32} at={clue.at} />
        </>
      );
    case "whenWire":
      return (
        <>
          <Act a={clue.a} x={12} y={20} w={22} ctx={ctx} />
          <While x={48} y={32} />
          <Wire x={66} y={32} w={20} n={clue.wire + 1} colour={wireCol(clue.is)} />
        </>
      );
    case "both":
      return (
        <>
          <Key x={28} y={30} label="A" fill={BUTTON_FILL[ctx.buttons.find((b) => b.label === "A")?.colour ?? "RED"]} />
          <text x={48} y={36} textAnchor="middle" fontFamily="Archivo" fontWeight={800} fontSize={18} fill={GOLD}>
            +
          </text>
          <Key x={68} y={30} label="B" fill={BUTTON_FILL[ctx.buttons.find((b) => b.label === "B")?.colour ?? "BLUE"]} />
        </>
      );
  }
}

/** One clue card: the icon, its rule's words as its name, a tick once its actions are made, a step badge on playback. */
export function ClueCard({ clue, text, ctx, done, step, span, broken }: { broken?: boolean; span?: number | undefined; clue: BombClue; text: string; ctx: Ctx; done?: boolean; step?: number | null }) {
  return (
    <div className="bomb-icon-card" style={span ? { gridColumn: `span ${span}` } : undefined} role="img" aria-label={text} title={text} data-bomb-card={clue.kind} data-done={done ? "" : undefined} data-broken={broken ? "" : undefined} data-step={step ?? undefined}>
      <svg viewBox="0 4 96 52" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <ClueIcon clue={clue} ctx={ctx} />
      </svg>
    </div>
  );
}

/** The cards in a grid sized by the space: two columns on a narrow phone, three or four wider. */
export function ClueCards({ cards, ctx, actions, steps, cols, cardH, broken }: { broken?: number | null; cards: { clue: BombClue; text: string }[]; ctx: Ctx; actions: readonly BombAction[]; steps?: Map<number, number>; cols: number; cardH?: number }) {
  // Keep the calculated row count and give each row the full width.
  // Seven clues in three rows read as 3 / 2 / 2, without a lone last card.
  const rows = Math.max(1, Math.ceil(cards.length / cols));
  const short = Math.max(1, Math.floor(cards.length / rows));
  const long = short + 1;
  const leading = (cards.length % rows) * long;
  const tracks = cardH ? short * long : cols;
  return (
    <div
      className="bomb-icon-cards"
      data-bomb-icon-cards=""
      style={{
        gridTemplateColumns: `repeat(${tracks}, minmax(0, 1fr))`,
        ...(cardH ? { ["--bomb-card-h" as string]: `${cardH}px` } : {}),
      }}
    >
      {cards.map(({ clue, text }, i) => (
        <ClueCard
          key={i}
          clue={clue}
          text={text}
          ctx={ctx}
          span={cardH ? (i < leading ? short : long) : undefined}
          done={!steps && bombClueDone(clue, ctx.wires, actions)}
          step={steps?.get(i) ?? null}
          broken={broken === i}
        />
      ))}
    </div>
  );
}

const KEY_CTX: Ctx = {
  wires: ["RED", "BLUE", "WHITE", "YELLOW", "GREEN", "BLACK", "BLUE"],
  buttons: [
    { label: "A", colour: "RED" },
    { label: "B", colour: "BLUE" },
  ],
};

const KEY_ROWS: [BombClue, string, string, boolean?][] = [
  [{ kind: "step", n: 1, a: "w1" }, "Step 1: cut this wire", "The number is the wire’s place on the bomb, counting from the top. Tap the wire to cut it."],
  [{ kind: "before", a: "w0", b: "w6" }, "This one, then that one", "Do the left one before the right one. Other steps can come between."],
  [{ kind: "next", a: "bA", b: "w3" }, "This one, then that one straight after", "Nothing may come between them."],
  [{ kind: "every", colour: "BLUE" }, "Cut every wire of this colour", "The badge says how many there are."],
  [{ kind: "none", colour: "WHITE" }, "Cut no wire of this colour", "Cutting one breaks the clue."],
  [{ kind: "no", a: "w5" }, "Leave this one alone", "Don’t cut this wire, or don’t press this button."],
  [{ kind: "cuts", n: 4 }, "Cut exactly this many wires", "No more, no fewer."],
  [{ kind: "both" }, "Press both buttons", "In whatever order the other clues allow."],
  [{ kind: "move", a: "w3", to: "RIGHT" }, "This cut moves the switch", "It moves the moment you cut the wire. The card shows where it goes."],
  [{ kind: "turn", a: "w0", wire: 4, to: "YELLOW" }, "This cut turns another wire a new colour", "The other wire keeps its number."],
  [{ kind: "whenSwitch", a: "bA", at: "MID" }, "Only while the switch is here", "Do this step before the switch leaves, or after it arrives."],
  [{ kind: "whenWire", a: "w4", wire: 4, is: "YELLOW" }, "Only while the wire is this colour", "Do this step while the wire shows that colour."],
  [{ kind: "step", n: 2, a: "w3" }, "Done", "Every step that clue asks for is made on the bomb.", true],
];

/** The How to play key (the "?" help): every clue icon and what it means. */
export function BombHelpKey(): ReactNode {
  return (
    <section className="bomb-help-key mt-4" data-bomb-help-key="" aria-label="The clue icons">
      <p className="intro-label">The clues</p>
      <p className="bomb-help-lead">Each card is one clue. Do every clue on the bomb, then tap Defuse.</p>
      <ul>
        {KEY_ROWS.map(([clue, title, line, done]) => (
          <li key={title}>
            <ClueCard clue={clue} text={title} ctx={KEY_CTX} done={!!done} />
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

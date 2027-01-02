/**
 * Trio's table from trioRev 2 (the December 2026 looks build): thick cream tiles on green felt, each with one to three
 * enamel marks. Tiles, not cards: no corner number and no suit. The amber outline is the picked mark and nothing else.
 * It draws the table the shared rules decided (lib/duel/trio.ts) and writes nothing.
 */
import { memo, useId, useState, type CSSProperties } from "react";

import { TRIO_NUMBER, TRIO_SHAPE, trioValues } from "@/lib/duel/trio";
import { useMoreContrast } from "@/lib/motion";
import type { LookFinish } from "./useLookFinish";

const SHAPES = ["M9.2 1h13.300l-5.5 7.800h5.800L6.2 23l3.6-9.600H2.600z", "M12 2 23 21.500H1z", "M3 1.500h18v10.800c0 5-4.7 8.3-9 10.2-4.3-1.9-9-5.2-9-10.200z"] as const;
const SHAPE_NAMES = ["bolt", "wedge", "crest"] as const;
const FILL_NAMES = ["solid", "hollow", "striped"] as const;
export const LOOK_COLOUR_NAMES = ["red", "purple", "green"] as const;
const COLOURS = [["#bf2339", "#cf5a62"], ["#6537a5", "#9168b4"], ["#0a7768", "#5aa292"]] as const;

export function trioTileLabel(card: number, easy = false): string {
  const [shape, colour, number, fill] = trioValues(card), n = easy ? 0 : number;
  return `${n + 1} ${LOOK_COLOUR_NAMES[colour]} ${FILL_NAMES[fill]} ${SHAPE_NAMES[shape]}${n ? "s" : ""}`;
}

/** One enamel mark: solid with a sheen low on its right, hollow in a line, striped with four bars inside its line. */
function Mark({ shape, colour, fill, line }: { shape: number; colour: number; fill: number; line: number }) {
  const id = useId().replace(/:/g, ""), d = SHAPES[shape]!, [deep, pale] = COLOURS[colour]!;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        {fill === 0 ? (
          <linearGradient id={`g${id}`} x1=".25" y1=".3" x2=".95" y2=".95">
            <stop offset=".25" stopColor={deep} />
            <stop offset="1" stopColor={pale} />
          </linearGradient>
        ) : fill === 2 ? (
          <clipPath id={`c${id}`}>
            <path d={d} />
          </clipPath>
        ) : null}
      </defs>
      {fill === 2 ? <path clipPath={`url(#c${id})`} d="M0 6.200h24M0 10.200h24M0 14.200h24M0 18.200h24" stroke={deep} strokeWidth="1.7" /> : null}
      <path d={d} fill={fill === 0 ? `url(#g${id})` : "none"} stroke={deep} strokeWidth={line} strokeLinejoin="round" />
    </svg>
  );
}
const Marks = memo(function Marks({ card, easy }: { card: number; easy: boolean }) {
  const [shape, colour, number, fill] = trioValues(card), n = easy ? 1 : number + 1;
  const letters = useMoreContrast();
  return (
    <span className="tr-marks" data-n={n}>
      {/* The phone's Increase Contrast: the colour's first letter, for eyes that read two of the three alike. */}
      {letters ? <b className="tr-letter">{LOOK_COLOUR_NAMES[colour]![0]!.toUpperCase()}</b> : null}
      {Array.from({ length: n }, (_, i) => (
        <Mark key={i} shape={shape} colour={colour} fill={fill} line={n === 1 ? 1.45 : 1.7} />
      ))}
    </span>
  );
});

export type TrioTileState = "picked" | "wrong" | "new";
/** A tile that turns over in the win: `card` is the one that was claimed there, `last` marks the trio that won it. */
export interface TrioTurn {
  card: number;
  last: boolean;
  /** Its place in the wave. */
  k: number;
}

const Back = () => (
  <span className="tr-back">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11.5" fill="#7a3a0c" stroke="#ffd97c" strokeWidth=".8" />
      <path d="M5.5 8.500h4v7.500h-4zM10 7.500h4V15h-4zM14.5 8.500h4v7.500h-4z" fill="#fff3cd" stroke="#fff3cd" strokeWidth=".8" strokeLinejoin="round" />
    </svg>
  </span>
);

function Tile({ card, slot, easy, state, turn, still, onPick }: { card: number; slot: number; easy: boolean; state?: TrioTileState | undefined; turn?: TrioTurn | undefined; still: boolean; onPick?: (() => void) | undefined }) {
  return (
    <button
      type="button"
      className="tr-tile"
      data-trio-card={slot}
      data-state={state}
      data-selected={state === "picked" ? "true" : "false"}
      data-turn={turn ? (turn.last ? "last" : "before") : undefined}
      aria-pressed={state === "picked"}
      aria-label={trioTileLabel(turn ? turn.card : card, easy)}
      style={turn ? ({ "--k": turn.k } as CSSProperties) : undefined}
      onPointerDown={onPick}
      onClick={(e) => e.detail === 0 && onPick?.()}
    >
      {turn ? (
        <>
          <i className="tr-socket" />
          <span className="tr-flip">
            {!still ? [-3, -1, 1, 3].map((z) => <i key={z} className="tr-edge" style={{ "--z": `${z}px` } as CSSProperties} />) : null}
            {!still ? <Back /> : null}
            <span className="tr-face tr-was">
              <Marks card={card} easy={easy} />
            </span>
            <span className="tr-face tr-won">
              <Marks card={turn.card} easy={easy} />
            </span>
          </span>
          <i className="tr-glint" />
        </>
      ) : (
        <span className="tr-face">
          <Marks card={card} easy={easy} />
        </span>
      )}
    </button>
  );
}

export function TrioTable({ table, easy, stateOf, turns, finish, close, still = false, onPick }: {
  table: readonly (number | null)[];
  easy: boolean;
  stateOf?: (slot: number) => TrioTileState | undefined;
  turns?: ReadonlyMap<number, TrioTurn> | undefined;
  finish?: LookFinish | null;
  close?: boolean;
  /** The finish stands settled from the start (reduced motion, or already over). */
  still?: boolean;
  onPick?: ((slot: number) => void) | undefined;
}) {
  return (
    <div className="tr-table" data-trio-table="" data-close={finish?.kind === "loss" && close || undefined} data-slots={table.length} data-ending={finish?.kind} data-still={still || undefined} style={{ "--rows": Math.ceil(table.length / 3) } as CSSProperties}>
      {table.map((card, slot) => {
        const turn = finish?.kind === "win" ? turns?.get(slot) : undefined;
        if (card === null && !turn) return <span key={slot} className="tr-tile" aria-hidden="true" />;
        // A replacement is a new tile, so it drops in by itself.
        return <Tile key={`${slot}:${card}`} slot={slot} card={card ?? turn!.card} easy={easy} state={finish ? undefined : stateOf?.(slot)} turn={turn} still={still} onPick={onPick ? () => onPick(slot) : undefined} />;
      })}
    </div>
  );
}

/** The loss: the round's row of marks rises off the rail where the buttons stood, its found ones alight, and settles back. */
export function TrioRail({ found, goal, extras, still }: { found: number; goal: number; extras: number; still: boolean }) {
  return (
    <div className="tr-rail" data-still={still || undefined} aria-hidden="true">
      <span>
        {Array.from({ length: goal }, (_, i) => (
          <i key={i} data-on={i < found || undefined} style={{ "--k": i } as CSSProperties} />
        ))}
      </span>
      <TrioExtras n={Math.max(0, found - goal)} of={extras} />
    </div>
  );
}
/** One small diamond for each trio past the goal that still scores. */
export function TrioExtras({ n, of }: { n: number; of: number }) {
  return (
    <span className="tr-extras">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} data-on={i < n || undefined} />
      ))}
    </span>
  );
}

/** What kept three tiles from being a trio, in the count's place for the second the table is held. */
export function trioWhyNot(cards: readonly number[], feature: number): string {
  const names = [SHAPE_NAMES, LOOK_COLOUR_NAMES, ["one mark", "two marks", "three marks"], FILL_NAMES][feature]!;
  const v = cards.map((c) => trioValues(c)[feature]!), pair = v.find((x, i) => v.indexOf(x) !== i)!, odd = v.find((x) => x !== pair)!;
  if (feature === TRIO_NUMBER) return `Two have ${names[pair]}, one has ${names[odd]}`;
  return `Two ${names[pair]}${feature === TRIO_SHAPE ? "s" : ""}, one ${names[odd]}`;
}

/** Remembers whether a finish was already over when it was first drawn (reduced motion: its settled picture only). */
export function useStill(finish: LookFinish | null): boolean {
  const [seen, setSeen] = useState<{ of: LookFinish; still: boolean } | null>(null);
  if (finish && seen?.of.kind !== finish.kind) {
    const next = { of: finish, still: finish.progress(performance.now()) >= 1 };
    setSeen(next);
    return next.still;
  }
  return Boolean(finish && seen?.still);
}

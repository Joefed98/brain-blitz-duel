/**
 * Bomb Defusal's clues as icon cards (the Attention redesign, 14 Dec 2026; Joe's gallery, round 3): each rule a bombVersion 3
 * card deals, read from its stored id into what the card draws. Display only: the rules, the deal and the grading are
 * unchanged, so no stamp. A card whose id doesn't parse keeps today's text card (older bombs).
 *
 * Ids: `before:a:b` (a at some point before b), `next:a:b` (a, then b as the very next step), `step:n:a` (step n is a),
 * `every:COLOUR` (cut every wire of that colour), `none:COLOUR` (cut no wire of that colour), `no:a` (never do a),
 * `cuts:n` (cut exactly n wires), `both-buttons` (press A and B). Actions are `w0`…`w9` (a wire, from the top) and
 * `bA` / `bB`.
 */
import { isCut, type BombAction, type BombSwitch, type WireColour } from "./bomb";

export type BombClue =
  | { kind: "before" | "next"; a: BombAction; b: BombAction }
  | { kind: "step"; n: number; a: BombAction }
  | { kind: "every" | "none"; colour: WireColour }
  | { kind: "no"; a: BombAction }
  | { kind: "cuts"; n: number }
  | { kind: "both" }
  // bombVersion 4 (attentionPlay/bombDefusal.ts): a cut's change to the panel (`move:w3:RIGHT`, `turn:w1:4:BLUE`), and an
  // action that needs the panel a certain way when it is done (`when:bA:MID`, `whenwire:w2:4:BLUE`).
  | { kind: "move"; a: BombAction; to: BombSwitch }
  | { kind: "turn"; a: BombAction; wire: number; to: WireColour }
  | { kind: "whenSwitch"; a: BombAction; at: BombSwitch }
  | { kind: "whenWire"; a: BombAction; wire: number; is: WireColour };

const ACTION = /^(?:w[0-9]|b[AB])$/;
const SWITCHES = new Set(["LEFT", "MID", "RIGHT"]);
const COLOURS = new Set(["RED", "BLUE", "GREEN", "YELLOW", "WHITE", "BLACK"]);

export function parseBombClue(id: string): BombClue | null {
  const parts = String(id ?? "").split(":");
  const [kind, x, y, z] = parts;
  if (kind === "both-buttons" && parts.length === 1) return { kind: "both" };
  if ((kind === "before" || kind === "next") && x && y && ACTION.test(x) && ACTION.test(y)) return { kind, a: x, b: y };
  if (kind === "step" && x && y && /^[1-9]$/.test(x) && ACTION.test(y)) return { kind, n: Number(x), a: y };
  if ((kind === "every" || kind === "none") && x && COLOURS.has(x)) return { kind, colour: x as WireColour };
  if (kind === "no" && x && ACTION.test(x)) return { kind, a: x };
  if ((kind === "move" || kind === "when") && x && y && ACTION.test(x) && SWITCHES.has(y)) return kind === "move" ? { kind, a: x, to: y as BombSwitch } : { kind: "whenSwitch", a: x, at: y as BombSwitch };
  if ((kind === "turn" || kind === "whenwire") && x && y && z && ACTION.test(x) && /^[0-9]$/.test(y) && COLOURS.has(z)) {
    return kind === "turn" ? { kind, a: x, wire: Number(y), to: z as WireColour } : { kind: "whenWire", a: x, wire: Number(y), is: z as WireColour };
  }
  if (kind === "cuts" && x && /^[0-9]$/.test(x)) return { kind, n: Number(x) };
  return null;
}

/** Every rule's card, or null when any rule doesn't parse (the stage then keeps today's text card). */
export function bombClueCards(rules: readonly { id: string; text: string }[]): { clue: BombClue; text: string }[] | null {
  const out: { clue: BombClue; text: string }[] = [];
  for (const rule of rules) {
    const clue = parseBombClue(rule.id);
    if (!clue) return null;
    out.push({ clue, text: rule.text });
  }
  return out;
}

/** The actions a clue asks for (none for a "don't" clue), for marking a card done once they are made. */
export function bombClueActs(clue: BombClue, wires: readonly WireColour[]): BombAction[] {
  switch (clue.kind) {
    case "before":
    case "next":
      return [clue.a, clue.b];
    case "step":
    case "whenSwitch":
    case "whenWire":
      return [clue.a];
    case "every":
      return wires.map((c, i) => (c === clue.colour ? `w${i}` : "")).filter(Boolean);
    case "both":
      return ["bA", "bB"];
    default:
      return [];
  }
}

/** A card is done once every action it asks for is made (a "don't" card, or a count, is never marked). */
export function bombClueDone(clue: BombClue, wires: readonly WireColour[], actions: readonly BombAction[]): boolean {
  if (clue.kind === "cuts") return actions.filter(isCut).length === clue.n;
  const acts = bombClueActs(clue, wires);
  return acts.length > 0 && acts.every((a) => actions.includes(a));
}

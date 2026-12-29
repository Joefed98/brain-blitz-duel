/**
 * Bomb Defusal `bombVersion 4`'s deal (attentionPlay/bombDefusal.ts): the plan first, then the cuts that change the
 * panel along it, the actions that need it a certain way, and plain clues true of the plan until one order is left.
 * Kept only when exactly one order fits every card on the changing panel, every clue is needed, and taking any one
 * change off the panel would no longer leave just that order (so each change has to be reckoned with). Every order is
 * enumerated (60,480 at most). Seeded by the room like every deal. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
import { BOMB_SWITCH_POSITIONS, WIRE_COLOURS, encodeBombActions, encodeBombConstraints, isCut, type BombAction, type BombConstraint, type BombSwitch, type WireColour } from "../bomb";
import { bombActionsOf, bombFamilyCap, bombSequences, levelClueCandidates, type Clue } from "../bombLevels.server";
import { parseBombClue, type BombClue } from "../bombClues";
import { pick, randomBelow, shuffled } from "../random";
import type { BombPuzzleData } from "../types";
import { BOMB_PLAY_LEVELS, BOMB_RESTORE_MS, BOMB_VERSION_PLAY, bombPanelOf, bombPlayText, bombSolutions, type BombPlayLevel } from "./bombDefusal";

const pickOther = <T,>(from: readonly T[], not: T): T => pick(from.filter((x) => x !== not));

/** Trial: at most this many clues that give a step away ("Step 3: …"). */
const STEP_CLUES_MAX = 2;

interface Card {
  id: string;
  text: string;
}
const cardOf = (id: string): Card => ({ id, text: bombPlayText(parseBombClue(id)!) });
const clueOf = (c: Card) => parseBombClue(c.id)!;

/** The cuts that change the panel along the plan, or null when the plan has no room for them. */
function changesOn(plan: readonly BombAction[], wires: readonly WireColour[], start: BombSwitch, l: BombPlayLevel): Card[] | null {
  const cuts = plan.filter(isCut);
  // Never the last step: a change nothing comes after changes nothing.
  const causes = shuffled(cuts.filter((a) => a !== plan[plan.length - 1]));
  if (causes.length < l.switchMoves + l.wireTurns) return null;
  const movers = causes.slice(0, l.switchMoves).sort((a, b) => plan.indexOf(a) - plan.indexOf(b));
  const out: Card[] = [];
  let at = start;
  for (const a of movers) {
    at = pickOther(BOMB_SWITCH_POSITIONS, at);
    out.push(cardOf(`move:${a}:${at}`));
  }
  for (const a of causes.slice(l.switchMoves, l.switchMoves + l.wireTurns)) {
    const target = pick(cuts.filter((b) => !causes.slice(0, l.switchMoves + l.wireTurns).includes(b)));
    if (!target) return null;
    const wire = Number(target.slice(1));
    out.push(cardOf(`turn:${a}:${wire}:${pickOther(WIRE_COLOURS, wires[wire]!)}`));
  }
  return out;
}

/** The actions that need the panel a certain way, true of the plan and not always true along it. */
function needsOn(plan: readonly BombAction[], wires: WireColour[], start: BombSwitch, changes: readonly Card[], l: BombPlayLevel): Card[] | null {
  const clues = changes.map(clueOf);
  const at = (i: number) => bombPanelOf({ wires, switchPosition: start }, clues, plan.slice(0, i));
  const moves = clues.flatMap((c) => (c.kind === "move" ? [plan.indexOf(c.a)] : [])).sort((a, b) => a - b);
  const out: Card[] = [];
  const free = shuffled(plan.map((_, i) => i).filter((i) => !moves.includes(i)));
  const taken = new Set<number>();
  for (let k = 0; k < l.switchNeeds; k++) {
    const spot = free.find((i) => {
      if (taken.has(i)) return false;
      const here = at(i).switchPosition;
      if (l.between && k === 0) return i > moves[0]! && i < moves[1]! && here !== start && here !== at(plan.length).switchPosition;
      if (l.adjacent) return moves.some((m) => Math.abs(m - i) === 1);
      return true;
    });
    if (spot === undefined) return null;
    taken.add(spot);
    out.push(cardOf(`when:${plan[spot]}:${at(spot).switchPosition}`));
  }
  const turns = clues.filter((c): c is Extract<BombClue, { kind: "turn" }> => c.kind === "turn").slice(0, l.wireNeeds);
  for (const t of turns) out.push(cardOf(`whenwire:w${t.wire}:${t.wire}:${at(plan.indexOf(`w${t.wire}`)).wires[t.wire]}`));
  return out;
}

/** The orders (offsets into the packed list) that meet the panel needs. */
function ordersMeeting(wires: WireColour[], start: BombSwitch, clues: readonly BombClue[], actions: readonly BombAction[], steps: number): Uint32Array {
  const { bytes, count } = bombSequences(actions.length, steps);
  const POS = BOMB_SWITCH_POSITIONS;
  const n = actions.length;
  // Small tables by action: where it moves the switch, which wire it turns, and what it needs.
  const moves = new Int8Array(n).fill(-1);
  const turns = new Int8Array(n).fill(-1);
  const turned = new Map<number, WireColour>();
  const needs: { act: number; at: number; wire: number; is: WireColour | null }[] = [];
  for (const c of clues) {
    if (c.kind === "move") moves[actions.indexOf(c.a)] = POS.indexOf(c.to);
    if (c.kind === "turn") {
      turns[actions.indexOf(c.a)] = c.wire;
      turned.set(c.wire, c.to);
    }
    if (c.kind === "whenSwitch") needs.push({ act: actions.indexOf(c.a), at: POS.indexOf(c.at), wire: -1, is: null });
    if (c.kind === "whenWire") needs.push({ act: actions.indexOf(c.a), at: -1, wire: c.wire, is: c.is });
  }
  const kept = new Uint32Array(count);
  let k = 0;
  for (let i = 0; i < count; i++) {
    const o = i * steps;
    let ok = true;
    for (const need of needs) {
      let sw = POS.indexOf(start);
      let colour: WireColour | null = need.wire >= 0 ? wires[need.wire]! : null;
      let met = false;
      for (let s = 0; s < steps; s++) {
        const a = bytes[o + s]!;
        if (a === need.act) {
          met = need.is === null ? sw === need.at : colour === need.is;
          break;
        }
        if (moves[a]! >= 0) sw = moves[a]!;
        if (need.wire >= 0 && turns[a] === need.wire) colour = turned.get(need.wire)!;
      }
      if (!met) {
        ok = false;
        break;
      }
    }
    if (ok) kept[k++] = o;
  }
  return kept.slice(0, k);
}

function tryCard(l: BombPlayLevel): BombPuzzleData | null {
  const actions = bombActionsOf(l.wires);
  const { bytes } = bombSequences(actions.length, l.steps);
  const wires = Array.from({ length: l.wires }, () => pick(WIRE_COLOURS));
  const start = pick(BOMB_SWITCH_POSITIONS);
  const plan = shuffled(actions).slice(0, l.steps);
  const changes = changesOn(plan, wires, start, l);
  const needs = changes && needsOn(plan, wires, start, changes, l);
  if (!changes || !needs) return null;
  const planIdx = plan.map((a) => actions.indexOf(a));
  // A wire that turns a new colour would make "every blue wire" two different clues, so Expert's cards name wires only.
  const pool = shuffled(levelClueCandidates(wires, l.steps).filter((c) => c.holds(planIdx) && !(l.wireTurns && /^(?:every|none):/.test(c.id))));
  const cap = { ...bombFamilyCap({ wires: l.wires, steps: l.steps, clues: l.clues, timeLimitMs: l.timeLimitMs }), step: STEP_CLUES_MAX };
  const fits = (chosen: Clue[], c: Clue) =>
    !chosen.includes(c) && chosen.filter((x) => x.family === c.family).length < cap[c.family] && !(c.pair && chosen.some((x) => x.pair === c.pair));
  let left = ordersMeeting(wires, start, [...changes, ...needs].map(clueOf), actions, l.steps);
  const chosen: Clue[] = [];
  while (left.length > 1) {
    if (chosen.length > l.clues[1] + 2) return null;
    const options = pool
      .filter((c) => fits(chosen, c))
      .slice(0, 28)
      .map((c) => ({ c, n: left.reduce((n, o) => n + (c.test(bytes, o) ? 1 : 0), 0) }))
      .filter((x) => x.n < left.length)
      .sort((a, b) => a.n - b.n);
    if (!options.length) return null;
    const { c } = options[randomBelow(Math.min(5, options.length))]!;
    chosen.push(c);
    left = left.filter((o) => c.test(bytes, o));
  }
  const panel = { wires, switchPosition: start, stepCount: l.steps };
  const count = (cards: readonly Card[]) => bombSolutions(panel, cards.map(clueOf), 2).length;
  let kept: Card[] = chosen.map(({ id, text }) => ({ id, text }));
  for (const drop of shuffled(kept)) {
    const rest = kept.filter((c) => c !== drop);
    if (count([...changes, ...needs, ...rest]) === 1) kept = rest;
  }
  const clues = [...needs, ...kept];
  if (clues.length < l.clues[0] || clues.length > l.clues[1]) return null;
  const all = [...changes, ...clues];
  const answers = bombSolutions(panel, all.map(clueOf), 2);
  if (answers.length !== 1 || encodeBombActions(answers[0]!) !== encodeBombActions(plan)) return null;
  // Every clue needed, the panel ones included, and every change felt.
  if (clues.some((drop) => count(all.filter((c) => c !== drop)) < 2)) return null;
  if (changes.some((drop) => { const s = bombSolutions(panel, all.filter((c) => c !== drop).map(clueOf), 2); return s.length === 1 && encodeBombActions(s[0]!) === encodeBombActions(plan); })) return null;
  const constraints: BombConstraint[] = plan.slice(0, -1).map((a, i) => ({ kind: "before", a, b: plan[i + 1]! }));
  return {
    type: "bomb",
    wires,
    buttons: [
      { label: "A", colour: pick(WIRE_COLOURS) },
      { label: "B", colour: pick(WIRE_COLOURS) },
    ],
    light: randomBelow(2) === 1,
    serial: Array.from({ length: 3 }, () => randomBelow(10)).join(""),
    switchPosition: start,
    rules: [...changes, ...shuffled(clues)],
    stepCount: l.steps,
    bombVersion: BOMB_VERSION_PLAY,
    timeLimitMs: l.timeLimitMs,
    play: { fullByS: l.fullByS, restoreMs: BOMB_RESTORE_MS, ...(l.checks ? { checks: 1 as const } : {}) },
    required: encodeBombActions(plan),
    constraints: encodeBombConstraints(constraints),
    sequence: encodeBombActions(plan),
  };
}

export function dealBombPlay(p: BombPuzzleData, level: Level): BombPuzzleData {
  for (let attempt = 0; attempt < 4_000; attempt++) {
    const dealt = tryCard(BOMB_PLAY_LEVELS[level]);
    if (!dealt) continue;
    const { bombInstant: _instant, ...rest } = p;
    return { ...rest, ...dealt };
  }
  throw new Error("Bomb Defusal could not build a changing panel");
}

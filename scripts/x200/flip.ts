/**
 * Roofbound's room proof for the arcade rule: the n-th room deal is the server's own generator (generateFlip) under a fixed
 * seed, so its stamp and its proved course are the live ones; the five input styles are the skill-band bot's; `schedule`
 * lists every seeded item of the course.
 * Changed 24 Dec 2026 (Joe's standing rule): rooms deal flipRev 16, the cave of forty gates (docs/gameplay/games/flip.md;
 * flipRev 13 before it), so the room proof follows the live deal: each gate (place, kind, hazards, open face, gold landing)
 * and each surface patch, and the counts of gates and gold landings every player is offered.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { flipGameFor } from "../../src/lib/arcade/flip";
import { CV, FLIP_REV_CAVE, type CaveState } from "../../src/lib/arcade/flipCave";
import { generateFlip } from "../../src/lib/duel/arcade.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { bot, randomBot } from "../arcade-skill-bands/bots/flip";
import { roomSeed } from "../arcade-skill-bands/games";
import { Human } from "../arcade-skill-bands/human";
import type { X200Room } from "./room";

export const x200Room: X200Room = {
  type: "flip",
  rev: FLIP_REV_CAVE,
  deals: 6,
  deal(n) {
    const puzzle = withSeededRandom(roomSeed(n), () => generateFlip());
    if (puzzle.flipRev !== FLIP_REV_CAVE) throw new Error(`rooms deal flipRev ${puzzle.flipRev}, not ${FLIP_REV_CAVE}`);
    return { seed: puzzle.seed, game: flipGameFor(puzzle.flipRev) };
  },
  play(deal, style) {
    if (style === "idle") return { events: [] };
    const human = new Human("flip", deal.seed, style === "random" ? "weak" : style);
    const out = (style === "random" ? randomBot : bot)({ game: deal.game, seed: deal.seed, rev: FLIP_REV_CAVE, human });
    return { events: out.events ?? [] };
  },
  schedule(state: CaveState) {
    const out: Record<string, unknown> = {};
    state.cave.gates.forEach((gate, i) => (out[`gate:${i}`] = [gate.at, gate.until, gate.kind, gate.entry, gate.haz, gate.gold]));
    state.cave.patches.forEach((patch, i) => (out[`patch:${i}`] = [patch.w, patch.a, patch.b, patch.k]));
    return out;
  },
  opportunities: (state: CaveState) => ({
    gates: state.cave.gates.length,
    gateTotal: CV.gates,
    golds: state.cave.gates.filter((gate) => gate.gold).length,
    goldTotal: CV.choices,
    patches: state.cave.patches.length,
  }),
};

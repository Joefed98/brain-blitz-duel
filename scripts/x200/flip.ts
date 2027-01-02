/**
 * Roofbound's room proof for the arcade rule: the n-th room deal is the server's own generator (generateFlip) under a fixed
 * seed, so its stamp and its proved course are the live ones; the five input styles are the skill-band bot's; `schedule`
 * lists every seeded item of the course.
 * Changed 27 Dec 2026 (Joe's standing rule): rooms deal flipRev 17, the cave of forty gates with paired gates
 * (docs/gameplay/games/flip.md; flipRev 16 before it), so the room proof follows the live deal: each gate (place, kind, hazards, open face, gold
 * landing) and each surface patch, and the counts of gates and gold landings every player is offered. A gate tied to a gold
 * landing is dealt both ways, as it stands and turned, and which one a player meets is their own doing: each way is listed
 * under its own name, so the way a run turned must be the very one every run was dealt.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { withDealOptions } from "../../src/lib/duel/dealEra";
import { flipGameFor } from "../../src/lib/arcade/flip";
import { CV, CVP, FLIP_REV_PAIRS, GATE_TURNED, type CaveGate, type CaveState } from "../../src/lib/arcade/flipCave";
import { generateFlip } from "../../src/lib/duel/arcade.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { bot, randomBot } from "../arcade-skill-bands/bots/flip";
import { roomSeed } from "../arcade-skill-bands/games";
import { Human } from "../arcade-skill-bands/human";
import type { X200Room } from "./room";

const gateItem = (gate: CaveGate) => [gate.at, gate.until, gate.kind, gate.entry, gate.haz, gate.gold];

export const x200Room: X200Room = {
  type: "flip",
  rev: FLIP_REV_PAIRS,
  deals: 6,
  deal(n) {
    const puzzle = withSeededRandom(roomSeed(n), () => withDealOptions({ pins: ["actionPreFeel"] }, () => generateFlip()));
    if (puzzle.flipRev !== FLIP_REV_PAIRS) throw new Error(`rooms deal flipRev ${puzzle.flipRev}, not ${FLIP_REV_PAIRS}`);
    return { seed: puzzle.seed, game: flipGameFor(puzzle.flipRev) };
  },
  play(deal, style) {
    if (style === "idle") return { events: [] };
    const human = new Human("flip", deal.seed, style === "random" ? "weak" : style);
    const out = (style === "random" ? randomBot : bot)({ game: deal.game, seed: deal.seed, rev: FLIP_REV_PAIRS, human });
    return { events: out.events ?? [] };
  },
  schedule(state: CaveState) {
    const out: Record<string, unknown> = {};
    state.cave.gates.forEach((gate, i) => {
      out[gate.kind === GATE_TURNED ? `gate:${i}:turned` : `gate:${i}`] = gateItem(gate);
      if (gate.turned) out[`gate:${i}:turned`] = gateItem(gate.turned);
    });
    state.cave.patches.forEach((patch, i) => (out[`patch:${i}`] = [patch.w, patch.a, patch.b, patch.k]));
    return out;
  },
  opportunities: (state: CaveState) => ({
    gates: state.cave.gates.length,
    gateTotal: CV.gates,
    golds: state.cave.gates.filter((gate) => gate.gold || gate.turned?.gold).length,
    goldTotal: CVP.golds,
    patches: state.cave.patches.length,
  }),
};

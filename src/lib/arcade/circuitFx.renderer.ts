/**
 * Circuit Duel's success events (Joulz, 18 Dec 2026; presentation only). The game's own renderer already draws its
 * juice (+1 per fresh tile, the streak, BURNT OUT) and its finishes, so this spec is not drawn over the world: it names
 * the counters the shared layer reads (replay moments, the arcade worlds registry). Read only: nothing here writes to
 * the sim.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import type { CtState } from "./circuit";
import { CT_WORLD_H, CT_WORLD_W } from "./circuit.renderer";

export const CIRCUIT_FX: ArcadeFxSpec<CtState> = {
  game: "circuit",
  world: "space",
  width: CT_WORLD_W,
  height: CT_WORLD_H,
  shake: false,
  edgeGlow: false,
  events: [
    { kind: "pop", count: (s) => s.fresh, label: () => "+1" },
    { kind: "streak", count: (s) => s.best, every: 10, label: (_s, n) => `×${n}` },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "STILL LIVE" },
  ],
  misses: [{ count: (s) => s.burns }],
};

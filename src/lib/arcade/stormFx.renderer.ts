/**
 * The Storm's success events (Joulz, 18 Dec 2026; presentation only). The game's own renderer already draws its juice
 * words (CLOSE +4, +2 GOLD, HIT) and its finishes, so this spec is not drawn over the world: it names the counters the
 * shared layer reads (replay moments, the arcade worlds registry). Read only: nothing here writes to the sim.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import { STORM_H, STORM_W, type StormState } from "./storm";

const spark = (s: StormState) => ({ x: s.px / 256, y: s.py / 256 });

export const STORM_FX: ArcadeFxSpec<StormState> = {
  game: "storm",
  world: "space",
  width: STORM_W,
  height: STORM_H,
  shake: false,
  edgeGlow: false,
  events: [
    { kind: "pop", count: (s) => s.closes, at: spark, label: () => "CLOSE +4" },
    { kind: "pop", count: (s) => s.cells, at: spark, label: () => "+2 GOLD" },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), at: spark, label: () => "STORM OUTLASTED" },
  ],
  misses: [{ count: (s) => s.hits, at: spark }],
};

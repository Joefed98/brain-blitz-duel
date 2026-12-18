/**
 * Charge & Bank's success events (Joulz, 18 Dec 2026; presentation only). The game's own renderer already draws its
 * juice (the banked figure, CLUTCH, WIPED) and its finishes, so this spec is not drawn over the world: it names the
 * counters the shared layer reads (replay moments, the arcade worlds registry). Read only: nothing here writes to the
 * sim.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import type { CbState } from "./chargebank";
import { CB_WORLD_H, CB_WORLD_W } from "./chargebank.renderer";

export const CHARGEBANK_FX: ArcadeFxSpec<CbState> = {
  game: "chargebank",
  world: "space",
  width: CB_WORLD_W,
  height: CB_WORLD_H,
  shake: false,
  edgeGlow: false,
  events: [
    { kind: "pop", count: (s) => s.deposits, label: () => "BANKED" },
    { kind: "combo", count: (s) => s.clutches, label: () => "CLUTCH" },
    { kind: "final", count: (s) => (s.ended !== 0 && s.wipes === 0 && s.banked > 0 ? 1 : 0), label: () => "RUN BANKED" },
  ],
  misses: [{ count: (s) => s.wipes }],
};

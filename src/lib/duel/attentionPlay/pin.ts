/**
 * The Attention gameplay build (22 Dec 2026, docs/gameplay/games/): the seven Attention games' agreed rules, each on the
 * next number of its own stamp. One file a game in this folder holds its rules and every number for Joe's tuning; the
 * deal is deal.server.ts. The numbers a round is graded on are copied into the stored puzzle (`play`), so a later retune
 * never moves a stored round. Checks written for the stamps before pin new deals to them. Shared, pure.
 */
import { dealPinned, setDealPin } from "../dealEra";

/** Checks written for the stamps before the Attention gameplay build deal them; returns the previous setting. */
export function pinPreAttentionPlay(on: boolean): boolean {
  return setDealPin("preAttentionPlay", on);
}

/** True when new puzzles carry the build's stamps (no era before it is pinned): the help and intro texts read it. */
export function attentionPlayDealt(): boolean {
  return !dealPinned("preAttentionPlay") && !dealPinned("preAttentionRedesign") && !dealPinned("preAttentionOverhaul");
}

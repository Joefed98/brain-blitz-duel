/**
 * "Game changes, Arcade B" (26 Dec 2026, the outside review of every game): the new stamps of Curl Champ (curlRev 8),
 * Downhill (downhillRev 4), Home Run (homerunRev 10), Rainbow Bridge (inkRev 20) and Mahjong Solitaire (mahjongRev 7).
 * Each game's proof has the same shape as the agreed gameplay's (scripts/sports-gameplay/proof.ts): arcade-b-check.ts
 * proves it, `sports-gameplay-deal.ts <type> --set=arcade-b` builds its deal and `sports-gameplay-replay-run.ts <type>
 * --set=arcade-b` stores its replay run.
 */
import type { GameplayProof } from "../sports-gameplay/proof";

export async function arcadeBProofFor(type: string): Promise<GameplayProof> {
  return ((await import(`./${type}.ts`)) as { proof: GameplayProof }).proof;
}

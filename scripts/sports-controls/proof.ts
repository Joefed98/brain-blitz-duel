/**
 * The natural-controls stamps of four Arcade · Sports games (23 Dec 2026, docs/gameplay/README.md): Downhill downhillRev 3,
 * Swish binRev 12, Top Bins freekickRev 10 and Curl Champ curlRev 7. Each game's proof has the same shape as its
 * agreed-gameplay one (scripts/sports-gameplay/proof.ts); sports-controls-check.ts proves it and
 * `sports-gameplay-deal.ts <type> --set=controls` builds its deal.
 */
import type { GameplayProof } from "../sports-gameplay/proof";

export async function controlsProofFor(type: string): Promise<GameplayProof> {
  return ((await import(`./${type}.ts`)) as { proof: GameplayProof }).proof;
}

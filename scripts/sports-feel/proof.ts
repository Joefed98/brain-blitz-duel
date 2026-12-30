/**
 * "Sports feel" (30 Dec 2026, Joe's phone notes): the new stamps of Flightpath (bullRev 12), Top Bins (freekickRev 11),
 * Curl Champ (curlRev 9) and Ringer (alleyRollRev 5). Each game's proof has the same shape as the agreed gameplay's
 * (scripts/sports-gameplay/proof.ts): sports-feel-check.ts proves it, `sports-gameplay-deal.ts <type> --set=feel` builds
 * its deal and `sports-gameplay-replay-run.ts <type> --set=feel` stores its replay run.
 */
import type { GameplayProof } from "../sports-gameplay/proof";

export async function feelProofFor(type: string): Promise<GameplayProof> {
  return ((await import(`./${type}.ts`)) as { proof: GameplayProof }).proof;
}

/** Every game's dealt version (its signature, src/lib/duel/dealSignature.ts): what an average of its scores is kept under. */
import { PRACTICE_STAMPS } from "@/lib/duel/practiceStamps.data";

export const GAME_VERSIONS: Readonly<Record<string, string>> = PRACTICE_STAMPS;

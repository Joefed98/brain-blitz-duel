/**
 * The stand-in `puzzleDef` returns for a TV party game's id (lib/party/catalogue.ts), as a deleted game has one: its name, its
 * rules for the round's intro, and no board. It is played on the live screens alone (components/party/).
 */
import { PartyStill } from "@/components/party/PartyStill";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { PARTY_GAMES, partyKey, type PartyType } from "@/lib/party/catalogue";
import { PARTY_WORDS } from "@/lib/party/words";
import type { PuzzleDefinition } from "./types";

export function partyGameDefinition(type: PartyType): PuzzleDefinition {
  const { name, seconds } = PARTY_GAMES[type];
  const { goal, how, score } = PARTY_WORDS[partyKey(type)]!;
  return {
    key: type as unknown as PuzzleType,
    name,
    category: "arcade",
    timeLimitMs: seconds * 1000,
    generate: (): PuzzleData => {
      throw new Error(`${name} is dealt by the room (lib/party/deal.server.ts)`);
    },
    check: () => false,
    roundSummary: (result) => ({ summary: `${result.score ?? 0} points`, detail: [] }),
    correctAnswer: () => null,
    showTimer: false,
    retired: true,
    instructions: { goal, how: how as PuzzleInstructions["how"], score },
    IntroExample: () => <PartyStill type={type} />,
    Stage: () => <PartyStill type={type} />,
    Reveal: () => null,
  };
}

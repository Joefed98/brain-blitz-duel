/** The browser behind live-party-screen-check and the whole-room sheets, over live-rally-bench.ts. Not a check. */
import type { Browser } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { PartyScene } from "./live-party-harness";
import { openLive, startBench, type OpenLive } from "./live-rally-bench";

export const startParty = () => startBench("live-party-harness.tsx");
export const PARTY_TYPES = { commonground: "commonparty@1", trio: "trioparty@1" } as const;
export type PartyType = keyof typeof PARTY_TYPES;

/** Sixteen people, the longest name a room takes among them. */
export const PEOPLE = ["Priya", "Marlowe", "AlexandriaRiver1", "Sam", "Jo", "Wilhelmina", "Theo", "Aoife", "Big Dave", "Kofi", "Ines", "Mohammed", "Zed", "Charlotte", "Ravi", "Nan"] as const;
const FACES = ["captain-joulz", "flightpath"] as const;
const look = (i: number) => ({ avatarId: FACES[i % 2], colour: (i * 5 + 7) % 32, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" });
export const partyCards = (n: number): object => ({ cards: Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i + 1}`, { card: look(i), playerNumber: 40 + i, tier: null }])), hiddenOutside: [] });
/** The same by slot, as the TV has them. */
export const tvCards = (n: number): object => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { card: look(i), playerNumber: 40 + i, tier: null }]));

/** The app's own puzzle dealt live to a room, as a phone gets it. */
export const partyPuzzle = (type: PartyType, seed: number): PuzzleData => {
  const plain = withSeededRandom(seed, () => generatePuzzle(type as never, { bankSeed: seed })) as PuzzleData;
  const key = PARTY_TYPES[type];
  return splitPuzzle(dealOneLive(plain, [[key], [key], [key]], { field: true, crowd: true, stages: [key] })).pub as unknown as PuzzleData;
};
export function openParty(browser: Browser, origin: string, scene: PartyScene, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, opts: Omit<OpenLive, "puzzle" | "room"> = {}) {
  const live = partyPuzzle(scene.type, scene.seed);
  return openLive(browser, origin, "__party", { ...scene, seed: (live as unknown as { seed: number }).seed } as never, live, size, { ...opts, room: { names: PEOPLE.slice(0, scene.players), cards: partyCards(scene.players) } });
}

/** Every player kit, by puzzle type (scripts/puzzle-fairness/kit.ts). */
import type { PuzzleType } from "../../src/lib/duel/types";
import type { PuzzleKit } from "./kit";
import { KITS_WORD } from "./kits-word";
import { KITS_NUMBER } from "./kits-number";
import { KITS_SPEED } from "./kits-speed";
import { KITS_PATTERN } from "./kits-pattern";
import { KITS_LOGIC } from "./kits-logic";
import { KITS_ENGINE } from "./kits-engine";
import { fencesKit } from "./kits-fences";
import { fillominoKit } from "./kits-fillomino";
import { bridgesKit } from "./kits-bridges";
import { kakuroKit } from "./kits-kakuro";
import { codebreakerKit } from "./kits-codebreaker";
import { blueprintKit } from "./kits-blueprint";
import { untangleKit } from "./kits-untangle";
import { balltrackKit, cupsKit } from "./kits-comebacks";

export const KITS: Partial<Record<PuzzleType, PuzzleKit>> = Object.fromEntries(
  [...KITS_WORD, ...KITS_NUMBER, ...KITS_SPEED, ...KITS_PATTERN, ...KITS_LOGIC, ...KITS_ENGINE, fencesKit, fillominoKit, bridgesKit, kakuroKit, codebreakerKit, blueprintKit, untangleKit, balltrackKit, cupsKit].map((k) => [k.type, k]),
);

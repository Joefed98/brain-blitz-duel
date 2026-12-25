import type { Scene } from "./engine";
import { PREPARE } from "./s-prepare";
import { ROUNDS_SCENES } from "./s-rounds";
import { RESULT_SCENES } from "./s-results";
import { RATED_SCENES } from "./s-rated";
import { R2 } from "./r2";
export const SCENES: Scene[] = [
  ...ROUNDS_SCENES,
  ...PREPARE,
  ...RESULT_SCENES,
  ...RATED_SCENES,
  ...R2,
];

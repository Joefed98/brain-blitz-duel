import { proof as race } from "../../downhill-race/proof";
import { fromGameplay } from "../gameplay";
import type { Proof } from "../proof";

export const proof: Proof = { ...fromGameplay(race, 5), pin: "downhillPreLevels", legacy: "race-levels-legacy-downhill.json.gz" };

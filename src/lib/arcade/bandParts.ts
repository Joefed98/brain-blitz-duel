/**
 * The arcade score bands for the server, the reveal and the checks: the table (bandTable.ts), handed to the signature beat
 * as it loads. The table sits in its own file so the phone build can give a playing game its own row (splitShared.ts).
 */
import { setBandSpecs } from "./bandSpecsRef";
import { BAND_SPECS } from "./bandTable";

export { BAND_SPECS, BAND_STAMPS, puzzleUsesBands, type BandSpec } from "./bandTable";

// The signature beat reads the table through bandSpecsRef.ts (speed fix F1); fx/arcade.ts also sets it explicitly.
setBandSpecs(BAND_SPECS);

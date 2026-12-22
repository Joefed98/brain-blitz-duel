/**
 * Pinball pinRev 12 (22 Dec 2026, docs/arcade-standard/pinball.md "pinRev 12"): the taller table's figures. Every one is
 * a TRIAL value, chosen in code and proved to deal and to reach 200, not yet played on a phone.
 *
 * pinRev 4 to 11's table is 390 x 820 with its top 40 px empty (under the objective chips) and 46 px empty below the
 * flippers, and a 390 x 844 phone squeezes it into 776 px. pinRev 12's world is that phone's play box, drawn there at
 * its own size: the arch goes to the top edge, the flippers to the bottom one and the chips onto the table, so the
 * playfield is longer although the world is not. The groups keep their own shapes; the shifts below (world px, negative
 * is up) move each one whole, and the difference between the middle's and the lower's is the length added between the
 * slingshots and the drops and bumpers. No physics number, radius, width or x position changes.
 *
 * A launch's path depends on its power alone, so a few px decide whether its first fall can be answered. The shifts were
 * picked from about 800 sets by how many launches can be, on Hard and Expert, then by how many seeds the proof's player
 * takes to 200 there (all of 8 and of 16; a set a few px away managed none of 16). Moving one means proving the deal again.
 */

/** Trial: the world's height, the play box on a 390 x 844 phone (844 less the 52 px header and the 16 px bottom strip). */
export const P12_WORLD_H = 776;
/** Trial: the arch, the J-O-U-L-Z lanes, the gate, the rail, the lock and the waiting ball (so a launch climbs as far as it did). */
export const P12_TOP_SHIFT = -30;
/** Trial: the bumpers, the jackpot target and the drops. */
export const P12_MIDDLE_SHIFT = -72;
/** Trial: the ramp mouths, their posts, the orbit wall's top and the right ramp's exit into the orbit. */
export const P12_RAMP_SHIFT = -60;
/** Trial: the spinner in the left orbit. */
export const P12_SPINNER_SHIFT = -60;
/** Trial: the slingshots, the guides, the orbit wall's foot and the flippers. */
export const P12_LOWER_SHIFT = -12;

/** Trial: the eight objective inserts, two rows of four in the open field between the drops and the slingshots (the first column's centre, the rows' centres, the pitch and one insert's size). */
export const P12_INSERTS = { x: 91, y: [442, 484], pitch: 66, w: 62, h: 34 } as const;

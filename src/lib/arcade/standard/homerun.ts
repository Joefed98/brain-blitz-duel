/**
 * The arcade scoring standard for `homerun` (arcadeStandard.ts; docs/arcade-standard/homerun.md): the dealt spec
 * (homerunRev 3, the same parts as rev 1 and 2, the core full at 460 ft a pitch) and the parts, re-exported from the
 * sim. `parts` returns null for a state that is on none of homerunRev 1, 2 and 3.
 */
// Comebacks build 2 (18 Dec 2026): the dealt spec is homerunRev 7's (runs 100 full at 10, home runs 30, gap hits 30,
// balls taken 20, perfect hits 20); rev 1–6's specs stay in the sim.
// homerunRev 8 (22 Dec 2026, the agreed gameplay decisions): runs 150 and hits or walks 50; rev 7's spec stays in the sim.
// homerunRev 10 (26 Dec 2026, three innings): runs 110, hits and walks 45, outs left 45.
export { HOMERUN_STD_SPEC_V10 as spec, homerunStdParts as parts } from "../homerun";

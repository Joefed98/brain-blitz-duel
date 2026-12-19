/**
 * The arcade scoring standard for `beat` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard revisions (beatRev 11, 12 and 13). The spec is the dealt
 * stamp's (beatRev 13 since 23 Nov 2026, D5's ladder: golden notes full at 5 in 9, the streak at 70 % of the notes;
 * beatRev 12 before it: a missed note scores 0); `from` is the first stamp on it.
 */
// beatRev 14 since 4 Dec 2026 (Overcharge, stage 12 O2): beatRev 13's parts with one seeded window of double judged notes.
// beatRev 15 since 18 Dec 2026 (the Retro redesign): the Perfect streak worth 25 and accuracy 120.
export { BEAT_STD_SPEC_V15 as spec, beatStdParts as parts, BEAT_REV_STD as from } from "../beat";

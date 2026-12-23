/**
 * The 3D engine (14 Dec 2026, Joe's agreement; display only, src/lib/three/): the arcade games whose world is drawn in
 * three.js with Blender-made models instead of the 2D canvas renderer. The sims, input logs, scores and timings are the
 * same either way (three-tilt-check proves it for the pilot).
 *
 * Empty (the default): every game draws exactly as before, and three.js and the 3D assets are never downloaded. Add a
 * game id (only "tilt" has a 3D view so far) to turn its 3D view on for everyone. Reduced motion, Battery saver, a
 * low-end step-down and any WebGL failure still draw the 2D renderer. For device testing without a release, set
 * localStorage "duelz-3d:v1" to "tilt" on the phone (src/lib/three/gate.ts).
 *
 * Its own file, not betaConfig.ts: the arcade stage reads it, and a shared import would split betaConfig into a chunk of
 * its own on the first screen.
 */
export const THREE_ENGINE_GAMES: readonly string[] = [];

/**
 * The phone-test flag (round 3, 14 Dec 2026): opening the app with `?3d=tilt` turns that game's 3D view on for the rest
 * of the visit (session storage; `?3d=off` turns it back off), without touching anyone else. A development build
 * (`bun run dev`) always honours it; a production build (joulz.uk, a preview version) only for the games listed here.
 * Empty: the live app ignores the flag.
 */
export const THREE_URL_FLAG_GAMES: readonly string[] = [];

/**
 * The puzzles whose board has a display-only 3D layer behind its DOM controls (the Logic redesign, 14 Dec 2026): Safe
 * Cracker's vault door (src/lib/three/games/safe3d.ts, loaded by src/lib/three/safeVaultGate.ts) and, since Dec 2026,
 * Codebreaker's brass board (src/lib/three/games/codebreaker3d.ts, loaded by codebreakerBoardGate.ts). A puzzle has no sim,
 * so the layer only draws what the DOM already shows (the door, its bolts, hinges, pins and wheel); every touch stays on
 * the DOM. On by default, unlike the arcade views above; reduced motion, Battery saver, the low-end step-down, no WebGL,
 * a lost context or any throw draw the 2D (CSS) vault instead. Not THREE_ENGINE_GAMES: that list is the arcade stage's.
 * Ball Tracker (comebacks build 2, 18 Dec 2026; src/lib/three/games/balltrack3d.ts, loaded by ballTrackGate.ts): the
 * walnut board, brass rails, enamel paddles, glass marbles and cups under the DOM paddle buttons; the 2D (SVG) board
 * otherwise.
 * Turntable (comebacks build 2, 18 Dec 2026; src/lib/three/games/rings3d.ts, loaded by ringsGearGate.ts): the brass gears
 * on their walnut plate, under the DOM's tap layer, tags and finish words; the 2D (SVG) plate otherwise.
 */
export const THREE_PUZZLE_GAMES: readonly string[] = ["safe", "balltrack", "rings", "codebreaker", "blueprint"];

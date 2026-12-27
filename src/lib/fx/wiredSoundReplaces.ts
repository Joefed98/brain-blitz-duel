/**
 * The shared sounds a puzzle's own cue stands in for, for the slots wired straight to Joe's recordings on 18 Nov 2026
 * (scripts/sound-wiring-nov18/wire.ts; the slots the sound batches marked "to add"): as NEW_GAME_SOUND_REPLACES does for
 * the switch's files (src/lib/fx/newGameSounds.ts), so each moment is one sound. src/lib/sound.ts's ownMomentReplaces
 * reads both. Presentation only.
 */
const MOVE = ["move"] as const;
export const WIRED_SOUND_REPLACES: Readonly<Record<string, readonly string[]>> = {
  // Box Six: several lines at once plays in sudoku.line's place (MOVE); a digit cleared.
  "sudoku.combo": MOVE,
  "sudoku.clear": MOVE,
  // Polypotions: a refused pour (the quiet wrong), Reset.
  "tubes.wrong": ["wrong"],
  "tubes.reset": MOVE,
  // Hanoi: an illegal drop refused, Undo, Reset.
  "tower.illegal": [],
  "tower.undo": MOVE,
  "tower.reset": MOVE,
  // Colour Flood: 20+ squares in flood.spread's place (MOVE); the current colour tapped.
  "flood.combo": MOVE,
  "flood.reject": [],
  // Mosaic: two lines at once in nonogram.line's place (MOVE).
  "nonogram.combo": MOVE,
  // Joe's picks of 26 Dec 2026 (scripts/sound-wiring-dec27/). The December puzzles: each tap or answer has its own sound,
  // so the shared move tick of the same moment is left out; reaching the target plays over that answer's own sound.
  "cups.pick": MOVE,
  "codebreaker.check": MOVE,
  "blueprint.drop": MOVE,
  "blueprint.lift": MOVE,
  "blueprint.check": MOVE,
  "blueprint.miss": MOVE,
  "blueprint.lamp": MOVE,
  "untangle.drop": MOVE,
  "untangle.clear": MOVE,
  "untangle.pinned": MOVE,
  "queens.crown": MOVE,
  "queens.clear": MOVE,
  "queens.undo": MOVE,
  "queens.reset": MOVE,
  "commonground.pair": MOVE,
  "commonground.wrong": MOVE,
  "roundtrip.join": MOVE,
  "roundtrip.close": MOVE,
  "roundtrip.undo": MOVE,
  "roundtrip.clear": MOVE,
  "snap.hit": MOVE,
  "snap.wrong": MOVE,
  "trio.found": MOVE,
  "trio.wrong": MOVE,
  "trio.goal": ["move", "trio.found"],
  "truecolours.right": MOVE,
  "truecolours.streak": MOVE,
  "truecolours.wrong": MOVE,
  "wordthief.bank": MOVE,
  "wordthief.grow": MOVE,
  "wordthief.refused": MOVE,
  "wordthief.goal": ["move", "wordthief.bank", "wordthief.grow"],
  // A cube that completes a match: the match is heard, not the cube.
  "blueprint.match": ["move", "blueprint.drop", "blueprint.lift"],
  // Pipeline's valve opening is water already: not the first pipe's flow as well.
  "pipes.valve": ["move", "pipes.flow"],
  // Tenfall's refused tile, in place of the quiet wrong its shake plays.
  "tendrop.refused": ["wrong"],
  // A promotion plays its tier's own sound; rated.promote is only heard while that file isn't here.
  "rated.promote.charge": ["rated.promote"],
  "rated.promote.volt": ["rated.promote"],
  "rated.promote.surge": ["rated.promote"],
  "rated.promote.storm": ["rated.promote"],
  "rated.promote.lightning": ["rated.promote"],
  "rated.promote.top500": ["rated.promote"],
};

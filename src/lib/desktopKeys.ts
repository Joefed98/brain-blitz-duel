import { DESKTOP_MODES } from "@/lib/duel/desktopModes";
import type { PuzzleType } from "@/lib/duel/types";
import type { BoardKeySpec } from "@/lib/gameFrame/boardKeys";
import { landscapeChosen } from "@/lib/gameFrame/landscape";

/**
 * Each game's keyboard controls, as the round intro shows them on desktop (DesktopKeys in
 * RoundIntro; never on a phone) and docs/desktop-support.md lists them. Each entry is a key
 * label and what it does; a game missing here plays by mouse alone (its taps and drags work
 * as clicks and mouse drags). Presentation only: the controls themselves live in each stage.
 */
export const DESKTOP_KEYS: Partial<Record<PuzzleType, readonly (readonly [string, string])[]>> = {
  // Arcade
  balltrack: [["Click a paddle", "flip it"], ["Space", "Go"], ["Z", "undo"], ["R", "reset"]],
  // Cue Ball (Joe, 21 Nov 2026): the aim, the power and the spin from the keys, the shot on Space.
  pool: [["← →", "aim (Shift: fine)"], ["↑ ↓", "power"], ["W A S D", "spin"], ["Space", "shoot"]],
  bintoss: [["1–3", "call an object"], ["Space", "flick straight ahead"], ["Mouse", "tap the objects, then flick the ball"]],
  breaker: [["← →", "paddle"], ["Space", "launch / power"], ["2 / 3", "Double / Triple"], ["L", "Laser"]],
  // Crazy Golf golfRev 3 (15 Nov 2026): the stage's keys (C switches putt and chip).
  minigolf: [["← →", "aim"], ["↑ ↓", "power"], ["C", "putt / chip"], ["Space", "play the shot"]],
  bubble: [["← → ↑ ↓", "aim"], ["Space", "shoot"]],
  bullseye: [["Hold Space", "draw, let go to shoot"], ["← → ↑ ↓", "aim while you hold"]],
  burst: [["← →", "move"], ["Space", "fire"]],
  cross: [["← → ↑ ↓", "step"]],
  // Roofbound (flipRev 19, 1 Jan 2027): a key for each of the cave's six surfaces, laid out as they lie.
  flip: [["Q / E", "up top"], ["A / D", "the walls"], ["Z / C", "the floor"], ["Hold Space", "slide"]],
  hover: [["←", "left engine"], ["→", "right engine"], ["Space", "both"]],
  homerun: [["Mouse swipe", "swing: faster hits further"], ["Space", "swing (hold ← / → to aim, ↑ for a full swing)"]],
  inkbridge: [["Mouse", "draw, then pull"], ["Enter", "drop"], ["Z", "undo"], ["R", "clear"]],
  matchup: [["← → ↑ ↓", "move"], ["Space", "pick"], ["Arrow", "swap picked gem"]],
  orbit: [["Space", "launch"]],
  nightshift: [["Click", "walk to a tile"], ["← → ↑ ↓ / WASD", "step one tile"]],
  pinball: [["← / Z", "left flipper"], ["→ / M", "right flipper"], ["↓ / ↑", "pull / ease the plunger"]],
  minesweeper: [["Click", "reveal (or flag)"], ["F", "Reveal / Flag switch"]],
  mahjong: [["Click", "pick a tile"], ["Hold", "see what a pair frees"], ["Z", "undo"], ["R", "reset"], ["H", "hint (Easy)"]],
  // Cards & Board: the mouse plays them (a click is a tap, a drag a drag).
  freecell: [["Click", "move a card"], ["Drag", "to a pile"], ["↶ / ⟲", "undo / reset"]],
  tripeaks: [["Click", "play a card"], ["Space / S", "turn the stock"], ["P", "park a card, or play it"]],
  pokersquares: [["Click", "place the card"]],
  fivehands: [["Click", "take a card, then a square"]],
  pyramid: [["Click", "pick a card or pile"], ["↶ / ⟲", "undo / reset"]],
  rummy: [["Click", "draw, then discard a card"], ["S", "draw from the stock"], ["D", "draw the discard"]],
  golfsol: [["Click", "play a column"], ["1–7", "play a column"], ["Space / S", "draw"]],
  muggins: [["Click", "pick a tile, then an end"], ["D", "draw"]],
  blockfall: [["← →", "move"], ["↑ / Z", "turn / back"], ["↓", "fall faster"], ["Space", "drop"], ["Shift", "hold"]],
  storm: [["Drag", "move your spark"], ["← → ↑ ↓", "move your spark"]],
  pastlives: [["Mouse drag", "run"], ["← → ↑ ↓ / W A S D", "run"]],
  sender: [["Hold the mouse", "open a gravity well there"], ["Drag", "move it"], ["Off and straight back on", "throw one"], ["Let go", "throw them all"]],
  chargebank: [["Space / J", "charge"], ["B / Enter", "bank"]],
  circuit: [["Click", "turn a tile, or split"], ["Arrows / Space", "pick a tile / tap it"], ["Hold Shift / O", "overdrive"]],
  goldrush: [["← → ↑ ↓ / WASD (hold)", "dig and move"], ["Space", "TNT"], ["R (hold 2 s)", "recovery"]],
  touchdown: [["← → / A D (hold)", "turn"], ["Space / ↑ / W (hold)", "thrust"]],
  swallow: [["← → ↑ ↓ / WASD (hold)", "steer"]],
  flail: [["← → ↑ ↓ / WASD (hold)", "fly"], ["Space", "throw, call home"]],
  divide: [["Swipe / drag", "steer your spark"], ["← → ↑ ↓", "steer your spark"], ["Space", "stop on your land"]],
  onebolt: [["Hold and drag", "draw the bolt's line; let go to strike"], ["← → ↑ ↓", "draw; let go to strike"]],
  hitme: [["Drag / flick", "the card to a gun"], ["1 2 3 4", "deal to a gun"], ["Q W E R", "fire it early"], ["Click", "a gun: fire it early"]],
  alleyroll: [["Mouse drag", "swipe up the lane to roll"], ["← →", "line up"], ["Hold Space", "roll straight"]],
  downhill: [["← →", "lean"], ["↑ / Space", "push with both poles, in rhythm"], ["Hold ↓", "tuck"], ["Mouse drag", "lean; flick down to push, drag down and hold to tuck"]],
  allrounder: [["Space", "sprint: tap as each boot lands; long jump: hold and let go; hammer: let go"], ["← → ↑ ↓", "high jump, hammer, pole vault: slide, circle, pull"], ["Mouse drag", "what a thumb does, in every event"]],
  slipstream: [["Hold Space / ↑", "sprint"], ["← →", "change lane (cover an attack)"], ["W / S", "climb the banking / dive"], ["Mouse", "hold below to sprint, swipe to move"]],
  puckrush: [["Mouse", "the stick follows it: strike the puck"], ["← → ↑ ↓", "move the stick"], ["Space", "drive it forward"]],
  reactor: [["Hold A S D", "Rods, Coolant, Vent"], ["Hold Q W E", "Steam, Refill, Start"], ["1–6", "the alarm's steps"]],
  outpost: [["Click", "a spot, then a tower"], ["1–5", "tower, or 1 2 an upgrade"], ["Space", "go / the bridge"], ["Backspace", "sell"]],
  bringdown: [["Mouse drag", "swipe a tower to topple it that way"]],
  fragile: [["Mouse drag", "flick a globe up"]],
  // Sports
  freekick: [["Mouse", "flick up through the ball (start low to lift it, curve to bend it)"], ["Tab", "direct shot or short pass"], ["Space", "strike it straight ahead"]],
  rally: [["← →", "paddle"]],
  ricochet: [["Click / Space", "leap, again in the air to double jump"], ["← →", "leap off a lantern that way"]],
  racing: [["← → / A D", "steer"], ["↑ / W", "accelerate"], ["↓ / S", "brake"], ["Space", "push, once a race"]],
  curling: [["Arrows", "target"], ["A D", "slide the stone"], ["I / O", "turn"], ["− / +", "set the power"], ["Enter", "throw"], ["Space (moving)", "brush"]],
  skyline: [["Space", "drop"]],
  snake: [["← → ↑ ↓", "turn"]],
  // Swerve (swerveRev 6, 31 Dec 2026): the space race.
  swerve: [["← → ↑ ↓", "point the nose"], ["Hold Space", "engine; let go to drift"], ["A / D", "roll"], ["W", "flip"], ["S", "boost"]],
  stampede: [["← → / A D", "steer"], ["Space (hold)", "pack tight"], ["Let go", "fan out"], ["Mouse", "drag to steer, let go to fan out"]],
  swing: [["Space (hold)", "catch the lit ring, let go to fly"], ["↓", "pull the rope in"], ["↑", "let some out"], ["Space (tap)", "kick or leap"]],
  tilt: [["← → ↑ ↓", "lean the table"]],
  wavefront: [["← →", "move"], ["Space", "hold, let go: blast"]],
  // Arcade, practice only
  beat: [["D F J K", "lanes (D F Space J K on five, F Space J on three, S D F J K L on six)"], ["← →", "flick"]],
  vertigo: [["← → / A D", "steer"], ["Space / ↑", "hop"], ["↑ ↓ ← →", "spin in the air"]],
  bastion: [["Mouse", "aim"], ["Click", "fire"], ["R", "reload"], ["Space", "fast reload"]],
  dual: [["← / F", "left jump"], ["→ / J", "right jump"]],
  hotfloor: [["Mouse", "tiles"], ["Enter", "go"], ["Z", "undo"], ["C", "clear"]],
  junction: [["← → ↑ ↓ / 1–8", "lights"]],
  rooftop: [["← → ↑ ↓", "swipe"]],
  steady: [["← → (hold)", "steer"]],
  // Engine games on the arcade stage
  stroop: [["← →", "move"], ["↓", "drop"]],
  // Joe, 21 Nov 2026: Pull!'s crosshair, Bonk's key a hole, Tenfall's key a column.
  clayshoot: [["← → ↑ ↓", "move the sight"], ["Space", "shoot"], ["R", "reload"]],
  sprint: [["F / J or ← →", "left, right"], ["Space / ↑", "jump"], ["S / ↓", "dip"]],
  blowfirst: [["1–6", "cut that bomb"]],
  whack: [["12345 QWERT ASDFG", "rows 1–3 from the top"], ["ZXCVB 67890 YUIOP", "rows 4–6 where shown"]],
  tendrop: [["1234 QWER ASDF ZXCV", "rows 1–4 from the bottom of each lane"], ["5678 TYUI GHJK BNM,", "rows 5–8"], ["Backspace", "clear the total"]],
  wordfall: [["Mouse", "tiles"], ["Enter", "enter word"]],
  // Speed (keys from 21 Nov 2026; Flash and Ascend Joe's picks)
  reaction: [["Space / Enter", "tap"]],
  snap: [["Space / Enter", "tap"]],
  numhunt: [["← → ↑ ↓", "move to a number"], ["Space", "tap it"]],
  chain: [["← → ↑ ↓", "move"], ["Space", "tap"]],
  truecolours: [["1–7", "grab an object, in order"]],
  // Word
  swapword: [["← → ↑ ↓", "move"], ["Space", "pick, then pick another to swap"]],
  wordsearch: [["← → ↑ ↓", "move"], ["Hold Space + arrows", "trace a word"], ["Enter", "done"]],
  codeword: [["A–Z", "letter"], ["Backspace", "clear"], ["Enter", "next empty"]],
  letterwheel: [["A–Z", "letter"], ["Backspace", "back"], ["Enter", "check word"], ["Space", "shuffle"]],
  strikeout: [["A–Z", "letter"], ["Backspace", "delete"], ["Enter", "solve"]],
  wordhunt: [["A–Z", "letter"], ["Backspace", "back"], ["Enter", "submit"]],
  wordsmith: [["A–Z", "letter"], ["Backspace", "back"], ["Enter", "enter"], ["Esc", "clear"]],
  wordthief: [["A–Z", "letter"], ["Backspace", "back"], ["Enter", "enter"], ["Esc", "clear"]],
  tilegrid: [["A–Z", "pick tile"], ["Enter", "done"]],
  wordslide: [["R", "reset"]],
  // Attention
  pairmatch: [["← → ↑ ↓", "move"], ["Space", "turn a card"]],
  commonground: [["← → ↑ ↓", "picture"], ["Space", "tap it"]],
  countup: [["0–9", "count"], ["Backspace", "delete"], ["Enter", "enter"]],
  maze: [["← → ↑ ↓ / WASD", "hold to move"]],
  spotdiff: [["Enter / N", "next picture"]],
  symscan: [["Enter", "submit"]],
  cups: [["1–5", "pick a cup"]],
  // Number
  balance: [["← → ↑ ↓", "move"], ["Space", "pick a weight, then a hole"]],
  checkout: [["Mouse", "hold to aim, let go to throw"], ["Z", "undo dart"]],
  equation: [["+ − × ÷", "sign"], ["Digits", "number"], ["Backspace", "clear"], ["Enter", "next"]],
  measure: [["1–9", "jug"], ["F / E", "fill / empty"], ["R", "reset"]],
  numline: [["↑ ↓", "marker (Shift: fine)"], ["Enter", "place"], ["1–4", "pick a name"]],
  numpyramid: [["Enter", "check"]],
  target: [["1–6", "tile"], ["+ − × ÷", "operator"], ["Enter", "end the round"], ["Z", "undo"], ["R", "clear"]],
  trail: [["Z", "undo"], ["R", "reset"]],
  // Logic
  nonogram: [["← → ↑ ↓", "cell"], ["Space", "fill, cross, clear"], ["Hold Space + arrows", "paint"], ["Z", "undo"], ["R", "reset"]],
  tents: [["← → ↑ ↓", "cell"], ["Space", "tent, grass, clear"], ["Z", "undo"], ["R", "reset"]],
  shikaku: [["← → ↑ ↓", "cell"], ["Hold Space + arrows", "draw a rectangle"], ["Space", "remove one"], ["Z", "undo"], ["R", "reset"]],
  lightup: [["← → ↑ ↓", "cell"], ["Space", "lamp, dot, clear"], ["Z", "undo"], ["R", "reset"]],
  bomb: [["1–7", "wire"], ["A / B", "button"], ["Enter", "defuse"], ["R", "reset"]],
  flood: [["1–6", "top-left colour"], ["Q–Y", "bottom-right colour"]],
  lightsout: [["Z", "undo"], ["R", "reset"]],
  safe: [["← →", "dial"], ["↑ ↓", "turn"], ["Enter", "try"]],
  sudoku: [["← → ↑ ↓", "cell"], ["1–6", "digit"], ["Backspace", "clear"], ["P", "pencil"]],
  // New grid puzzles (1 Nov 2026).
  fences: [["Click an edge", "line, ✕, clear"], ["Drag", "draw along edges"], ["Z", "undo"], ["R", "reset"]],
  queens: [["← → ↑ ↓", "square"], ["Space", "✕, crown, clear"], ["Z", "undo"], ["R", "reset"]],
  fillomino: [["← → ↑ ↓", "square"], ["1–9", "pick a number"], ["Space", "place it"], ["Backspace", "pick the eraser"]],
  bridges: [["Drag", "from island to island"], ["Z", "undo"], ["R", "reset"]],
  roundtrip: [["Drag", "through every town"], ["Z", "undo"], ["R", "clear"], ["F", "finish"]],
  kakuro: [["← → ↑ ↓", "cell"], ["1–9", "digit"], ["Backspace", "clear"], ["P", "pencil"]],
  codebreaker: [["1–8", "colour"], ["Backspace", "lift a peg"], ["Esc", "clear"], ["Enter", "check"]],
  blueprint: [["← → ↑ ↓", "square"], ["Space", "add a cube"], ["Backspace", "remove"], ["Z", "undo"], ["Enter", "check or done"]],
  untangle: [["Drag", "a bead"], ["Z", "undo"], ["R", "reset"]],
  tower: [["1–4", "post"], ["Z", "undo"], ["R", "reset"]],
  tubes: [["1–9, 0", "flask"], ["Z", "undo"], ["R", "reset"]],
  // Pattern
  blockparty: [["← → ↑ ↓", "move"], ["Space", "turn (twice: flip)"], ["Hold Space + arrows", "carry a piece"], ["R", "reset"]],
  pipes: [["← → ↑ ↓", "tile"], ["Space", "turn"], ["Shift + Space", "turn back"], ["Z", "undo"], ["R", "reset"]],
  flow: [["Drag", "join two marbles"], ["Z", "undo"], ["R", "reset"]],
  gravity: [["← → ↑ ↓", "tilt"], ["Z", "undo"], ["R", "reset"]],
  iceslide: [["← → ↑ ↓", "slide"], ["Z", "undo"], ["R", "reset"]],
  laser: [["M / S", "mirror / splitter"], ["Space", "fire"], ["R", "reset"]],
  push: [["← → ↑ ↓", "move"], ["Z", "undo"], ["R", "reset"]],
  rings: [["1–6", "ring"], ["← →", "hold to look, let go to turn"], ["Z", "undo"], ["R", "reset"]],
  tiles: [["Mouse", "swap two tiles"], ["Esc", "let go"]],
  unblock: [["Z", "undo"], ["R", "reset"]],
};

/**
 * How the games whose stage takes only taps and drags read the keys above (lib/gameFrame/boardKeys.ts, drawn by
 * BoardKeys in KeyCursor.tsx beside the live round): a cursor over the board's own pieces, Bonk's key a hole, Pull!'s
 * crosshair, Flash's one target. Every press is the same pointer and click a mouse makes there (input mapping only).
 */
export const BOARD_KEYS: Partial<Record<PuzzleType, BoardKeySpec>> = {
  balance: { kind: "cursor", targets: "[data-bell-tray] button, button[data-tray-cup], .bal-rack, button.balance-notch" },
  reaction: { kind: "press", target: "[data-flash-cue]", keys: [" ", "Enter"] },
  numhunt: { kind: "cursor", targets: "button[aria-label^='Circle ']" },
  chain: { kind: "cursor", targets: "button[data-pointer-index]" },
  swapword: { kind: "cursor", targets: "[data-sw-tile]" },
  wordsearch: { kind: "cursor", targets: "[data-ws-cell]", buttons: { Enter: "[data-ws-done]" } },
  pairmatch: { kind: "cursor", targets: "button[data-pair-card]" },
  commonground: { kind: "cursor", targets: "[data-common-ground-stage] [data-symbol]" },
  queens: { kind: "cursor", targets: "[data-queens-board] [data-cell]" },
  nonogram: { kind: "cursor", targets: "button[data-nono-index]", buttons: { z: /^undo$/i, r: /^reset$/i } },
  tents: { kind: "cursor", targets: "button[data-tent-cell]" },
  shikaku: { kind: "cursor", targets: ".shikaku-board .shikaku-sq", buttons: { z: /^undo$/i, r: /^reset$/i } },
  lightup: { kind: "cursor", targets: ".lightup-cell", buttons: { z: /^undo$/i, r: /^reset$/i } },
  blockparty: {
    kind: "cursor",
    targets: "[data-bp-tray-piece], .bp-board-art image",
    hit: "[class~='z-[1]']", // design-lint-ignore: a selector for the tray's hit cells, not a Tailwind class
    buttons: { z: "[data-testid='blockparty-undo']", r: "[data-testid='blockparty-reset']" },
  },
  pipes: { kind: "cursor", targets: "button[data-pipe-cell]", secondary: true, buttons: { z: "[data-pipes-undo]", r: "[data-pipes-reset]" } },
  flow: { kind: "cursor", targets: ".flow-cell" },
  whack: {
    kind: "grid",
    board: ".puzzle-board[aria-label$=' board']",
    keys: [
      ["1", "2", "3", "4"],
      ["q", "w", "e", "r"],
      ["a", "s", "d", "f"],
      ["z", "x", "c", "v"],
    ],
  },
  clayshoot: { kind: "aim", board: "[data-game-arena='canvas'][aria-label$=' sky']" },
};

/**
 * The keys as they work on this game's desktop screen (31 Oct 2026): a rotated game (desktop mode
 * `rotate` with direction keys, or a landscape board the player has on) names its arrows as they move on the turned
 * screen (the world's left is up there, its right down, its up right); every other game as listed. `desktop` false:
 * as listed.
 */
export function screenKeys(type: PuzzleType, desktop: boolean, landscape = landscapeChosen(type)): readonly (readonly [string, string])[] | undefined {
  const listed = DESKTOP_KEYS[type];
  const info = DESKTOP_MODES[type];
  // A rotate game's keys always turn; a landscape-board game's (lib/gameFrame/landscape.ts) while the player has it on.
  const turned = info?.mode === "rotate" ? Boolean(info.keys) : Boolean(landscape && info?.landscape?.keys);
  if (!listed || !desktop || !turned) return listed;
  const screenArrow: Record<string, string> = { "←": "↑", "→": "↓", "↑": "→", "↓": "←" };
  return listed.map(([key, action]) => [key.replace(/[←→↑↓]/g, (a) => screenArrow[a] ?? a), action] as const);
}

/** How the mouse plays each kind of game, for the desktop controls hint (DesktopControlsHint). */
export function mouseLine(type: PuzzleType): string {
  return DESKTOP_KEYS[type]?.some(([k]) => /click|drag/i.test(k)) ? "" : "Mouse: click to tap, drag to swipe or aim";
}

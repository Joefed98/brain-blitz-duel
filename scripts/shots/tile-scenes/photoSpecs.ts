/**
 * How each game's tile is staged and photographed (24 and 25 Dec 2026; scripts/shots/tile-photos.ts takes it). A tile is
 * a poster of the game, not a crop of the screen: the real game, its real renderer and pieces, but at the moment, on the
 * screen shape (`size`), from the camera (`patch`) and with the pieces set out (`stage`) that show how it is played.
 * `cut` is a square of that screen, in CSS px: [left, top, side]. The tile shows the square at full colour down to its
 * name plate (frame B, 25 Dec 2026), so the picture is composed in the top 69 %, clear of the star tab at its lower right
 * (PLATE_TOP, PLATE_TAB); the plate covers the rest. Letters and numbers below the plate's edge are left off their pieces
 * by the photograph itself. Never the header, a count or a control.
 */
import type { PuzzleType } from "@/lib/duel/types";

export interface PhotoSpec {
  cut: [x: number, y: number, side: number];
  /** The recipe's mid-play moment (round-ends/<id>.ts); "easy" when left out. */
  shot?: "easy" | "expert" | "win" | "loss-clock" | "tile" | "tile-easy" | "tile-expert";
  /** An arcade run ("win", the proof run on the intro's own deal) stopped at this sim tick. Take a 3D game with --n=1: beside others it runs late. */
  at?: number;
  /** The screen, when not the 390 × 844 phone. */
  size?: [number, number];
  /** An arcade game's arena opened to the whole width of the screen (or this many px), so its own renderer fills it. */
  wide?: true | number;
  /** A selector hidden before the photograph (a hint line, a toast). */
  hide?: string;
  /** A pattern of the words or labels hidden before the photograph (a control that would sit in the square). */
  hideText?: string;
  /** Page code that sets the real pieces out for the picture (the kit in tileStage.ts: put, lift, hide, hideText, css, all). */
  stage?: string;
  /** Waits for this page expression first: the moment a deal shows its idea (two cards that match). */
  until?: string;
  /** Changes to the page's own modules, for this photograph only: how a 3D camera is moved. File: [from, to] pairs. */
  patch?: Record<string, [from: string, to: string][]>;
  /** A 3D game's view raised by this share of its height: the hero stands above the name, and more of the ground shows below. */
  raise?: number;
  /**
   * For a picture whose foot is an empty dark table, so that the game's colour runs down to the name. "table": the table's
   * own colour turned up below the pieces. "light": the picture's upper half, blurred right out, laid over its foot.
   */
  glow?: "table" | "light";
  /** The wait after the last input. */
  settleMs?: number;
  /** Plays at this canvas ratio all through: for a stage that cannot redraw itself whole on a new one. */
  live?: number;
  /** The grade (a CSS filter); PHOTO_GRADE when left out. */
  grade?: string;
}

/**
 * Where a card's plate begins, as a share of the tile's height (GameTile, frame B), and the tab on its top right, which
 * holds the stars: from PLATE_TAB[0] of the width and PLATE_TAB[1] of the height. The hero, and any whole card, letter or
 * number the game turns on, stands clear of both.
 */
export const PLATE_TOP = 0.69;
export const PLATE_TAB = [0.596, 0.564] as const;
/** Nothing readable of the game's own shows from here down: the same on every tile, whatever its name's length. */
export const clearFrom = (_type: string): number => PLATE_TOP;

/** A small lift for a small picture: the photograph is the game's own colours. */
export const PHOTO_GRADE = "saturate(1.12) contrast(1.05) brightness(1.06)";

/** The desktop screen: a puzzle's play column is 760 px wide on it, from 98, and an arcade scene runs on to both sides. */
const WIDE: [number, number] = [1200, 800];
/** A short, wide phone: an arcade game draws its whole scene in the tile's own shape (the header is the top 52 px). */
const SHORT: [number, number] = [640, 520];
/** The same a little taller, for a scene whose ground must run on under the name. */
const TALL: [number, number] = [640, 700];

export const PHOTO_SPECS: Partial<Record<PuzzleType, PhotoSpec>> = {
  // Word
  wordsmith: { size: [390, 620], cut: [5, 108, 375] },
  tilegrid: {
    size: WIDE,
    stage: `put(".il-board", 148, 8, 660); css(".il-rack", { "z-index": "20" }); put(".il-rack", 198, 378, 560); hide(".il-actions");`,
    cut: [98, 0, 760],
  },
  wordslide: { size: WIDE, hideText: "(Undo|Reset|Check)[^]*", cut: [240, 214, 466] },
  wordhunt: { shot: "expert", size: WIDE, cut: [325, 174, 456] },
  wordsearch: { size: WIDE, hide: ".lk-title", cut: [168, 66, 620] },
  letterwheel: { size: WIDE, hideText: "Shuffle.*", stage: `put(".rb-board", 112, 58, 380); put(".rb-wheel", 506, 76, 340);`, cut: [98, 0, 760], glow: "table" },
  strikeout: {
    size: WIDE,
    stage: `hide(".so-pips, .so-actions, .play-count"); const rows = all(".so-row"), keys = all("button").filter((b) => /^[A-Z]$/.test(b.innerText.trim()));
      hide(rows.slice(3)); hide(all("button").filter((b) => !/^[QWERTYUIOP]$/.test(b.innerText.trim())));
      rows.slice(0, 3).forEach((row, i) => put(row, 158, 12 + i * 118, 640));
      put(keys.filter((b) => "QWERTYUIOP".includes(b.innerText.trim())), 158, 368, 640);`,
    cut: [98, 0, 760], glow: "table",
  },
  swapword: { size: WIDE, cut: [180, 205, 600] },
  wordthief: {
    shot: "loss-clock",
    size: WIDE,
    stage: `hide(".th-count, .th-rail, .th-build, .th-actions"); const letter = all("[data-thief-tile^=pool]"); put(".th-bank", 150, 14, 640); css(".th-tray, .th-pool", { position: "relative", "z-index": "30" }); put(letter, 322, 176, 132);`,
    cut: [113, 0, 555],
  },
  // Number
  balance: {
    size: WIDE,
    // One scale and its rack: the second scale and the meter between them run in under the name.
    stage: `hide(all("main *, section *, #root *, body *").filter((e) => e.getBoundingClientRect().top > 462 && !e.closest(".bal-rack")));`,
    cut: [130, 78, 690],
  },
  target: {
    shot: "expert",
    size: WIDE,
    stage: `hide(".nex-word, .nex-sign"); put(".nex-plate", 188, 14, 580); all(".nex-key").forEach((key, i) => put(key, 128 + i * 118, 300, 112));
      hideText("Par.*"); put(".nex-line", 188, 226, 480); all(".nex-made").forEach((made, i) => put(made, 610 + i * 80, 218, 74));`,
    cut: [98, 0, 760],
  },
  numpyramid: { cut: [25, 56, 340] },
  checkout: { cut: [0, 262, 390] },
  numline: {
    size: WIDE,
    hideText: "Place[^]*",
    stage: `hide(".nbp-head > *:not(strong):not(span)"); all("[data-numline-placed]").forEach((pin) => pin.getBoundingClientRect().top > 430 && hide(pin));`,
    cut: [158, 0, 640],
  },
  kakuro: { cut: [8, 205, 374] },
  blowfirst: {
    shot: "easy",
    size: [390, 500],
    // Four live bombs and an open call: two of them ringed in hazard stripes.
    until: `(() => { const k = [...document.querySelectorAll("[data-blow-socket]")].slice(0, 4); return k.length === 4 && k.every((el) => el.dataset.kind && el.dataset.fresh === undefined && !el.querySelector(".blw-note")) && k.filter((el) => el.dataset.call === "open").length === 2; })()`,
    settleMs: 380,
    hide: ".blw-foot, .blw-ring b",
    cut: [0, 96, 390],
  },
  // Speed
  numhunt: { size: WIDE, cut: [98, 62, 600] },
  chain: { cut: [5, 170, 266] },
  whack: { shot: "win", at: 2900, size: SHORT, cut: [0, 118, 278] },
  tendrop: { shot: "expert", size: WIDE, hideText: "Clear", cut: [155, 130, 645] },
  clayshoot: { shot: "win", at: 1100, size: TALL, wide: true, cut: [40, 160, 460] },
  snap: {
    size: WIDE,
    until: `(() => { const c = [...document.querySelectorAll("[data-snap-card]")].map((card) => card.textContent.trim()); return c.length > 1 && c[0] && c[0] === c[1]; })()`,
    settleMs: 420,
    stage: `hide(".snl-strip, .snl-edge"); put(".snl-banner", 228, 20, 500); put("[data-snap-card=prev]", 142, 122, 330); put("[data-snap-card=cur]", 484, 122, 330);`,
    cut: [98, 0, 760], glow: "light",
  },
  sprint: { cut: [0, 455, 310] },
  truecolours: {
    size: WIDE,
    stage: `const discs = all("[data-tcl-disc]"), top = [...discs[0].closest("svg").children].filter((g) => g.tagName === "g" && !g.dataset.tclDisc);
      const card = top.find((g) => g.getBoundingClientRect().height > 500); hide(".tcl-play > svg > rect"); hide(top.filter((g) => g !== card));
      put(card, 122, 22, 356); discs.forEach((disc, i) => put(disc, [520, 686, 603, 520, 686][i], [16, 16, 168, 322, 322][i], 140));`,
    cut: [98, 0, 760],
  },
  // Attention
  spotdiff: {
    size: WIDE,
    stage: `const [a, b] = all("[data-dt-paint-panel]"); hide(".dt-top, .dt-foot, [data-dt-paint-controls]");
      put(a, 98, 18, 372, [0.02, 0, 0.56, 1]); put(b, 486, 18, 372, [0.02, 0, 0.56, 1]);`,
    cut: [78, 0, 800],
  },
  maze: { cut: [65, 450, 225] },
  bomb: { size: WIDE, hide: ".bomb-phrase", cut: [190, 112, 576] },
  pairmatch: { size: WIDE, settleMs: 700, cut: [212, 4, 532] },
  commonground: {
    size: WIDE,
    stage: `const discs = all(".ground-disc"), cards = all("[data-card]"); hide(".ground-pair > svg > g:not([data-card])"); hide("[data-game-stage] p, [data-game-stage] output");
      css(".ground-pair > svg", { position: "relative", "z-index": "6" });
      put([discs[0], cards[0]], 106, 24, 366); put([discs[1], cards[1]], 484, 66, 366);`,
    cut: [98, 0, 760], glow: "table",
  },
  cups: { size: WIDE, settleMs: 200, cut: [130, 130, 600] },
  landing: { cut: [0, 436, 390] },
  onematch: { at: 112, cut: [0, 222, 390] },
  // Pattern
  tightfit: { at: 130, cut: [0, 320, 390] },
  unblock: { shot: "expert", cut: [58, 318, 325] },
  blockparty: {
    shot: "expert",
    hide: ".play-count, .look-actions, .lc-actions, .tess-actions, .bp-board button",
    // The board and every loose piece beside it, as they lie under it on the phone.
    stage: `hide(all("button").filter((b) => b.dataset.tone === "indigo")); put(".bp-frame", 4, 60, 240); put(".tess-slot", 250, 64, 136);`,
    cut: [0, 54, 390],
  },
  pipes: { cut: [3, 243, 232] },
  flow: { shot: "expert", size: WIDE, cut: [220, 37, 516] },
  iceslide: {
    shot: "expert",
    size: WIDE,
    // The deal is new each time, so the board is slid until the ball stands in the clear part of the frame.
    stage: `const board = all(".skid-board")[0], ball = all(".skid-at[data-skid-ball] img, .skid-at[data-skid-ball] svg")[0].getBoundingClientRect(), b = board.getBoundingClientRect(), k = 1.1, w = b.width * k;
      const at = (want, off, min, max) => Math.min(max, Math.max(min, want - off * k));
      put(board, at(390, ball.left - b.left + ball.width / 2, 590 - w, 162), at(260, ball.top - b.top + ball.height / 2, 480 - b.height * k, 123), w);`,
    cut: [160, 121, 431],
  },
  push: { shot: "expert", size: WIDE, cut: [190, 100, 590] },
  laser: { size: WIDE, cut: [160, 60, 640] },
  gravity: { shot: "expert", size: [1200, 700], hide: ".play-count", cut: [210, 0, 540] },
  rings: { cut: [100, 295, 270] },
  trio: { size: WIDE, cut: [164, 36, 628] },
  blueprint: {
    shot: "expert",
    size: [1200, 900],
    hide: ".play-actions",
    hideText: "(Turn the platform|Undo|. Remove|Remove|Check)[^]*",
    stage: `hide("[data-blu-readout], .blu-line, [data-blu-card=Side]"); css(".blu-board svg", { overflow: "visible" }); put("[data-blu-card=Front]", 244, 384, 156);`,
    cut: [228, 374, 500],
  },
  untangle: { shot: "expert", cut: [50, 130, 290] },
  // Logic
  sudoku: { cut: [9, 218, 318] },
  tower: { shot: "expert", size: [1000, 470], hide: ".play-count, .look-actions, .lc-actions", cut: [260, 74, 480] },
  tubes: { cut: [0, 95, 390] },
  safe: {
    size: WIDE,
    hide: ".sf-say, .lb-count, .lb-foot",
    stage: `css(".sf-card", { width: "330px", height: "420px" }); css(".sf-vault", { width: "400px", height: "420px" });
      put(".sf-card", 116, 24, 330); put(".sf-vault", 458, 108, 390);`,
    cut: [98, 0, 760], glow: "table",
  },
  nonogram: { shot: "expert", size: WIDE, hide: ".lb-count, .lb-foot", cut: [176, 26, 660] },
  flood: { cut: [5, 278, 385] },
  minesweeper: { shot: "expert", size: WIDE, cut: [480, 138, 390] },
  tents: { size: [1200, 900], hideText: "(Undo|Reset)[^]*", cut: [94, 86, 790] },
  shikaku: { shot: "expert", size: WIDE, cut: [206, 30, 540] },
  lightup: { stage: `hide(all("[data-bracket] svg").filter((el) => el.getBoundingClientRect().bottom > 450));`, cut: [168, 305, 207] },
  balltrack: { size: [1200, 700], hide: ".play-count", hideText: "(Undo|Reset|Go)[^]*", cut: [210, 14, 540] },
  trail: { size: [1200, 900], hideText: "(Undo|Reset)[^]*", cut: [78, 68, 790] },
  fences: { size: WIDE, hideText: "(Undo|Reset)[^]*", cut: [164, 96, 640] },
  fillomino: { cut: [5, 213, 324] },
  bridges: { shot: "expert", size: WIDE, hideText: "(Undo|Reset)[^]*", cut: [128, 34, 750] },
  queens: { shot: "expert", size: WIDE, cut: [148, 52, 664] },
  roundtrip: {
    shot: "tile",
    // A road sign or a town's number that would stand behind the name goes whole, not as a blank sign.
    stage: `for (const t of all("svg text")) { const plate = t.previousElementSibling; if (plate && /^(rect|circle)$/.test(plate.tagName) && t.getBoundingClientRect().bottom > 330) hide([t, plate]); }`,
    cut: [8, 91, 374],
  },
  codebreaker: { size: WIDE, cut: [214, 40, 528] },
  // Retro
  hover: { shot: "win", at: 921, size: SHORT, wide: true, cut: [198, 252, 230] },
  breaker: { cut: [50, 120, 230] },
  pinball: {
    shot: "win",
    at: 2000,
    size: [720, 520],
    wide: 640,
    cut: [44, 56, 650],
    // The spare balls (a count) are left out of the picture.
    patch: { "src/lib/arcade/pinballSigned.renderer.ts": [["hudInWorld() && i < left;", "i < 0;"]] },
  },
  blockfall: { shot: "win", at: 2000, cut: [5, 520, 300] },
  touchdown: { shot: "win", at: 1600, cut: [40, 512, 220] },
  fragile: { shot: "tile", cut: [25, 112, 340] },
  bringdown: { shot: "expert", cut: [138, 404, 252] },
  swallow: { shot: "win", at: 2640, cut: [98, 316, 278] },
  // The tile kept is the swing's (flailRev 2): taken again, this names a moment of flailRev 3.
  flail: { shot: "win", at: 1175, cut: [84, 408, 252], patch: {} },
  rally: { shot: "win", at: 850, size: TALL, cut: [50, 52, 540] },
  beat: { shot: "win", at: 1900, size: [640, 610], cut: [85, 52, 470] },
  snake: { shot: "win", at: 2407, cut: [58, 314, 196] },
  cross: { shot: "win", at: 500, cut: [0, 122, 270] },
  wavefront: { shot: "win", at: 1000, cut: [0, 120, 390] },
  burst: { shot: "tile-expert", live: 3, hide: "[data-game-controls]", grade: "brightness(1.2) saturate(1.1)", cut: [0, 548, 390] },
  goldrush: { shot: "win", at: 700, cut: [85, 355, 240] },
  // Action
  // The race (swerveRev 6): the ship going into its course, rock on every side.
  swerve: {
    shot: "win",
    at: 400,
    cut: [25, 420, 340],
    patch: {
      "src/lib/arcade/swerveRace.renderer.ts": [
        ["if (hudInWorld())", "if (false)"],
        ["if (view.over < .45)", "if (false)"],
      ],
    },
  },
  skyline: { shot: "win", at: 900, cut: [48, 338, 290] },
  pastlives: { shot: "win", at: 1700, cut: [40, 400, 330] },
  sender: { shot: "win", at: 1500, cut: [60, 130, 330] },
  vertigo: { shot: "win", at: 240, size: SHORT, wide: true, cut: [40, 112, 562] },
  // The squad astride the line between two gates, a step from them.
  stampede: { shot: "win", at: 1130, size: SHORT, wide: true, cut: [140, 92, 356] },
  reactor: {
    shot: "win",
    at: 2000,
    stage: `const panel = "[data-game-stage] canvas"; const dark = document.createElement("div");
      Object.assign(dark.style, { position: "fixed", inset: "0", background: "#0a1018", zIndex: "40" }); document.body.append(dark);
      lift(panel, [10, 256, 380, 612], 6, 8, 252, 6); lift(panel, [188, 92, 338, 230], 258, 8, 130, 60); lift(panel, [28, 120, 128, 220], 274, 144, 98, 49);`,
    cut: [0, 12, 390], glow: "light",
  },
  ricochet: { shot: "win", at: 3200, cut: [55, 365, 205] },
  bastion: {
    shot: "win",
    at: 1100,
    grade: "brightness(1.3) contrast(1.12) saturate(1.45)",
    cut: [72, 262, 126],
  },
  // The lava sprint (flipRev 19): the Captain on crystal, teeth closing round the way ahead.
  flip: { shot: "win", at: 1512, cut: [0, 165, 390], patch: { "src/lib/arcade/flipRace.renderer.ts": [["const word = view.word;", "const word = null;"]] } },
  orbit: { shot: "win", at: 1500, size: TALL, wide: true, cut: [100, 150, 470] },
  // The race through the forest (swingRev 24): the Captain coming up off the bottom of a swing, the vine taut from its ring.
  swing: { shot: "win", at: 727, cut: [14, 426, 182] },
  nightshift: { shot: "win", at: 400, cut: [150, 500, 240] },
  storm: { shot: "win", at: 592, cut: [0, 110, 390] },
  chargebank: {
    shot: "win",
    at: 1000,
    live: 3,
    // The whole choice in one look: the charge climbing, and the two buttons, Charge and Bank.
    stage: `const machine = "[data-game-stage] canvas"; css("[data-game-stage]", { position: "relative" }); const dark = document.createElement("div");
      Object.assign(dark.style, { position: "fixed", inset: "0", background: "#070b14", zIndex: "40" }); document.body.append(dark);
      lift(machine, [30, 250, 360, 578], 6, 8, 246, 123); lift(machine, [10, 638, 192, 820], 258, 8, 122, 61); lift(machine, [238, 670, 360, 788], 260, 138, 118, 12);`,
    cut: [0, 0, 390], glow: "light",
  },
  divide: { shot: "win", at: 636, cut: [60, 218, 290] },
  // One Bolt: the bolt about to strike a dome, its chain of robots behind it. Hit Me: a 21 going up a full lane, the guns and the cards under it.
  onebolt: { shot: "win", at: 862, cut: [88, 200, 262] },
  hitme: { shot: "tile", at: 2138, cut: [0, 262, 390] },
  // Sports
  // All-Rounder: the hammer at full spin, its light all the way round him, without the words and the thumb's ring.
  allrounder: { shot: "win", at: 2061, cut: [10, 372, 370], patch: { "src/lib/three/games/allrounder3d.ts": [["drawRounderHud(ctx, s, size, p)", "undefined"]] } },
  bintoss: { shot: "win", at: 600, size: SHORT, cut: [215, 192, 240] },
  bullseye: { shot: "win", at: 600, size: TALL, cut: [70, 120, 560] },
  homerun: { size: TALL, cut: [90, 190, 510] },
  minigolf: { shot: "win", at: 650, size: SHORT, cut: [120, 160, 390] },
  pool: { size: TALL, cut: [96, 60, 540] },
  curling: { shot: "win", at: 1500, size: TALL, cut: [120, 200, 400] },
  alleyroll: { shot: "win", at: 140, size: TALL, cut: [125, 56, 390] },
  puckrush: {
    shot: "win",
    at: 520,
    size: SHORT,
    wide: true,
    patch: {
      // The camera down from over the table to behind the mallet: goal, keeper, puck and mallet in one look.
      "src/lib/arcade/puckrushView.ts": [["const c = prCamSpec(width, height, view);", "const c = { loc: [0, -3, 1.5], at: [0, -0.25, 0], lens: 44 };"]],
    },
    cut: [0, 72, 640],
  },
  // Strategy
  matchup: { cut: [8, 176, 212] },
  outpost: { shot: "win", at: 2000, size: TALL, cut: [112, 94, 400] },
  bubble: { cut: [0, 80, 215] },
  inkbridge: { shot: "win", at: 2000, size: SHORT, cut: [191, 183, 256] },
  tilt: { cut: [60, 215, 270] },
  // circuitRev 3 (1 Jan 2027): a pulse split in two round a gold terminal, without the loop's count.
  circuit: { shot: "win", at: 3034, live: 3.3, cut: [2, 122, 322], patch: { "src/lib/arcade/circuit3.renderer.ts": [["`Loop ${ready.worth}`", '""']] } },
  // Cards
  mahjong: { size: [640, 700], cut: [116, 62, 520] },
  freecell: { size: WIDE, cut: [415, 8, 406] },
  tripeaks: {
    shot: "win",
    at: 120,
    size: WIDE,
    stage: `const table = "[data-game-stage] canvas.puzzle-board"; lift(table, [430, 52, 812, 478], 392, 10, 308); lift(table, [434, 606, 528, 752], 722, 24, 100, 6);
      lift(table, [545, 606, 640, 752], 722, 190, 100, 6); hide(table);`,
    cut: [362, 0, 500], glow: "table",
  },
  fivehands: {
    size: WIDE,
    // The five rows alone: the hand under them would stand behind the name.
    stage: `const table = "[data-game-stage] canvas"; lift(table, [424, 24, 814, 558], 424, 8, 392, 6); hide(table);`,
    cut: [235, 0, 770], glow: "table",
  },
  rummy: {
    size: WIDE,
    stage: `const table = "[data-game-stage] canvas.puzzle-board"; lift(table, [434, 306, 804, 460], 376, 26, 330, 8); lift(table, [527, 56, 640, 214], 722, 26, 98, 5);
      lift(table, [476, 548, 762, 704], 440, 190, 330, 8); lift(table, [655, 56, 768, 214], 786, 38, 98, 5); hide(table);`,
    cut: [327, 0, 600], glow: "table",
  },
  // The 3D sports (Sports C).
  freekick: { shot: "win", at: 440, size: SHORT, wide: true, hide: "[data-game-controls]", cut: [0, 56, 640] },
  racing: { shot: "win", at: 900, size: SHORT, wide: true, cut: [65, 118, 505] },
  downhill: {
    shot: "win",
    at: 140,
    size: TALL,
    wide: true,
    raise: 0.1,
    cut: [130, 150, 500],
    // The camera comes down behind the skier's shoulder: from the play camera he is a dot on the slope.
    patch: {
      "src/lib/three/games/downhill3dLayout.ts": [
        [
          "return dh3dPlayPose3(x, s, h, ease, hill);",
          "return { eye: dh3dP(x - 1.4, s - 4.6, 2.6, hill), target: dh3dP(x + 1, s + 14, 0.6, hill), up: [0, 1, 0], fovY: 50, near: 0.3, far: DH3D_CAM.far };",
        ],
      ],
    },
  },
  slipstream: { shot: "win", at: 400, size: SHORT, wide: true, cut: [70, 70, 560] },
};

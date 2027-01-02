/**
 * The last input has gone, but a verdict may still be a network trip away. Start on the pieces
 * already on the board. Never use the answer or claim a win. The signed finish takes over as
 * soon as its outcome is known. The five puzzles with run holds already start on the last tick.
 */
export const LAST_MOVE_MS = 2_000;

type Motion = "seat" | "lift" | "turn" | "level" | "roll" | "strike" | "light" | "link";
type Part = readonly [string, Motion];

// Prefer the played pieces. A second selector covers the empty board at the buzzer.
const parts: Partial<Record<string, readonly Part[]>> = {
  wordsmith: [[".nu-cap", "lift"]],
  tilegrid: [
    [".il-loose .word-cap", "seat"],
    [".il-cell", "seat"],
  ],
  wordhunt: [
    [".fg-place:not(.fg-dark)", "lift"],
    [".fg-place", "light"],
  ],
  wordsearch: [
    ["[data-ws-chip]", "link"],
    ["[data-ws-cell]", "lift"],
  ],
  letterwheel: [[".rb-disc", "turn"]],
  strikeout: [
    [".so-row .word-cap", "strike"],
    [".so-row", "light"],
  ],
  swapword: [[".sw-letter", "seat"]],
  wordthief: [
    [".th-row .word-cap", "lift"],
    [".th-row", "link"],
  ],
  balance: [["[data-balance-scene] > g", "level"]],
  target: [[".nex-key .nex-face", "strike"]],
  tendrop: [[".tdl-num", "seat"]],
  numpyramid: [["[data-np-pair-brick]", "seat"]],
  checkout: [["[data-checkout-wedge-number]", "light"]],
  numline: [["[data-numline-mark-label]", "link"]],
  kakuro: [[".nkk-tile", "seat"]],
  numhunt: [[".ascend-coin", "lift"]],
  chain: [[".chain-spot", "link"]],
  whack: [["[data-game-arena] canvas", "strike"]],
  clayshoot: [["[data-game-arena] canvas", "level"]],
  cups: [["[data-cups-lamps] [data-lamp]", "light"]],
  snap: [["[data-snap-card]", "turn"]],
  blowfirst: [[".blw-orb", "lift"]],
  sprint: [["[data-sprint-track]", "link"]],
  truecolours: [["[data-tc-token]", "turn"]],
  spotdiff: [["[data-dt-paint-panel]", "light"]],
  pairmatch: [[".pairs-card", "turn"]],
  balltrack: [["[data-bt-rail]", "light"]],
  commonground: [[".ground-place", "lift"]],
  trio: [[".tr-face", "seat"]],
  unblock: [[".gl-car", "roll"]],
  blockparty: [[".bp-tile", "seat"]],
  pipes: [
    [".pipe-tile[data-lit]", "light"],
    [".pipe-tile", "light"],
  ],
  flow: [[".chroma-ball", "lift"]],
  iceslide: [["[data-skid-ball] .skid-ball-art", "roll"]],
  laser: [[".laser-gem", "light"]],
  gravity: [[".topsy-cup", "seat"]],
  rings: [[".tt-wheel", "light"]],
  sudoku: [[".killer-cell", "seat"]],
  tower: [[".tw-ring", "seat"]],
  tubes: [[".ptn-flask", "level"]],
  safe: [[".sf-dial", "turn"]],
  bomb: [[".bph-wire", "light"]],
  nonogram: [
    ['.mz-cell[data-mark="1"]', "seat"],
    [".mz-clue", "light"],
  ],
  flood: [[".fld-pot", "lift"]],
  tents: [[".camp-art", "level"]],
  shikaku: [[".shikaku-clue", "seat"]],
  lightup: [[".lu-face", "light"]],
  trail: [[".trb-stone", "lift"]],
  fences: [[".fences-peg", "link"]],
  fillomino: [[".rgn-num", "seat"]],
  bridges: [[".il-isle-face", "lift"]],
  queens: [[".cr-face", "seat"]],
  roundtrip: [["[data-town]", "lift"]],
  codebreaker: [
    ["[data-cb-peg]", "seat"],
    [".cbx-peg", "seat"],
  ],
  blueprint: [["[data-blu-cell]", "seat"]],
};

// Add to the piece's placement, never replace an in-flight drag, flip or board transform.
// A second, smaller recoil lets even a lone ball or key settle visibly.
function movement(kind: Motion, i: number, svg: boolean): Keyframe[] {
  const side = i % 2 ? -1 : 1;
  const steps = [0, 1, -0.32, 0.16, 0];
  return steps.map((k, n) => {
    const offset = [0, 0.24, 0.48, 0.7, 1][n]!;
    switch (kind) {
      case "light":
        return { offset, opacity: 1 - Math.abs(k) * 0.38 };
      case "lift":
        return { offset, translate: `0 ${-7 * k}px` };
      case "seat":
        return {
          offset,
          translate: `0 ${3 * k}px`,
          scale: svg ? "1" : `${1 + 0.035 * k} ${1 - 0.1 * k}`,
        };
      case "turn":
        return svg
          ? { offset, translate: `${side * 4 * k}px 0` }
          : { offset, rotate: `${side * 7 * k}deg` };
      case "level":
        return { offset, translate: `0 ${side * 4 * k}px` };
      case "roll":
        return { offset, translate: `${side * 5 * k}px 0` };
      case "strike":
        return { offset, translate: `0 ${k * 4}px`, scale: `${1 - k * 0.035}` };
      case "link":
        return { offset, translate: `${-3 * k}px ${-3 * k}px` };
    }
  });
}

/** The garden, warehouse and silk boards draw their pieces on one canvas. Read the
 * painter's own grid once. Only the small outlines move, never the canvas. */
function canvasMarks(type: string, stage: Element, marks: Element[]) {
  function mark(parent: Element, x: number, y: number, w: number, h: number, radius: string) {
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return;
    const rim = document.createElement("i");
    rim.setAttribute("aria-hidden", "true");
    rim.style.cssText = `position:absolute;left:${x - w / 2}%;top:${y - h / 2}%;width:${w}%;height:${h}%;border-radius:${radius};box-shadow:inset 0 0 0 2px var(--jz-gold),0 0 7px var(--jz-gold);pointer-events:none;opacity:0`;
    parent.appendChild(rim);
    marks.push(rim);
  }
  if (type === "maze") {
    const grid = stage.querySelector<HTMLElement>("[data-maze-board]");
    if (!grid) return;
    const cols = Number(grid.dataset["cols"]),
      rows = Number(grid.dataset["rows"]);
    const head = Number(grid.parentElement?.dataset["mazeHead"]);
    mark(
      grid,
      (100 * ((head % cols) + 0.5)) / cols,
      (100 * (Math.floor(head / cols) + 0.5)) / rows,
      90 / cols,
      90 / rows,
      "50%",
    );
  } else if (type === "push") {
    const canvas = stage.querySelector<HTMLCanvasElement>("canvas[data-crate-grid]");
    const board = canvas?.parentElement;
    if (!canvas || !board) return;
    const [cols, ox, oy, w, h] = canvas.dataset["crateGrid"]!.split(",").map(Number) as [
      number,
      number,
      number,
      number,
      number,
    ];
    for (const crate of board.querySelectorAll<HTMLElement>("[data-push-crate]")) {
      const cell = Number(crate.dataset["pushCrate"]);
      mark(
        board,
        (100 * (ox + ((cell % cols) + 0.5) * w)) / canvas.width,
        (100 * (oy + (Math.floor(cell / cols) + 0.5) * h)) / canvas.height,
        (86 * w) / canvas.width,
        (86 * h) / canvas.height,
        "14%",
      );
    }
  } else if (type === "untangle") {
    const board = stage.querySelector<HTMLElement>("[data-ut-layout][data-ut-dots]");
    if (!board) return;
    const [w, h, pad] = board.dataset["utLayout"]!.split(",").map(Number) as [number, number, number];
    for (const point of board.dataset["utDots"]!.split(" ").slice(0, 8)) {
      const [x, y] = point.split(".").map(Number) as [number, number];
      mark(
        board,
        (100 * (pad + (x / 1000) * (w - 2 * pad))) / w,
        (100 * (pad + (y / 1000) * (h - 2 * pad))) / h,
        4000 / w,
        4000 / h,
        "50%",
      );
    }
  }
}

export function playLastMove(type: string): () => void {
  const stage = document.querySelector("[data-game-stage]");
  const animations: Animation[] = [];
  const marks: Element[] = [];
  const stop = () => {
    for (const a of animations) a.cancel();
    for (const mark of marks) mark.remove();
  };
  if (!stage || !stage.animate) return stop;
  canvasMarks(type, stage, marks);
  if (marks.length) {
    marks.forEach((rim, i) => {
      const duration = marks.length === 1 ? LAST_MOVE_MS : 1050;
      const a = rim.animate(
        [
          { opacity: 0, scale: 0.75 },
          { opacity: 1, scale: 1, offset: 0.32 },
          { opacity: 0, scale: type === "push" ? 1.07 : 1.45 },
        ],
        {
          duration,
          delay: (i * (LAST_MOVE_MS - duration)) / Math.max(1, marks.length - 1),
          easing: "ease-out",
          composite: "replace",
        },
      );
      a.onfinish = () => rim.remove();
      animations.push(a);
    });
  }
  for (const [selector, kind] of parts[type] ?? []) {
    const pieces = Array.from(stage.querySelectorAll(selector));
    if (!pieces.length) continue;
    // Fan out from the pressed piece. With no focus (the clock or a drag), follow board order.
    const focused = !stage.contains(document.activeElement)
      ? -1
      : pieces.findIndex(
          (el) => el === document.activeElement || document.activeElement?.contains(el),
        );
    const count = Math.min(8, pieces.length);
    const first =
      focused < 0
        ? 0
        : Math.max(0, Math.min(pieces.length - count, focused - Math.floor(count / 2)));
    const sequence = pieces.slice(first, first + count);
    if (focused >= 0)
      sequence.sort(
        (a, b) => Math.abs(pieces.indexOf(a) - focused) - Math.abs(pieces.indexOf(b) - focused),
      );
    const duration = count === 1 ? LAST_MOVE_MS : 960;
    sequence.forEach((piece, i) => {
      // Pipeline and Turntable paint into a canvas. Their exact hit areas sit on top of it.
      let el = piece;
      if (type === "pipes" || type === "rings") {
        const rim = document.createElement("i");
        rim.setAttribute("aria-hidden", "true");
        rim.style.cssText = `position:absolute;inset:4%;border-radius:${type === "rings" ? "50%" : "14%"};box-shadow:inset 0 0 0 2px var(--jz-gold),inset 0 0 9px var(--jz-gold);pointer-events:none;opacity:0`;
        piece.appendChild(rim);
        marks.push(rim);
        el = rim;
      }
      const frames =
        el === piece
          ? movement(kind, i, piece instanceof SVGElement)
          : [{ opacity: 0 }, { opacity: 0.95 }, { opacity: 0 }];
      const a = el.animate(frames, {
        delay: (i * (LAST_MOVE_MS - duration)) / Math.max(1, count - 1),
        duration,
        easing: "ease-in-out",
        composite: kind === "light" ? "replace" : "add",
      });
      if (el !== piece) a.onfinish = () => el.remove();
      animations.push(a);
    });
    break;
  }
  return stop;
}

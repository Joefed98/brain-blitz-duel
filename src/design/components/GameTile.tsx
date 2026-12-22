import { Fragment, cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import type { PuzzleType } from "@/lib/duel/types";

import { GameMotif } from "./GameMotif";
import { Stars } from "./Stars";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * How a card's name fits its row (stage 12 T1, Joe: a long name shrinks to fit and is never cut with an ellipsis): one
 * line at the full size, then one line stepping down to 80 % (a one-word name then narrower on one line), then two lines (balanced) from 92 % down, then two lines
 * a little narrower on Archivo's width axis; never below 10 px (the CSS floor), a long word breaking where TILE_NAME_BREAKS says. The first step that fits wins;
 * the CSS estimate from the name's length is the first frame.
 */
export const TILE_NAME_STEPS: readonly (readonly [lines: 1 | 2, scale: number, stretch?: number, oneWord?: true])[] = [
  [1, 1],
  [1, 0.92],
  [1, 0.86],
  [1, 0.8],
  // A one-word name narrows on Archivo's width axis on its one line before it breaks mid-word (Joe's polish list,
  // 4 Dec 2026: "TESSEL-LATE" on the 104 px tiles, already at the 10 px floor). Names with spaces skip these.
  [1, 0.8, 112, true],
  [1, 0.8, 100, true],
  [2, 0.92],
  [2, 0.84],
  [2, 0.76],
  [2, 0.68],
  [2, 0.6],
  // Last: two lines a little narrower on Archivo's width axis (Don't Break the Chain on a 104 px tile).
  [2, 0.6, 112],
  [2, 0.6, 100],
];

/**
 * Where a long one-word name may break when it takes two lines (Joe's review of T1: never clipped, never "...", never
 * under 10 px; a name that won't fit takes two lines). Only words of 8 letters or more; every other name breaks at its
 * spaces. A break shows a hyphen at the end of the first line (drawn, never text: the name's text is unchanged).
 */
export const TILE_NAME_BREAKS: Readonly<Record<string, string>> = {
  Ballpark: "Ball|park",
  Blockzone: "Block|zone",
  Blueprint: "Blue|print",
  Checkout: "Check|out",
  Codebreaker: "Code|breaker",
  Counterweight: "Counter|weight",
  Cryptogrid: "Crypto|grid",
  Flightpath: "Flight|path",
  Gemstone: "Gem|stone",
  Grappler: "Grap|pler",
  Gridlock: "Grid|lock",
  Interlock: "Inter|lock",
  Labyrinth: "Laby|rinth",
  Lamplighter: "Lamp|lighter",
  Lightbender: "Light|bender",
  Loopline: "Loop|line",
  Matchmaker: "Match|maker",
  Minefield: "Mine|field",
  Operator: "Oper|ator",
  Pipeline: "Pipe|line",
  Polypotions: "Poly|potions",
  Roofbound: "Roof|bound",
  Roundabout: "Round|about",
  Slipstream: "Slip|stream",
  Solitaire: "Soli|taire",
  Spacewalk: "Space|walk",
  Strikeout: "Strike|out",
  Swapword: "Swap|word",
  Tessellate: "Tessel|late",
  Thirteen: "Thir|teen",
  Turntable: "Turn|table",
  Touchdown: "Touch|down",
  Wavefront: "Wave|front",
};

/**
 * A name with a soft hyphen at each long word's break (TILE_NAME_BREAKS), for a heading that wraps where it must
 * (the Games page's game of the day): it breaks there, with a hyphen, only when the word won't fit its line.
 */
export function softBreaks(name: string): string {
  return name
    .split(/(\s+)/)
    .map((w) => TILE_NAME_BREAKS[w]?.replace("|", "\u00AD") ?? w)
    .join("");
}

/** A name with its break points (TILE_NAME_BREAKS): a hyphen marker and a <wbr> inside each long word. */
function withBreaks(node: ReactNode): ReactNode {
  if (typeof node === "string") {
    const parts = node.split(/(\s+)/);
    if (!parts.some((w) => TILE_NAME_BREAKS[w])) return node;
    return parts.map((w, i) => {
      const at = TILE_NAME_BREAKS[w];
      if (!at) return w;
      const [a, b] = at.split("|");
      return (
        <Fragment key={i}>
          {a}
          <span aria-hidden="true" className="jz-tile-hy" />
          <wbr />
          {b}
        </Fragment>
      );
    });
  }
  if (Array.isArray(node)) return node.map((c, i) => <Fragment key={i}>{withBreaks(c as ReactNode)}</Fragment>);
  if (isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined)
    return cloneElement(node, undefined, withBreaks(node.props.children));
  return node;
}

/**
 * Fitting every card name at once (speed fix F2, Dec 2026, docs/audit-dec-2026/speed-and-smoothness.md): each name used
 * to fit itself in its own layout effect, writing a step's size and then reading its layout, step after step, so the
 * Games catalogue's ~100 tiles forced several hundred layouts in one task (1.1 s on a slow phone). Names asked for in
 * the same task are now fitted together: at each step every pending name takes the step's size (writes), then every
 * pending name is measured (reads), so a whole catalogue costs a layout or two a step. Each name ends on exactly the
 * step it would have reached alone (the tiles' sizes don't depend on their names), so what is drawn is unchanged.
 */
const fitQueue = new Map<HTMLElement, boolean>();
let fitScheduled = false;

/**
 * A fitted name's step and hyphens, remembered by its text and its row's width once the fonts are in (the same name in
 * a row of the same width always fits the same way), so a page drawn again (the Games tab revisited, Back from a game's
 * page, Shelves to All) sets each name at once with no measuring.
 */
interface Fitted {
  lines: 1 | 2;
  scale: number;
  stretch: number | undefined;
  hyphens: boolean[];
}
const fittedNames = new Map<string, Fitted>();
/**
 * Names measured at least once. A fresh name's first fit can land a step away from where it settles (a name at the edge
 * of its row lays out a hair differently on its first layout), and every name is fitted again once the fonts are ready,
 * which is where it ends. Only those settled answers are remembered, and given to fresh names: each name ends exactly
 * where it always did.
 */
const measuredNames = new WeakSet<HTMLElement>();
const fitKey = (el: HTMLElement): string | null => {
  // The exact width (rows a fraction of a pixel apart can fit a borderline name differently) and the tile's width
  // (the name is set in its container units); never the name's own box, which follows its step.
  const parent = el.parentElement;
  const row = parent?.getBoundingClientRect().width ?? 0;
  if (!parent || row <= 0) return null;
  // The name is sized in container units of its tile (9.2cqw), so the tile's width too.
  const tile = el.closest(".jz-tile")?.getBoundingClientRect().width ?? 0;
  return `${el.textContent ?? ""}|${row}|${tile}`;
};
const fontsLoaded = () => typeof document !== "undefined" && document.fonts?.status === "loaded";

function applyStep(el: HTMLElement, lines: number, scale: number, stretch: number | undefined): HTMLElement[] {
  el.dataset["lines"] = String(lines);
  el.style.setProperty("--tile-name-scale", String(scale));
  if (stretch) el.style.setProperty("--tile-name-stretch", `${stretch}%`);
  else el.style.removeProperty("--tile-name-stretch");
  const hys = [...el.querySelectorAll<HTMLElement>(".jz-tile-hy")];
  for (const hy of hys) delete hy.dataset["on"];
  return hys;
}

function requestFit(el: HTMLElement, oneWord: boolean): void {
  fitQueue.set(el, oneWord);
  if (fitScheduled) return;
  fitScheduled = true;
  // After this commit's layout effects (every tile of the page has asked by then), before the frame is painted.
  queueMicrotask(flushFits);
}

function flushFits(): void {
  fitScheduled = false;
  const jobs = [...fitQueue];
  fitQueue.clear();
  fitNames(jobs);
}

/** Whether the name fits on `lines` at its current step (reads only). */
function nameFits(el: HTMLElement, lines: number): boolean {
  if (lines === 1) {
    const range = document.createRange();
    range.selectNodeContents(el);
    // One line means one: a word wrapped at its break point is as wide as its longer half, so the width alone
    // passed a name drawn on two lines (Tessellate and Roundabout on the 104 px tiles, 4 Dec 2026).
    const tops = [...range.getClientRects()].filter((r) => r.width > 0).map((r) => r.top);
    const oneLine = tops.every((top) => Math.abs(top - tops[0]!) < 2);
    return oneLine && range.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5;
  }
  const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 0;
  return el.scrollWidth <= el.clientWidth + 0.5 && (lineHeight === 0 || el.scrollHeight <= lineHeight * lines + 1);
}

/** A long word broken over two lines shows a hyphen at the end of the first: whether this marker's word broke (reads only). */
function hyphenBroke(hy: HTMLElement): boolean {
  const next = hy.nextSibling?.nextSibling;
  if (!next || next.nodeType !== Node.TEXT_NODE || !next.textContent) return false;
  const range = document.createRange();
  range.setStart(next, 0);
  range.setEnd(next, 1);
  return range.getBoundingClientRect().top > hy.getBoundingClientRect().top + 2;
}

function fitNames(jobs: [HTMLElement, boolean][]): void {
  // Writes first, as each name used to: the first step on every name before anything is measured (a name at the edge
  // of its row can lay out a hair differently when measured first and resized after).
  const [firstLines, firstScale, firstStretch] = TILE_NAME_STEPS[0]!;
  for (const [el] of jobs) applyStep(el, firstLines, firstScale, firstStretch);
  // Reads: which names are on screen, and their rows' widths.
  const live = jobs.filter(([el]) => el.isConnected && el.getBoundingClientRect().width > 0).map(([el, oneWord]) => ({ el, oneWord, key: fitKey(el) }));
  // Names fitted before at this width: set at once (writes only).
  const remember = fontsLoaded();
  let pending: [HTMLElement, boolean][] = [];
  const keys = new Map<HTMLElement, string | null>();
  for (const { el, oneWord, key } of live) {
    const known = remember && key ? fittedNames.get(key) : undefined;
    if (!known) {
      pending.push([el, oneWord]);
      keys.set(el, key);
      continue;
    }
    const hys = applyStep(el, known.lines, known.scale, known.stretch);
    hys.forEach((hy, i) => {
      if (known.hyphens[i]) hy.dataset["on"] = "";
    });
  }
  const settled = new Set(pending.filter(([el]) => measuredNames.has(el)).map(([el]) => el));
  for (const [el] of pending) measuredNames.add(el);
  const settle = (el: HTMLElement, lines: 1 | 2, scale: number, stretch: number | undefined) => {
    const key = keys.get(el);
    if (!remember || !key || !settled.has(el)) return;
    const hyphens = [...el.querySelectorAll<HTMLElement>(".jz-tile-hy")].map((hy) => hy.dataset["on"] !== undefined);
    fittedNames.set(key, { lines, scale, stretch, hyphens });
  };
  let last: (typeof TILE_NAME_STEPS)[number] | null = null;
  for (const step of TILE_NAME_STEPS) {
    const [lines, scale, stretch, wordOnly] = step;
    if (pending.length === 0) return;
    const group = pending.filter(([, oneWord]) => !wordOnly || oneWord);
    if (group.length === 0) continue;
    last = step;
    // Writes: the step's size on every name, its hyphen markers off.
    const markers = group.map(([el]) => applyStep(el, lines, scale, stretch));
    // The markers, in each name's own order (a marker shown moves the words after it): the k-th of every name read,
    // then shown.
    const most = Math.max(0, ...markers.map((hys) => hys.length));
    for (let k = 0; k < most; k++) {
      const broke = markers.map((hys) => (hys[k] ? hyphenBroke(hys[k]!) : false));
      markers.forEach((hys, i) => {
        if (broke[i]) hys[k]!.dataset["on"] = "";
      });
    }
    // Reads: which names now fit; those stop here.
    const fitted = new Set(group.filter(([el]) => nameFits(el, lines)).map(([el]) => el));
    for (const el of fitted) settle(el, lines, scale, stretch);
    pending = pending.filter(([el]) => !fitted.has(el));
  }
  // A name that fits no step keeps the last one it took.
  if (last) for (const [el] of pending) settle(el, last[0], last[1], last[2]);
}

/** The card's name in the tile's bottom row: Archivo at its widest and heaviest, in capitals, fitted (TILE_NAME_STEPS). */
function TileName({ text, type }: { text: ReactNode; type: PuzzleType }) {
  const plain = nameText(text);
  const ref = useRef<HTMLSpanElement | null>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const oneWord = !/\s/.test(plain.trim());
    const fit = () => requestFit(el, oneWord);
    fit();
    let frame = 0;
    let width = el.parentElement?.clientWidth ?? 0;
    const resize = new ResizeObserver(() => {
      const w = el.parentElement?.clientWidth ?? 0;
      if (w === width) return;
      width = w;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    if (el.parentElement) resize.observe(el.parentElement);
    let live = true;
    document.fonts?.ready.then(() => live && fit()).catch(() => {});
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      fitQueue.delete(el);
    };
  }, [plain]);
  return (
    <span ref={ref} className="jz-tile-name" data-lines={plain.length > 12 ? "2" : "1"}>
      {withBreaks(text)}
      {/* A word joiner: the motif stays on the name's last line, just after its last word. */}
      <span className="jz-tile-motif-slot">
        {"\u2060"}
        <GameMotif type={type} size={12} className="jz-tile-motif" />
      </span>
    </span>
  );
}

/** The text of a name given as a node (a string, or the catalogue's span round one): what the fit is measured for. */
function nameText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((c) => nameText(c as ReactNode)).join("");
  if (node && typeof node === "object" && "props" in node) return nameText((node.props as { children?: ReactNode }).children);
  return "";
}

/**
 * A game's tile (DESIGN.md section 5): its tile scene in the 3 px category border (GameIcon), at S 56,
 * M 100 or L (full width: the icon at 56 beside the name). Optional `name`, `best` (a score line) and
 * `charge` (0–1, a thin gold bar under it). With `onClick` it is a button named exactly the game's name.
 *
 * `size="card"` (stage 12 T1, the approved v5 frame): the art filling a rounded square with the fine light edge, a
 * soft dark fade at the bottom, the mastery stars (`stars`) just above the name, and the name bottom left in Archivo
 * at its widest and heaviest, in capitals, fitted to its row (TileName: it shrinks, then takes two lines, and is never
 * cut), with the game's motif small just to its right in the family's bright colour. The frame is live markup, never
 * baked into the art.
 */
const PX = { s: 56, m: 100, l: 56, card: 160 } as const;

export function GameTile({
  type,
  size = "s",
  name,
  best,
  charge,
  iconSize,
  tileStyle,
  stars,
  starLevel,
  className,
  ...rest
}: {
  type: PuzzleType;
  size?: "s" | "m" | "l" | "card";
  /** The card's mastery stars by level. */
  stars?: { easy: boolean; classic: boolean; hard: boolean };
  /** The level the card is shown at (the catalogue's difficulty switch), marked on the stars. */
  starLevel?: "easy" | "classic" | "hard" | "expert" | undefined;
  name?: ReactNode;
  best?: ReactNode;
  charge?: number;
  /** An exact icon size where a screen keeps its own (44 on Practice rows). */
  iconSize?: number;
  /** Wave 2 E2: the player's equipped tile style (Practice only); none draws the tile exactly as before. */
  tileStyle?: string | null;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "name">) {
  if (size === "card") {
    const card = (
      <>
        <GameIcon type={type} size={iconSize ?? 160} tileStyle={tileStyle ?? null} />
        <span aria-hidden="true" className="jz-tile-fade" />
        <span className="jz-tile-card-foot">
          {stars ? <Stars levels={stars} current={starLevel} /> : null}
          {name !== undefined ? (
            <span className="jz-tile-name-row">
              <TileName text={name} type={type} />
            </span>
          ) : null}
        </span>
      </>
    );
    if (rest.onClick)
      return (
        <button type="button" data-jz="game-tile" data-size="card" data-interactive="" className={`jz-tile${className ? ` ${className}` : ""}`} {...rest}>
          {card}
        </button>
      );
    return (
      <span data-jz="game-tile" data-size="card" className={`jz-tile${className ? ` ${className}` : ""}`}>
        {card}
      </span>
    );
  }
  const body = (
    <>
      <GameIcon type={type} size={iconSize ?? PX[size]} tileStyle={tileStyle ?? null} />
      {name !== undefined || best !== undefined || charge !== undefined ? (
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {name !== undefined ? <span className="jz-tile-name">{name}</span> : null}
          {best !== undefined ? <span className="jz-tile-best">{best}</span> : null}
          {charge !== undefined ? (
            <span aria-hidden="true" className="jz-tile-charge">
              <span style={{ width: `${Math.round(Math.max(0, Math.min(1, charge)) * 100)}%` }} />
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );
  if (rest.onClick)
    return (
      <button type="button" data-jz="game-tile" data-size={size} data-interactive="" className={`jz-tile${className ? ` ${className}` : ""}`} {...rest}>
        {body}
      </button>
    );
  return (
    <span data-jz="game-tile" data-size={size} className={`jz-tile${className ? ` ${className}` : ""}`}>
      {body}
    </span>
  );
}

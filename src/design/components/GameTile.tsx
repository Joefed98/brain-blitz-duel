import { useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import type { PuzzleType } from "@/lib/duel/types";

import { GameMotif } from "./GameMotif";
import { Stars } from "./Stars";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * How a card's name fits its row (stage 12 T1, Joe: a long name shrinks to fit and is never cut with an ellipsis): one
 * line at the full size, then one line stepping down to 80 %, then two lines (balanced) from 92 % down, then three
 * lines as a last resort. The first step that fits wins; the CSS estimate from the name's length is the first frame.
 */
export const TILE_NAME_STEPS: readonly (readonly [lines: 1 | 2 | 3, scale: number])[] = [
  [1, 1],
  [1, 0.92],
  [1, 0.86],
  [1, 0.8],
  [2, 0.92],
  [2, 0.84],
  [2, 0.76],
  [2, 0.68],
  [2, 0.6],
  [3, 0.6],
];

/** The card's name in the tile's bottom row: Archivo at its widest and heaviest, in capitals, fitted (TILE_NAME_STEPS). */
function TileName({ text, type }: { text: ReactNode; type: PuzzleType }) {
  const plain = nameText(text);
  const ref = useRef<HTMLSpanElement | null>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fits = (lines: number) => {
      if (lines === 1) {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5;
      }
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 0;
      return el.scrollWidth <= el.clientWidth + 0.5 && (lineHeight === 0 || el.scrollHeight <= lineHeight * lines + 1);
    };
    const fit = () => {
      if (!el.isConnected || el.getBoundingClientRect().width <= 0) return;
      for (const [lines, scale] of TILE_NAME_STEPS) {
        el.dataset["lines"] = String(lines);
        el.style.setProperty("--tile-name-scale", String(scale));
        if (fits(lines)) return;
      }
    };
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
    };
  }, [plain]);
  return (
    <span ref={ref} className="jz-tile-name" data-lines={plain.length > 12 ? "2" : "1"}>
      {text}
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

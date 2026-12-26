import type { CSSProperties } from "react";

import { MOTIF_PARTS, type MotifKey } from "../game-motifs/motifs.data";
import { hasMotif, motifColour } from "@/lib/gameFrame/motif";

/** The sizes a motif is drawn at: 12 and 14 inside a line of small text, 16 to 24 in an icon slot, 28 inside the game header's ring (Hybrid A, Dec 2026). */
export type MotifSize = 12 | 14 | 16 | 18 | 20 | 24 | 28 | 40;

/**
 * One {__html} object per motif, made once (CLAUDE.md working rule 6: a fresh object each render makes React 19 rewrite
 * the svg on every clock tick).
 */
const MOTIF_HTML = new Map<MotifKey, { __html: string }>();
function motifHtml(key: MotifKey): { __html: string } {
  let html = MOTIF_HTML.get(key);
  if (!html) {
    html = {
      __html: MOTIF_PARTS[key].map(([d, eo]) => (eo ? `<path fill-rule="evenodd" d="${d}"/>` : `<path d="${d}"/>`)).join(""),
    };
    MOTIF_HTML.set(key, html);
  }
  return html;
}

/**
 * A game's motif (stage 12, PR 1; docs/design/game-motifs/README.md): its solid silhouette on the 24 px grid, filled
 * in the family colour (`--jz-motif-<family>`) unless `tone="inherit"` takes the text colour round it. Decorative
 * (`aria-hidden`): the game's name always sits beside it. Draws nothing for a game with no motif, so a placement never
 * shows an empty box. It takes the slot it is given and never grows a line: `size` is its whole box.
 */
export function GameMotif({
  type,
  size = 16,
  tone = "family",
  className,
  style,
  ...data
}: {
  type: string | undefined;
  size?: MotifSize;
  tone?: "family" | "inherit";
  className?: string;
  style?: CSSProperties;
  [data: `data-${string}`]: string | boolean | undefined;
}) {
  if (!hasMotif(type)) return null;
  return (
    <svg
      {...data}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      data-game-motif={type}
      className={className ? `jz-motif ${className}` : "jz-motif"}
      style={{ width: size, height: size, flex: "none", color: tone === "family" ? motifColour(type) : undefined, ...style }}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={motifHtml(type)}
    />
  );
}

import type { ReactNode } from "react";

import { GameMotif } from "@/design/components/GameMotif";
import { hasMotif, motifFallbackSrc } from "@/lib/gameFrame/motif";

import "./header-line.css";

/**
 * The header's game name (the header build, 30 Nov 2026; Joe's choice of version B): a quiet label at the top left, a short slim line in the category colour (2 x 14 px, the header's only category colour), a 14 px motif and 13 px
 * regular text in the muted colour (stage 12: the motif is the game's own, GameMotif at 16 px in the family colour, kept to the 14 px slot by a
 * -1 px margin; a game with no motif shows its tile scene there as before), one line, an ellipsis if it is too long (no active name needs it at 375). Never below 13 px and never
 * wrapped. `data-frame-name` stays on the text so the checks that judge the name still find it. The intro and the Cabinet panel keep
 * FrameName (GameFrame.tsx): this label is the live round's header only.
 */
export function FrameLabel({ type, title }: { type: string | undefined; title: ReactNode }) {
  const src = motifFallbackSrc(type);
  return (
    <span data-frame-label className="game-frame-label">
      <span data-frame-cat-line aria-hidden="true" className="game-frame-cat-line" />
      {hasMotif(type) ? (
        <GameMotif type={type} size={16} data-frame-motif className="game-frame-motif-svg" />
      ) : src ? (
        <img data-frame-motif src={src} alt="" width={14} height={14} className="game-frame-motif" />
      ) : null}
      <span data-frame-name className="game-frame-label-text">
        {title}
      </span>
    </span>
  );
}

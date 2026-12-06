import { useState } from "react";

import { tileSceneUrl } from "@/components/app/GameIcon";
import type { PuzzleType } from "@/lib/duel/types";

import { POSTER_ART } from "./posterArt.data";

/**
 * A game's poster render (stage 10 PR 10.9, 5 Dec 2026): the same scene and light rig as its v5 tile (stage 12,
 * scripts/shots/tile-scenes/v5.ts) photographed five times larger, so the game page's poster is sharp at full width
 * (public/posters/<type>.webp, `TILE_POSTER=1 bun scripts/shots/tile-scenes.ts`). Null for a game with none.
 */
export function posterUrl(type: string): string | null {
  const hash = POSTER_ART[type as PuzzleType];
  return hash ? `/posters/${type}.webp?v=${hash}` : null;
}

/**
 * The poster's art, the page's shared element (`data-game-icon`, the name transitions fly the tapped tile into):
 * the poster render edge to edge, or, for a game without one, its tile's art at the tile's own size on its family's
 * field, never stretched (and so with no signal: posters aren't kept offline).
 */
export function PosterArt({ type }: { type: PuzzleType }) {
  // Posters aren't kept for offline play (assets.ts keepPublicFile): one that can't load gives way to the tile.
  const [failed, setFailed] = useState<string | null>(null);
  const poster = posterUrl(type);
  const render = poster !== null && failed !== poster;
  const src = render ? poster : tileSceneUrl(type);
  return (
    <span className="gm-poster-art" data-game-icon={type} data-poster={render ? "render" : "tile"} aria-hidden="true">
      {src ? <img key={src} src={src} alt="" decoding="async" draggable={false} onError={render ? () => setFailed(poster) : undefined} /> : null}
    </span>
  );
}

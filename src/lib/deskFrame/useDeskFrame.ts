import { useEffect, useMemo, useSyncExternalStore } from "react";

import type { PuzzleType } from "@/lib/duel/types";
import { checkOverride } from "@/lib/checkOverride";

import { preloadDeskParts } from "@/components/deskFrame/lazy";

import { deskArtUrls, deskFrameOf, type DeskFrameSpec } from "./frames";
import { deskGeometry, type DeskGeometry } from "./geometry";

export interface DeskFrameNow {
  spec: DeskFrameSpec;
  at: DeskGeometry;
}

const sizeNow = () => (typeof window === "undefined" ? "0x0" : `${window.innerWidth}x${window.innerHeight}`);
function onResize(change: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
}
const never = () => () => {};
const noSize = () => "0x0";

/**
 * The framed game screen for this round, or null where the round keeps the plain arena: a phone or tablet, a screen that isn't
 * the live round, a game not turned on yet (frames.ts), a turned board, hidden panels, or a window too short for a side
 * board that can be read (geometry.ts). A page off a computer subscribes to nothing here.
 */
export function useDeskFrame(type: PuzzleType | undefined, on: boolean): DeskFrameNow | null {
  const spec = on && checkOverride<boolean>("__DUELZ_DESK_FRAME__") !== false ? deskFrameOf(type) : null;
  const size = useSyncExternalStore(spec ? onResize : never, spec ? sizeNow : noSize, noSize);
  return useMemo(() => {
    if (!spec) return null;
    const [w, h] = size.split("x").map(Number) as [number, number];
    const at = deskGeometry(w, h, spec.ratio);
    return at ? { spec, at } : null;
  }, [spec, size]);
}

/** The game's own pictures fetched while its intro is up (a computer only), so the round opens on its finished screen. */
export function usePreloadDeskFrame(type: PuzzleType | undefined, on: boolean): void {
  useEffect(() => {
    const spec = on ? deskFrameOf(type) : null;
    if (!spec || !deskGeometry(window.innerWidth, window.innerHeight, spec.ratio)) return;
    // Only a head start. If this fails, let the live screen request its parts as usual.
    void preloadDeskParts().catch(() => undefined);
    const images = deskArtUrls(spec).map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });
    return () => {
      for (const image of images) image.onload = null;
    };
  }, [type, on]);
}

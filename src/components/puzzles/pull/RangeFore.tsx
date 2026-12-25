/**
 * Where the range's gun, shells, launch marks and finish are drawn: over the arena, in the play region itself, so the
 * performance box (the region's own overlay) stands in front of them. On a computer they stay in the stage.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function RangeFore({ children }: { children: ReactNode }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [region, setRegion] = useState<Element | null>(null);
  useLayoutEffect(() => {
    setRegion(marker.current?.closest("[data-arcade-play]:not([data-layout]) [data-game-region]") ?? null);
  }, []);
  return (
    <>
      <span hidden ref={marker} />
      {region ? createPortal(children, region) : children}
    </>
  );
}

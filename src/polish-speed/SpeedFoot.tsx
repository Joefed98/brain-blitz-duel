import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Only the scenery crosses the clipped play column into the phone's
 * home-bar inset. The game, its input plane and the shared shell stay put. */
export function SpeedFoot({ children }: { children: ReactNode }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [screen, setScreen] = useState<Element | null>(null);
  useLayoutEffect(() => {
    setScreen(marker.current?.closest("[data-arcade-play]:not([data-layout])") ?? null);
  }, []);
  return (
    <>
      <span hidden ref={marker} />
      {screen ? createPortal(children, screen) : children}
    </>
  );
}

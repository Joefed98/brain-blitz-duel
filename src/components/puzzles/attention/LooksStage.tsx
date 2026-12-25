/**
 * The full-screen stage of the Attention games' December 2026 looks: the game's world fills the play area under the header
 * (looksStage.css), and what it draws is given its size in CSS px. Presentation only.
 */
import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

import "./looksStage.css";

export interface StageBox {
  w: number;
  h: number;
}

/** The size drawn before a first reading (a phone's play area; the checks' page has no layout). */
const FIRST: StageBox = { w: 390, h: 792 };

export function LooksStage({ children, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, "children"> & { children: (box: StageBox) => ReactNode; [data: `data-${string}`]: unknown }) {
  const el = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<StageBox | null>(null);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => {
      const w = Math.floor(d.clientWidth) || FIRST.w;
      const h = Math.floor(d.clientHeight) || FIRST.h;
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={el} data-looks-stage="" data-stage-column="2" {...rest}>
      {box ? children(box) : null}
    </div>
  );
}

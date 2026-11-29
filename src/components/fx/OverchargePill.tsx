import { useEffect, useRef, useState } from "react";

import { onOvercharge, type OcPhase } from "@/lib/feel/overcharge";
import { pilotLook } from "@/lib/feel/pilot";

/**
 * Overcharge's pill (lane C, set 2, O1; presentation only): "2× OVERCHARGE" with a bar draining over the 8 s window,
 * at the top of the play area just below the game's own scoreboard rows (pilot.ts FEEL_PILOT_LOOK), centred,
 * pointer-events none. It shows from the build-up (bar full) to the window's end; nothing in the markup otherwise.
 * The bar's length is set straight on the element each frame (no React render per frame). Mounted by FxLayer beside
 * its layer (the same box as the callouts).
 */
type Box = { x: number; y: number; w: number; h: number };

export function OverchargePill({ layer }: { layer: { current: HTMLElement | null } }) {
  const bar = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; phase: OcPhase } | null>(null);
  useEffect(
    () =>
      onOvercharge((v) => {
        if (v.phase === "idle") {
          setAt(null);
          return;
        }
        if (bar.current) bar.current.style.transform = `scaleX(${v.left.toFixed(3)})`;
        setAt((was) => {
          if (was && was.phase === v.phase) return was;
          const l = layer.current;
          const arena = document.querySelector<HTMLElement>("[data-game-stage] [data-game-arena]");
          if (!l || !arena) return was;
          const a = arena.getBoundingClientRect();
          const r = l.getBoundingClientRect();
          const box: Box = { x: a.left - r.left, y: a.top - r.top, w: a.width, h: a.height };
          return { x: box.x + box.w / 2, y: box.y + box.h * pilotLook(v.game).hudTop + 8, phase: v.phase };
        });
      }),
    [layer],
  );
  if (!at) return null;
  return (
    <div className="feel-oc" aria-hidden="true">
      <div className="feel-oc-pill" data-phase={at.phase} style={{ left: at.x, top: at.y }}>
        <span className="feel-oc-times">2×</span>
        <span className="feel-oc-word">OVERCHARGE</span>
        <span className="feel-oc-track">
          <span ref={bar} className="feel-oc-bar" />
        </span>
      </div>
    </div>
  );
}

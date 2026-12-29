/**
 * The Storm's strip between its world and the screen's foot (display only): the lanes and columns run on to the edge, as
 * signed. The game's own renderer paints it with each frame (storm2.renderer.ts `setStormFoot`); this only lays it out,
 * over the scene, taking no touches.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { STORM_H, STORM_W } from "@/lib/arcade/storm";
import { setStormFoot } from "@/lib/arcade/storm2.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

/** A taller gap than this is a computer's or a tablet's spare space, not the foot of a phone. */
const TALLEST = 60;

export function StormFoot() {
  const here = useRef<HTMLSpanElement | null>(null);
  const strip = useRef<HTMLCanvasElement | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(here.current?.closest<HTMLElement>("[data-arcade-play]") ?? null), []);
  useEffect(() => {
    const world = here.current?.closest<HTMLElement>("[data-game-arena]");
    const canvas = strip.current;
    if (!host || !world || !canvas || world.closest("[data-arena-rotor]")) return;
    const lay = () => {
      const w = world.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      const tall = h.bottom - w.bottom;
      const on = tall > 0.5 && tall <= TALLEST && w.width > 0;
      canvas.style.display = on ? "block" : "none";
      setStormFoot(null);
      if (!on) return;
      const ratio = arcadeCanvasRatio();
      canvas.width = Math.round(w.width * ratio);
      canvas.height = Math.ceil(tall * ratio);
      Object.assign(canvas.style, { left: `${w.left - h.left}px`, top: `${w.bottom - h.top}px`, width: `${w.width}px`, height: `${tall}px` });
      setStormFoot({ canvas, sx: (w.width * ratio) / STORM_W, sy: (w.height * ratio) / STORM_H });
    };
    const watch = new ResizeObserver(lay);
    watch.observe(world);
    watch.observe(host);
    lay();
    return () => {
      watch.disconnect();
      setStormFoot(null);
    };
  }, [host]);
  return (
    <>
      <span ref={here} hidden />
      {host ? createPortal(<canvas ref={strip} data-storm-foot="" aria-hidden="true" className="pointer-events-none absolute" style={{ zIndex: 1, display: "none" }} />, host) : null}
    </>
  );
}

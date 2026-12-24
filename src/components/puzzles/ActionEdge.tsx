import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { canvasRatio } from "@/lib/battery";
import { actionEdges } from "@/lib/arcade/actionFoot.renderer";

// The slot's background is static. Project only the moving scenery below the
// play canvas onto a separate, pointer-transparent surface in the clearance.
export function ActionEdge() {
  const anchor = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(anchor.current?.closest<HTMLElement>("[data-arcade-play]") ?? null);
  }, []);
  useEffect(() => {
    const node = layer.current;
    const stage =
      anchor.current?.parentElement?.querySelector<HTMLCanvasElement>('canvas[role="img"]');
    if (!node || !stage || !host || typeof ResizeObserver === "undefined") return;
    const resize = () => {
      const screen = host.getBoundingClientRect();
      const box = stage.getBoundingClientRect();
      const gap = screen.bottom - box.bottom;
      // Keep the original scenery on the desktop rotor and inset arenas.
      if (
        gap <= 0 ||
        !box.width ||
        Math.abs(screen.width - box.width) > 0.5 ||
        stage.closest("[data-arena-rotor]")
      ) {
        node.hidden = true;
        actionEdges.delete(stage);
        return;
      }
      const ratio = canvasRatio();
      node.width = Math.round(box.width * ratio);
      node.height = Math.ceil(gap * ratio);
      node.style.height = gap + "px";
      node.hidden = false;
      const ctx = node.getContext("2d");
      if (ctx) actionEdges.set(stage, ctx);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      actionEdges.delete(stage);
    };
  }, [host]);
  return (
    <>
      <span hidden ref={anchor} />
      {host &&
        createPortal(
          <canvas
            ref={layer}
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              width: "100%",
              height: 0,
              pointerEvents: "none",
              zIndex: 1,
            }}
          />,
          host,
        )}
    </>
  );
}

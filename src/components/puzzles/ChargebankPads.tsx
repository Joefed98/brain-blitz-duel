/**
 * Charge & Bank's two-thumb pads (Dec 2026; docs/arcade-standard/chargebank.md "Two thumbs"): the CHARGE pad, the
 * meters above it (a bigger CHARGE zone) and the BANK button laid over the world as real elements, each with its own
 * pointerdown, so a press on one lands while a finger is still down on the other (the arcade stage's canvas follows one
 * pointer at a time). Drawn by the canvas underneath (chargebank.renderer.ts): these are clear, placed in world
 * percentages exactly over the drawn rectangles. A press acts on the way down. Keys are the stage's own (unchanged).
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { CB_TOUCH_ZONES, CB_WORLD_H, CB_WORLD_W, type CbRect } from "@/lib/arcade/chargebank.renderer";

import { cbLook2Zones } from "@/lib/arcade/chargebankLook2.renderer";

export type ChargebankPress = "charge" | "bank";

const place = (r: CbRect): CSSProperties => ({
  position: "absolute",
  left: `${(r.x / CB_WORLD_W) * 100}%`,
  top: `${(r.y / CB_WORLD_H) * 100}%`,
  width: `${(r.w / CB_WORLD_W) * 100}%`,
  height: `${(r.h / CB_WORLD_H) * 100}%`,
  touchAction: "none",
  WebkitTouchCallout: "none",
  WebkitUserSelect: "none",
  userSelect: "none",
  background: "transparent",
  border: 0,
  padding: 0,
  borderRadius: 18,
});

/**
 * The overlay: `onPress` is called once per pointerdown on a zone (never while `locked`), with the event's own time (when the finger
 * landed, which a busy frame can't make late). With `look2` (bankRev 2's rounds)
 * the zones stand over the December 2026 look's controls, placed for the box's own shape by the function that draws them.
 */
export function ChargebankPads({ onPress, locked, look2 = false }: { onPress: (press: ChargebankPress, at: number) => void; locked: boolean; look2?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: CB_WORLD_W, h: CB_WORLD_H });
  useLayoutEffect(() => {
    const node = host.current;
    if (!node || !look2) return;
    const read = () => {
      const w = node.clientWidth;
      const h = node.clientHeight;
      if (w > 0 && h > 0) setBox((was) => (was.w === w && was.h === h ? was : { w, h }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, [look2]);
  const zones = look2
    ? cbLook2Zones(box.w, box.h).map((z) => ({ ...z, rect: { x: z.rect.x * CB_WORLD_W, y: z.rect.y * CB_WORLD_H, w: z.rect.w * CB_WORLD_W, h: z.rect.h * CB_WORLD_H } }))
    : CB_TOUCH_ZONES;
  return (
    <div ref={host} data-chargebank-pads="" className="pointer-events-none absolute inset-0">
      {zones.map((zone, i) =>
        zone.label ? (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            aria-label={zone.label}
            data-chargebank-pad={zone.key}
            disabled={locked}
            className="pointer-events-auto"
            style={place(zone.rect)}
            onPointerDown={(event) => {
              event.preventDefault();
              if (!locked) onPress(zone.key, event.timeStamp);
            }}
            onContextMenu={(event) => event.preventDefault()}
          />
        ) : (
          <div
            key={i}
            aria-hidden="true"
            data-chargebank-pad={`${zone.key}-zone`}
            className="pointer-events-auto"
            style={place(zone.rect)}
            onPointerDown={(event) => {
              event.preventDefault();
              if (!locked) onPress(zone.key, event.timeStamp);
            }}
            onContextMenu={(event) => event.preventDefault()}
          />
        ),
      )}
    </div>
  );
}

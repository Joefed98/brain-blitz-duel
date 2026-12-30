import { memo, useRef, useState, type PointerEvent } from "react";
import type { ChainNode } from "@/lib/duel/types";
import { chainHit, type ChainFieldPlaces } from "./chainField";
import { charmBox, charmUrl } from "./charmArt";

type Stroke = {
  pointer: number;
  made: number;
  field: ChainFieldPlaces;
  x: number;
  y: number;
};

/**
 * The press counts immediately. A player who has already spotted a second
 * charm may lift directly on it. No path sampling and no charge for flying
 * over decoys. Changing board, breaking or resizing invalidates the lift.
 * A stationary finger can never collect a new row in the same slot.
 */
export const PairField = memo(function PairField({
  nodes,
  field,
  width,
  height,
  mask,
  locked,
  bad,
  pulse,
  made,
  pick,
  tilt,
}: {
  nodes: readonly ChainNode[];
  field: ChainFieldPlaces | null;
  width: number;
  height: number;
  mask: number;
  locked: boolean;
  bad: number | null;
  pulse: number | null;
  made: number;
  pick: (index: number) => void;
  tilt: (node: ChainNode) => number;
}) {
  const hand = useRef<Stroke | null>(null);
  const [over, setOver] = useState(-1);
  const hit = field ? Math.max(44, Math.round(field.size)) : 44;
  const art = charmBox(field?.size ?? 44);
  const used = (index: number) => (mask & (1 << index)) !== 0;
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) * width) / box.width,
      y: ((event.clientY - box.top) * height) / box.height,
    };
  };
  const cancel = () => {
    hand.current = null;
    setOver(-1);
  };
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (locked || !field || event.button !== 0) return;
    event.preventDefault();
    cancel();
    const at = point(event);
    const i = chainHit(field, at.x, at.y);
    if (i < 0 || used(i)) return;
    hand.current = { ...at, pointer: event.pointerId, made, field };
    // Keyboard and saved demo presses are synthetic and have no OS capture.
    if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
    pick(i);
  };
  const landing = (event: PointerEvent<HTMLDivElement>, release: boolean) => {
    const start = hand.current;
    if (!start || event.pointerId !== start.pointer) return;
    if (release) cancel();
    if (locked || !field || field !== start.field || made !== start.made + 1) return;
    const at = point(event);
    const i =
      Math.hypot(at.x - start.x, at.y - start.y) < hit * 0.68
        ? -1
        : chainHit(field, at.x, at.y, true);
    const target = i >= 0 && !used(i) ? i : -1;
    if (!release) setOver(target);
    else if (target >= 0) pick(target);
  };
  return (
    <div
      data-play-area=""
      data-game-arena="tall"
      className="chain-field"
      data-chain-pairs=""
      onPointerDownCapture={down}
      onPointerMove={(e) => landing(e, false)}
      onPointerUp={(e) => landing(e, true)}
      onLostPointerCapture={(e) => {
        if (e.pointerId === hand.current?.pointer) cancel();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId === hand.current?.pointer) cancel();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {field
        ? nodes.map((node, index) => (
            <button
              key={index}
              type="button"
              disabled={locked || used(index)}
              aria-label={node.colour.toLowerCase() + " " + node.shape}
              data-pointer-index={index}
              data-linked={used(index) ? "" : undefined}
              data-wrong={bad === index ? "" : undefined}
              data-chain-aim={!locked && over === index ? "" : undefined}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                event.stopPropagation();
                if (!event.repeat && !locked && !used(index)) pick(index);
              }}
              onClick={(event) => {
                if (event.detail === 0 && event.isTrusted && !locked && !used(index)) pick(index);
              }}
              className={pulse === index ? "chain-spot is-hit" : "chain-spot"}
              style={{
                width: hit,
                height: hit,
                left: field.places[index]!.x - hit / 2,
                top: field.places[index]!.y - hit / 2,
              }}
            >
              <img
                src={charmUrl(node.shape, node.colour)}
                alt=""
                aria-hidden="true"
                draggable={false}
                style={{
                  left: hit / 2 - art.cx,
                  top: hit / 2 - art.cy,
                  width: art.w,
                  height: art.h,
                  transformOrigin: art.cx + "px " + art.cy + "px",
                  transform: "rotate(" + tilt(node) + "deg)",
                }}
              />
              {used(index) ? (
                <svg className="chain-got" viewBox="0 0 20 20" aria-hidden>
                  <circle cx="10" cy="10" r="9" fill="#ffcf4a" stroke="#091729" strokeWidth="1.5" />
                  <path
                    d="m5.5 10 3 3.1 6-6.3"
                    fill="none"
                    stroke="#091729"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : null}
            </button>
          ))
        : null}
    </div>
  );
});

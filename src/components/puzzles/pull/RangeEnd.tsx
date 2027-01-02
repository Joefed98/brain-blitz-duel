/** Pull!'s signed finishes over the whole range, its gun and its shells: one canvas, drawn only while a round is ending. */
import { useEffect, useRef } from "react";

import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { drawClayEnd } from "@/lib/arcade/clayRange.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

/** `from` gives the last broken clay's place and width, screen px (null: none). */
export function RangeEnd({ from, close }: { close: boolean; from: () => { x: number; y: number; w: number } | null }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const fromRef = useRef(from);
  fromRef.current = from;
  useEffect(() => {
    let frame = 0, drawn = "";
    const start = fromRef.current();
    // On a computer the range runs past the play column to the scene's own edges, and the evening goes with it.
    const scene = canvas.current?.closest<HTMLElement>("[data-arcade-play][data-layout]");
    const across = () => {
      const node = canvas.current, column = node?.parentElement?.getBoundingClientRect(), whole = scene?.getBoundingClientRect();
      if (!node || !column || !whole) return;
      node.style.left = `${whole.left - column.left}px`;
      node.style.width = `${whole.width}px`;
    };
    across();
    window.addEventListener("resize", across);
    const loop = () => {
      frame = arenaFrame(loop);
      const node = canvas.current, moment = roundEndNow("clayshoot"), box = node?.getBoundingClientRect();
      if (!node || !moment || !box || box.width < 2) return;
      const p = moment.phase === "finish" ? roundEndProgress(moment, performance.now()) : 1, ratio = arcadeCanvasRatio();
      const w = Math.round(box.width), h = Math.round(box.height), key = `${w}x${h}@${ratio}:${p}:${moment.outcome.result}`;
      // The settled frame is drawn once.
      if (key === drawn) return;
      drawn = key;
      const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
      if (node.width !== pw || node.height !== ph) {
        node.width = pw;
        node.height = ph;
      }
      const c = node.getContext("2d");
      if (!c) return;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      drawClayEnd(c, w, h, moment.outcome, p, start ? { ...start, x: start.x - box.left, y: start.y - box.top } : null, ratio, close);
    };
    loop();
    return () => {
      window.removeEventListener("resize", across);
      cancelArenaFrame(loop, frame);
    };
  }, [close]);
  return <canvas ref={canvas} className="pull-end" aria-hidden="true" />;
}

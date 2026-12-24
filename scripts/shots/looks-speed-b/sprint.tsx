import { useEffect, useRef, useState } from "react";

import { SprintBox, SprintDistance, SprintFinishWords } from "@/puzzles/sprintLook";
import { drawSprintScene, loadSprintCaptain, sprintView } from "@/puzzles/sprintLook.renderer";
import "@/puzzles/sprint.css";
import type { Scene, SceneArgs } from "../looks-speed-b-page";

/** What each picture shows: the metres run, how far off the next hurdle is and its take-off window (metres before it). */
const PLAY: Record<string, { pos: number; ahead: number; strip: [number, number] }> = {
  easy: { pos: 45, ahead: 3.71, strip: [3, 0.4] },
  normal: { pos: 60, ahead: 3.6, strip: [2.4, 0.6] },
  hard: { pos: 48, ahead: 3.4, strip: [2, 0.7] },
  expert: { pos: 52, ahead: 3.28, strip: [1.7, 0.8] },
};

function Screen({ level, view, at }: SceneArgs) {
  const box = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ w: 390, h: 792 });
  const p = PLAY[level]!;
  const end = view !== "play";
  const win = view.endsWith("win");
  const boxed = view.startsWith("box");
  const pos = !end ? p.pos : win ? (at === 0 ? 99 : 100.95) : 96;
  useEffect(() => setSize({ w: box.current!.clientWidth, h: box.current!.clientHeight }), []);
  useEffect(() => {
    loadSprintCaptain(() => {
      const c = canvas.current!;
      const ratio = devicePixelRatio;
      c.width = size.w * ratio;
      c.height = size.h * ratio;
      const ctx = c.getContext("2d")!;
      ctx.scale(ratio, ratio);
      const L = sprintView(size.w, size.h);
      drawSprintScene(ctx, L, {
        pos, pose: "run", lean: 0, air: 0, dust: false,
        hurdles: end ? [] : [{ at: p.pos + p.ahead, fallen: 0 }],
        strip: end ? null : [p.pos + p.ahead - p.strip[0], p.pos + p.ahead - p.strip[1]],
        finish: end && !(win && at === 0) ? { win, p: boxed ? 1 : at, metres: 96 } : null,
      }, ratio);
      if (box.current!.clientHeight === size.h) document.body.dataset.ready = "1";
    });
  }, [size]);
  const L = sprintView(size.w, size.h);
  return (
    <div className="sprint-stage">
      <div className="sprint-world" ref={box}>
        <canvas ref={canvas} className="sprint-canvas" style={{ width: size.w, height: size.h }} />
        <SprintDistance metres={Math.min(100, Math.floor(pos))} />
        {end && at > 0 ? (
          <div style={win ? { position: "absolute", inset: `${Math.round(L.lanes[5]!.y + L.lanes[5]!.h * 1.5)}px 0 auto` } : undefined}>
            <SprintFinishWords won={win} dip="0.32" short={4} now />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function sprintScene(args: SceneArgs): Scene {
  return {
    screen: <Screen {...args} />,
    box: <SprintBox />,
    parts: { win: [["Finish", 150], ["Adjusted time", 30], ["Hurdles", 10], ["Rhythm", 10]], loss: [["Distance in rhythm", 125], ["Finish and bonuses", 0]] },
    line: { win: "10.58 s after the dip", loss: "4 m short at the buzzer" },
  };
}

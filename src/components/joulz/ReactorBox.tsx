/** The Reactor's performance box: the words on its instrument (src/lib/arcade/reactor2Box.renderer.ts). */
import { useCallback, useRef } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { JoulzBoxFrame } from "@/lib/arcade/joulzBox.renderer";
import { paintReactorBox, REACTOR_BOX as B, REACTOR_BOX_INK, type ReactorBoxTone } from "@/lib/arcade/reactor2Box.renderer";

import { BoxButton, BoxLine, BoxScore, BoxWords, JoulzBox, partFigure, partName } from "./JoulzBox";

export function ReactorBox() {
  const now = usePerformanceBox();
  const tone: ReactorBoxTone = now.outcome.result === "win" ? "win" : now.outcome.cause === "clock" ? "time" : "heat";
  const seen = useRef<{ tone: ReactorBoxTone; figures: string[] }>({ tone, figures: [] });
  seen.current = { tone, figures: now.parts.slice(0, 4).map(partFigure) };
  const paint = useCallback((c: CanvasRenderingContext2D, frame: JoulzBoxFrame) => paintReactorBox(c, frame, seen.current.tone, seen.current.figures), []);
  return (
    <JoulzBox game="reactor" width={B.w} height={B.h} paint={paint}>
      {(box, done) => (
        <>
          <BoxScore box={box} x={B.dial.x} y={B.dial.y - 6} width={104} colour={B.figure} />
          {box.parts.slice(0, 4).map((part, i) => {
            const name = partName(part);
            const cell = B.cells[i]!;
            const at = name.indexOf(" ");
            return (
              <p key={part.name}>
                <BoxWords x={cell.x + cell.w / 2} y={261} width={cell.w} size={12} stretch={at < 0 ? 84 : 92} colour={B.label} hidden={part.shown === null}>
                  {at < 0 ? name : (
                    <span className="block" style={{ lineHeight: 1.12 }}>
                      {name.slice(0, at)}
                      <br />
                      {name.slice(at + 1)}
                    </span>
                  )}
                </BoxWords>
                <span className="sr-only">{partFigure(part)}</span>
              </p>
            );
          })}
          <BoxLine box={box} x={B.line.x + B.line.w / 2} y={B.line.y + 27} width={B.line.w - 24} size={14} colour={REACTOR_BOX_INK[tone]} lit={done} />
          <BoxButton box={box} x={B.button.x} y={B.button.y} width={B.button.w} height={B.button.h - 2} size={16} colour={B.figure} lit={done} />
        </>
      )}
    </JoulzBox>
  );
}

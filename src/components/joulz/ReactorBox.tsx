/** The Reactor's performance box: the words on its instrument (src/lib/arcade/reactor2Box.renderer.ts). */
import { useCallback, useRef, useSyncExternalStore } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { JoulzBoxFrame } from "@/lib/arcade/joulzBox.renderer";
import { paintReactorBox, REACTOR_BOX as B, REACTOR_BOX_INK, type ReactorBoxTone } from "@/lib/arcade/reactor2Box.renderer";

import { BoxButton, BoxLine, BoxScore, BoxWords, JoulzBox, partFigure, partName } from "./JoulzBox";

/** A short phone (375x667): the signed box is drawn this much smaller there, its words never under 12 px. */
const SHORT = "(max-height: 720px)";
const SHORT_SCALE = 0.93;
const watchShort = (changed: () => void) => {
  const query = window.matchMedia(SHORT);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

export function ReactorBox() {
  const scale = useSyncExternalStore(watchShort, () => window.matchMedia(SHORT).matches, () => false) ? SHORT_SCALE : 1;
  const label = 12 / scale;
  const now = usePerformanceBox();
  const tone: ReactorBoxTone = now.outcome.result === "win" ? "win" : now.outcome.cause === "clock" ? "time" : "heat";
  const seen = useRef<{ tone: ReactorBoxTone; figures: string[] }>({ tone, figures: [] });
  seen.current = { tone, figures: now.parts.slice(0, 4).map(partFigure) };
  const paint = useCallback((c: CanvasRenderingContext2D, frame: JoulzBoxFrame) => paintReactorBox(c, frame, seen.current.tone, seen.current.figures), []);
  return (
    <JoulzBox game="reactor" width={B.w} height={B.h} paint={paint} scale={scale}>
      {(box, done) => (
        <>
          <BoxScore box={box} x={B.dial.x} y={B.dial.y - 6} width={104} colour={B.figure} />
          {box.parts.slice(0, 4).map((part, i) => {
            const name = partName(part);
            const cell = B.cells[i]!;
            const at = name.indexOf(" ");
            return (
              <p key={part.name}>
                <BoxWords x={cell.x + cell.w / 2} y={261} width={cell.w} size={label} stretch={(at < 0 ? 84 : 92) * scale} colour={B.label} hidden={part.shown === null && part.text === ""}>
                  {at < 0 ? name : (
                    <span className="block" style={{ lineHeight: 1.12 }}>
                      {name.slice(0, at)}
                      <br />
                      {name.slice(at + 1)}
                    </span>
                  )}
                </BoxWords>
                {part.shown === null && part.text !== "" ? (
                  // A run with no hands on the keys stores its parts in words ("12 / 60"): shown as stored.
                  <BoxWords x={cell.x + cell.w / 2} y={229.5} width={cell.w} size={14} colour={B.figure}>{part.text}</BoxWords>
                ) : (
                  <span className="sr-only">{partFigure(part)}</span>
                )}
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

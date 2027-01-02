/** Circuit Duel's performance box: the words on its chips (src/lib/arcade/circuit2Box.renderer.ts), one for each part (three before circuitRev 3, four on it). */
import { useCallback, useRef } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { CIRCUIT_BOX as B, circuitChips, paintCircuitBox } from "@/lib/arcade/circuit2Box.renderer";
import type { JoulzBoxFrame } from "@/lib/arcade/joulzBox.renderer";

import { BoxButton, BoxLine, BoxScore, BoxWords, JoulzBox, partFigure, partSays, partName } from "./JoulzBox";

export function CircuitBox() {
  const now = usePerformanceBox();
  const figures = useRef<string[]>([]);
  figures.current = now.parts.slice(0, 4).map(partFigure);
  const paint = useCallback((c: CanvasRenderingContext2D, frame: JoulzBoxFrame) => paintCircuitBox(c, frame, figures.current), []);
  return (
    <JoulzBox game="circuit" width={B.w} height={B.h} paint={paint}>
      {(box, done) => (
        <>
          <BoxScore box={box} x={B.score.x} y={B.score.y} width={140} colour={B.figure} />
          {box.parts.slice(0, 4).map((part, i) => {
            const name = partName(part);
            const chip = circuitChips(box.parts.length)[i]!;
            const says = partSays(part, 20);
            return (
              <p key={part.name}>
                <BoxWords x={chip.x + chip.w / 2} y={chip.y + chip.h * 0.72} width={chip.w - 14} size={name.length > 13 ? 12 : 13} colour={B.figure} hidden={says.hidden || (!done && !box.score.shown)}>{name}</BoxWords>
                {part.shown === null ? <BoxWords x={chip.x + chip.w / 2} y={chip.y + chip.h * 0.415} width={chip.w - 8} size={says.size} weight={900} colour={B.figure}>{says.text}</BoxWords> : <span className="sr-only">{says.text}</span>}
              </p>
            );
          })}
          <BoxLine box={box} x={B.line.x} y={B.line.y} width={B.line.w} size={13} colour="#D6F3FA" lit={done} />
          <BoxButton box={box} x={B.button.x} y={B.button.y - 2} width={B.button.w} height={B.button.h + 4} size={16} colour="#1A1206" lit={done} />
        </>
      )}
    </JoulzBox>
  );
}

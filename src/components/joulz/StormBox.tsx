/** The Storm's performance box: the words over the storm watch's gauge (src/lib/arcade/storm2Box.renderer.ts). */
import { STORM_BOX, paintStormBox } from "@/lib/arcade/storm2Box.renderer";

import { BoxButton, BoxLine, BoxScore, BoxWords, JoulzBox, partSays, partName } from "./JoulzBox";

export function StormBox() {
  return (
    <JoulzBox game="storm" width={STORM_BOX.w} height={STORM_BOX.h} paint={paintStormBox}>
      {(box, done) => (
        <>
          <BoxScore box={box} x={STORM_BOX.score.x} y={STORM_BOX.score.y} width={112} colour={STORM_BOX.readout} />
          {box.parts.slice(0, 3).map((part, i) => {
            const name = partName(part);
            const [x, y] = STORM_BOX.dials[i]!;
            const says = partSays(part, 22, 12);
            return (
              <p key={part.name}>
                <BoxWords x={x} y={y - 8} width={66} size={says.size} weight={900} colour={STORM_BOX.figure}>{says.text}</BoxWords>
                <BoxWords x={x} y={y + 11} width={70} size={12.5} colour={STORM_BOX.label} hidden={says.hidden}>{name}</BoxWords>
              </p>
            );
          })}
          <BoxLine box={box} x={STORM_BOX.line.x} y={STORM_BOX.line.y} width={STORM_BOX.line.w} colour={STORM_BOX.label} lit={done} />
          <BoxButton box={box} {...pick(STORM_BOX.button)} colour={STORM_BOX.ink} lit={done} />
        </>
      )}
    </JoulzBox>
  );
}
const pick = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => ({ x, y, width: w, height: h });

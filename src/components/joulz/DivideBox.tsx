/** The Divide's performance box: the words on its gold plates (src/lib/arcade/divide2Box.renderer.ts). */
import { DIVIDE_BOX as B, divideBoxPlates, paintDivideBox } from "@/lib/arcade/divide2Box.renderer";

import { BoxButton, BoxLine, BoxWords, JoulzBox, partSays, partName } from "./JoulzBox";

export function DivideBox() {
  return (
    <JoulzBox game="divide" width={B.w} height={B.h} paint={paintDivideBox}>
      {(box, done) => {
        const plates = divideBoxPlates(box.parts.length);
        const waiting = box.score.shown === null || box.score.pending;
        return (
          <>
            <BoxWords x={B.main.x + B.main.w / 2} y={B.main.y + B.main.h / 2 - 1} width={B.main.w - 16} size={waiting ? 20 : 62} weight={900} stretch={waiting ? 100 : 122} colour={B.ink}>
              <strong>{box.score.text}</strong>
            </BoxWords>
            {box.parts.slice(0, plates.length).map((part, i) => {
              const name = partName(part);
              const b = plates[i]!;
              const says = partSays(part, 25);
              const tall = i === 0 ? 5 : 0;
              const two = name.length > 15;
              const hidden = says.hidden || (!done && !box.score.shown);
              return (
                <p key={part.name}>
                  <BoxWords x={b.x + b.w / 2} y={b.y + (two ? 22 : 26) + tall} width={b.w - 12} size={says.size} weight={900} stretch={112} colour={B.ink} hidden={hidden}>{says.text}</BoxWords>
                  <BoxWords x={b.x + b.w / 2} y={b.y + (two ? 49 : 48) + tall} width={b.w - 6} size={name.length > 12 ? 12 : 12.5} colour={B.ink} hidden={hidden}>
                    {two ? <PartInTwo name={name} /> : name}
                  </BoxWords>
                </p>
              );
            })}
            <BoxLine box={box} x={B.line.x + B.line.w / 2} y={B.line.y + B.line.h / 2 - 2} width={B.line.w - 26} size={13.5} colour={B.ink} lit={done} />
            <BoxButton box={box} x={B.button.x} y={B.button.y} width={B.button.w} height={B.button.h - 2} size={18} colour={B.light} lit={done} />
          </>
        );
      }}
    </JoulzBox>
  );
}

/** A long name on two lines, its last word under the rest (never cut). */
function PartInTwo({ name }: { name: string }) {
  const at = name.lastIndexOf(" ");
  return (
    <span className="block" style={{ lineHeight: 1.02 }}>
      {name.slice(0, at)}
      <br />
      {name.slice(at + 1)}
    </span>
  );
}

/** Charge & Bank's performance box: the words on the vault's door (src/lib/arcade/chargebank2Box.renderer.ts). */
import { CHARGEBANK_BOX as B, paintChargebankBox } from "@/lib/arcade/chargebank2Box.renderer";

import { BoxButton, BoxLine, BoxScore, BoxWords, JoulzBox, partSays, partName } from "./JoulzBox";

export function ChargebankBox() {
  return (
    <JoulzBox game="chargebank" width={B.w} height={B.h} paint={paintChargebankBox}>
      {(box, done) => (
        <>
          <BoxScore box={box} x={B.score.x} y={B.score.y} width={84} colour={B.figure} />
          {box.score.shown !== null && !box.score.pending ? (
            <BoxWords x={B.score.x} y={B.score.y} width={B.score.w} size={B.score.size} weight={900} colour={B.figure}>{String(box.score.shown)}</BoxWords>
          ) : null}
          {box.parts.slice(0, 2).map((part, i) => {
            const name = partName(part);
            const [x, y] = B.plates[i]!;
            const says = partSays(part, 21);
            return (
              <p key={part.name}>
                <BoxWords x={x} y={y - 10.5} width={B.plate.w - 8} size={name.length > 13 ? 12 : 13} colour={B.label} hidden={says.hidden}>{name}</BoxWords>
                <BoxWords x={x} y={y + 11.5} width={B.plate.w - 8} size={says.size} weight={900} colour={B.figure}>{says.text}</BoxWords>
              </p>
            );
          })}
          <BoxLine box={box} x={B.line.x} y={B.line.y} width={B.line.w} size={13} colour={B.figure} lit={done} />
          <BoxButton box={box} x={B.button.x} y={B.button.y - 5} width={B.button.w} height={B.button.h + 10} size={16} colour={B.figure} lit={done} />
        </>
      )}
    </JoulzBox>
  );
}

/**
 * The performance boxes of Fragile and Bring It Down (the signed new-games stage 2c boxes, Dec 2026): a globe of frosted
 * glass hung with ice, and a concrete tower with its middle floors open on the dusk. One layout on two objects, both baked pictures. Every
 * figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { ACTION_ART } from "@/lib/arcade/actionArt.data";
import { BoxVeil } from "./boxVeil";
import "./lightBoxes.css";

function LightBox({ game }: { game: "fragile" | "bringdown" }) {
  const box = usePerformanceBox();
  const words = !/^[−-]?\d+$/.test(box.score.text);
  return (
    <>
      <BoxVeil still={box.still} />
      <div className="light-box" data-game={game} data-light-box="" data-still={box.still ? "" : undefined} data-arriving={box.stage === "arriving" ? "" : undefined}>
        <img src={`/action/${game}/box.webp?v=${ACTION_ART[`${game}/box`]}`} alt="" />
        <div>
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          <ul>
            {box.parts.map((part) => (
              <li key={part.name} {...boxRow(part, box.stage)}>
                <span>{part.name}</span>
                <span>
                  <b>{boxFigure(part, box.stage)}</b>
                  {part.max && part.shown !== null ? <small>of {part.max}</small> : null}
                </span>
              </li>
            ))}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
        </div>
      </div>
    </>
  );
}

export const FragileBox = () => <LightBox game="fragile" />;
export const BringdownBox = () => <LightBox game="bringdown" />;

/**
 * Double Take's performance box, the signed "brass lens" (Dec 2026): two lenses, each on its own part of the scene, slide
 * together into one brass telescope lens and the score comes into focus in it. Every figure comes from
 * `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { canvasRatio } from "@/lib/battery";
import type { PaintSceneId } from "@/lib/duel/doubleTakePainted";
import { drawScene, SCENE_SETS, type Point } from "./doubleTakePictures";
import "./doubleTakeBox.css";

const ARRIVE_MS = 900;
interface SpotPicture {
  scene: PaintSceneId;
  changes: readonly string[];
}
/** The picture the round ended on, which the lenses look at. */
let ended: SpotPicture = { scene: "harbour", changes: [] };
export function showSpotPicture(p: SpotPicture): void {
  ended = p;
}

/** What each lens is on, in world units: the lamp, the far side, the whole scene. */
const VIEWS: Readonly<Record<PaintSceneId, readonly [Point, Point]>> = {
  harbour: [{ x: 58, y: 78 }, { x: 310, y: 150 }],
  market: [{ x: 214, y: 104 }, { x: 330, y: 122 }],
  camp: [{ x: 226, y: 170 }, { x: 318, y: 70 }],
};

/** A round window on the scene: `span` world units across, centred on `at`. */
function Glass({ picture, at, span, size }: { picture: SpotPicture; at: Point; span: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const ratio = canvasRatio();
    c.width = c.height = Math.round(size * ratio);
    const k = c.width / span;
    g.setTransform(k, 0, 0, k, (span / 2 - at.x) * k, (span / 2 - at.y) * k);
    drawScene(g, picture.scene, picture.changes, SCENE_SETS[picture.scene].kind);
  }, [picture, at, span, size]);
  return <canvas ref={ref} aria-hidden="true" style={{ width: size, height: size }} />;
}

const WHOLE: Point = { x: 196, y: 128 };
/** The bezel's marks: 20 long, 100 fine. */
const LONG = Array.from({ length: 20 }, (_, i) => i * 18);
const FINE = Array.from({ length: 100 }, (_, i) => i * 3.6).filter((a) => a % 18 !== 0);

export function SpotBox() {
  const box = usePerformanceBox();
  const [picture] = useState(ended);
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const [lamp, far] = VIEWS[picture.scene];
  return (
    <div className="brass-lens" data-spot-box="" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-arrived={arrived ? "" : undefined}>
      {box.still ? null : (
        <>
          <i className="lens-half" data-side="left">
            <Glass picture={picture} at={lamp} span={138} size={156} />
          </i>
          <i className="lens-half" data-side="right">
            <Glass picture={picture} at={far} span={138} size={156} />
          </i>
        </>
      )}
      <div className="lens-whole">
        <i className="lens-knob" data-side="left" />
        <i className="lens-knob" data-side="right" />
        <i className="lens-ring" />
        <svg className="lens-marks" viewBox="-147 -147 294 294" aria-hidden="true">
          <g stroke="#C98A3A" strokeWidth={1}>
            {FINE.map((a) => (
              <path key={a} d="M0-133V-139" transform={`rotate(${a})`} />
            ))}
          </g>
          <g stroke="#FFE9AE" strokeWidth={2}>
            {LONG.map((a) => (
              <path key={a} d="M0-128V-140" transform={`rotate(${a})`} />
            ))}
          </g>
          <path d="M0-12 1.6-1.6 12 0 1.6 1.6 0 12-1.6 1.6-12 0-1.6-1.6Z" transform="translate(-99 -98)" fill="#fff" />
        </svg>
        <div className="lens-glass">
          <Glass picture={picture} at={WHOLE} span={332} size={250} />
        </div>
        <div className="lens-face">
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          <ul data-parts={box.parts.length}>
            {box.parts.map((part) => (
              <li key={part.name} {...boxRow(part, box.stage)}>
                <i />
                <span>{part.name}</span>
                <b>{boxFigure(part, box.stage)}</b>
              </li>
            ))}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>
            <span>{box.button.label}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

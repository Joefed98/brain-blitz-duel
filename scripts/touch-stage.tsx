/**
 * The page touch-check plays on: one real game's Stage, or a small board on the shared touch kit, with the animation clock in
 * the check's hands. The touches themselves are the browser's own.
 */
import { useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

import { LetterKeypad } from "../src/components/puzzles/LetterKeypad";
import { useDragSnap, useGridPointer, useSwipe } from "../src/components/puzzles/GridDrag";
import { useTwoThumbTaps } from "../src/components/puzzles/useTwoThumbTaps";
import type { PuzzleData } from "../src/lib/duel/types";
import type { PuzzleStageProps } from "../src/puzzles/types";
import { blockfallPuzzle } from "../src/puzzles/blockfall";
import { breakerPuzzle } from "../src/puzzles/breaker";
import { bubblePuzzle } from "../src/puzzles/bubble";
import { circuitPuzzle } from "../src/puzzles/circuit";
import { crossPuzzle } from "../src/puzzles/cross";
import { nightshiftPuzzle } from "../src/puzzles/nightshift";
import { hitmePuzzle } from "../src/puzzles/hitme";
import { matchupPuzzle } from "../src/puzzles/matchup";
import { ricochetPuzzle } from "../src/puzzles/ricochet";
import { slipstreamPuzzle } from "../src/puzzles/slipstream";
import { snakePuzzle } from "../src/puzzles/snake";
import { tightFitPuzzle } from "../src/puzzles/tightfit";
import { wavefrontPuzzle } from "../src/puzzles/wavefront";

declare global {
  interface Window {
    touchMount: (what: string, puzzle?: PuzzleData) => void;
    /** Runs the clock on by so many ticks. */
    touchRun: (ticks: number) => void;
    touchAnswer: string;
    touchLog: string[];
  }
}

const STAGES: Record<string, (props: PuzzleStageProps) => React.ReactNode> = {};
for (const [name, def] of Object.entries({
  blockfall: blockfallPuzzle, breaker: breakerPuzzle, bubble: bubblePuzzle, circuit: circuitPuzzle, cross: crossPuzzle, hitme: hitmePuzzle,
  matchup: matchupPuzzle, nightshift: nightshiftPuzzle, ricochet: ricochetPuzzle, slipstream: slipstreamPuzzle, snake: snakePuzzle, tightfit: tightFitPuzzle, wavefront: wavefrontPuzzle,
})) STAGES[name] = (props) => <def.Stage {...props} />;

const log = (line: string) => void window.touchLog.push(line);

function Keys() {
  const box = useRef<HTMLDivElement>(null);
  useTwoThumbTaps(box, true);
  return <div ref={box} style={{ position: "absolute", left: 0, top: 200, width: 390 }}><LetterKeypad onLetter={log} /></div>;
}

/** Six by six squares of 60 px from (15, 100). */
function Grid({ through }: { through: boolean }) {
  const last = useRef(-1);
  const p = useGridPointer({
    cols: 6, rows: 6, through,
    onCell: (c) => { if (c !== last.current) log(`cell ${c}`); last.current = c; },
    onRelease: () => { log("release"); last.current = -1; },
    onCancel: () => { log("cancel"); last.current = -1; },
  });
  return <div ref={p.ref} {...p.handlers} style={{ ...p.handlers.style, position: "absolute", left: 15, top: 100, width: 360, height: 360, background: "gray" }} />;
}

function Pieces() {
  const [at, setAt] = useState("");
  const snap = useDragSnap<string>({ onDrop: (i) => { log(`drop ${i.item} ${Math.round(i.dx)},${Math.round(i.dy)}`); return true; }, onAbandon: (i) => { log(`abandon ${i}`); setAt(i); } });
  return <>{["a", "b"].map((k, i) => <div key={k} data-at={at} onPointerDown={snap.start(k)} style={{ position: "absolute", left: 40 + i * 200, top: 200, width: 100, height: 100, background: "gray", touchAction: "none" }} />)}</>;
}

function Swipes() {
  const s = useSwipe((d) => log(d));
  return <div {...s} style={{ position: "absolute", inset: 0, height: 700, background: "gray", touchAction: "none" }} />;
}

const KIT: Record<string, React.ReactNode> = { keys: <Keys />, grid: <Grid through={false} />, paint: <Grid through />, pieces: <Pieces />, swipes: <Swipes /> };

let root: Root | null = null;
let time = 1000;
let id = 0;
let queue = new Map<number, FrameRequestCallback>();
const own = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window) };

window.touchMount = (what, puzzle) => {
  root?.unmount();
  window.touchLog = [];
  window.touchAnswer = "";
  queue = new Map();
  const kit = KIT[what];
  performance.now = kit ? own.now : () => time;
  window.requestAnimationFrame = kit ? own.raf : (fn) => { queue.set(++id, fn); return id; };
  window.cancelAnimationFrame = kit ? own.caf : (key) => void queue.delete(key);
  root = createRoot(document.getElementById("root")!);
  if (kit) return root.render(kit);
  const Stage = STAGES[what]!;
  const save = (answer: string) => { window.touchAnswer = answer; };
  root.render(<Stage puzzle={puzzle!} now={0} phaseStartedAt={0} locked={false} onSubmit={save} onDraftAnswer={save} />);
};
window.touchRun = (ticks) => {
  for (let i = 0; i < ticks; i++) {
    time += 1000 / 60;
    const frames = queue;
    queue = new Map();
    for (const fn of frames.values()) fn(time);
  }
};

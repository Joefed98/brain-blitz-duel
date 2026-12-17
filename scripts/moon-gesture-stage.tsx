// Isolated mount for moon-browser-check. The browser sends real DOM events to
// the stage. Only the animation clock is controlled by the test.
import { createRoot } from "react-dom/client";
import { ricochetPuzzle } from "../src/puzzles/ricochet";
import type { RicoPuzzleData } from "../src/lib/duel/types";
declare global {
  interface Window {
    moonMount: (puzzle: RicoPuzzleData) => void;
    moonAnswer?: string;
    moonAdvance: (tick: number) => void;
  }
}
const Stage = ricochetPuzzle.Stage;
window.moonMount = (puzzle) => {
  let time = 1000,
    id = 0,
    current = 0;
  let queue = new Map<number, FrameRequestCallback>();
  performance.now = () => time;
  window.requestAnimationFrame = (fn) => {
    queue.set(++id, fn);
    return id;
  };
  window.cancelAnimationFrame = (key) => {
    queue.delete(key);
  };
  window.moonAdvance = (t) => {
    do {
      current = Math.min(t, current + 10);
      time = 1000 + (current * 1000) / 60 + (current ? 1 : 0);
      const frames = queue;
      queue = new Map();
      for (const fn of frames.values()) fn(time);
    } while (current < t);
  };
  const save = (answer: string) => {
    window.moonAnswer = answer;
  };
  createRoot(document.getElementById("root")!).render(
    <Stage
      puzzle={puzzle}
      now={0}
      phaseStartedAt={0}
      locked={false}
      onSubmit={save}
      onDraftAnswer={save}
    />,
  );
};

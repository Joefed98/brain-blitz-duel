// Today's Crowns screen, for the gallery's "today" side: the first half's real stage component (src/puzzles/queens.tsx,
// unregistered, so it has no game frame yet) on today's Logic puzzle background, given the same taps the mockup's
// mid-play state shows (a crown is two taps, empty → cross → crown; a mark is one). Bundled by today-build.ts.
import { createRoot } from "react-dom/client";
import { queensPuzzle } from "../../../../src/puzzles/queens";
import type { QueensPuzzleData } from "../../../../src/lib/duel/queens";
import boards from "./boards.json";

type Board = { size: number; perLine: 1 | 2; regions: number[]; solution: number[]; timeLimitMs: number };
const level = (new URLSearchParams(location.search).get("s") || "easy") as "easy" | "normal" | "hard" | "expert";
const b = (boards as Record<string, Board>)[level]!;
const puzzle: QueensPuzzleData = {
  type: "queens",
  queensRev: 1,
  ...(level === "normal" ? {} : { level }),
  timeLimitMs: b.timeLimitMs,
  levelFullByS: 40,
  size: b.size,
  perLine: b.perLine,
  regions: b.regions,
};
const Stage = queensPuzzle.Stage;
createRoot(document.getElementById("app")!).render(<Stage puzzle={puzzle} locked={false} onSubmit={() => {}} />);

// The same placements as the mockup's mid-play state (crowns.js boardState).
const N = b.size;
const near = (a: number, c: number) => a !== c && Math.abs(Math.floor(a / N) - Math.floor(c / N)) <= 1 && Math.abs((a % N) - (c % N)) <= 1;
const share = { easy: 2, normal: 3, hard: 4, expert: 9 }[level];
const placed = b.solution.slice(0, share);
const marks = new Set<number>();
for (const q of placed) for (let x = 0; x < N * N; x++) if (!placed.includes(x) && near(q, x)) marks.add(x);
if (b.perLine === 1) {
  const r = Math.floor(placed[0]! / N);
  for (let c = 0; c < N; c++) if (!placed.includes(r * N + c)) marks.add(r * N + c);
}
const tap = (cell: number) => document.querySelector(`[data-cell="${cell}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
const w = window as unknown as { __mock: { ready: boolean } };
w.__mock = { ready: false };
setTimeout(() => {
  for (const q of placed) (tap(q), tap(q));
  for (const m of marks) tap(m);
  setTimeout(() => (w.__mock.ready = true), 200);
}, 100);

/**
 * synced-star-check (stars and notifications audit, 24 Dec 2026; docs/audit-dec24/stars-notifications.md finding 5): a
 * Practice run the server graded later (played with no signal, or its reply lost) says what it earned on its result.
 *
 * What it proves: the queue keeps the server's own word on the star beside the new best, and the result says each only
 * when the server did: never for an uncounted run, a run under the star, a star already held, or a rejected run.
 *
 *   bun scripts/synced-star-check.tsx
 */
import { mock } from "bun:test";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/practice" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "MutationObserver", "getComputedStyle", "localStorage", "sessionStorage", "requestAnimationFrame", "cancelAnimationFrame", "SVGElement"]) {
  Object.defineProperty(globalThis, k, { value: k === "window" ? win : (win as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The phone's store, in memory. */
const rows = new Map<string, Record<string, unknown>>();
mock.module(`${process.cwd()}/src/lib/offline/db.ts`, () => ({
  OFFLINE_DB: "joulz-offline",
  offlineDbAvailable: () => true,
  getAll: async (store: string) => (store === "runs" ? [...rows.values()] : []),
  getOne: async (_store: string, id: string) => rows.get(id) ?? null,
  putOne: async (_store: string, row: Record<string, unknown>) => void rows.set(String(row["id"]), row),
  deleteOne: async (_store: string, id: string) => void rows.delete(id),
  update: async (_store: string, id: string, change: (r: unknown) => Record<string, unknown> | null) => {
    const next = change(rows.get(id) ?? null);
    if (next) rows.set(id, next);
    else rows.delete(id);
    return next;
  },
}));

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const queue = await import("../src/lib/offline/queue");
const { OfflineRunResult } = await import("../src/components/offline/OfflineRunResult");

let passes = 0;
let fails = 0;
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    fails++;
    console.log(`  FAIL ${label}`);
  }
};

const progress = (over: Record<string, unknown>) => ({
  counted: true, reason: null, level: "classic", score: 180, previousBest: null, best: 180, improved: false, star: true, starEarned: true, starTotal: 1, gemsUnlocked: [], ...over,
});
const CASES: [string, Record<string, unknown>, string][] = [
  ["a first star", { status: "graded", score: 180, isCorrect: true, progress: progress({}) }, "Confirmed, star earned"],
  ["a star and a new best", { status: "graded", score: 180, isCorrect: true, progress: progress({ previousBest: 120, improved: true }) }, "Confirmed, new best, star earned"],
  ["a new best with the star already held", { status: "graded", score: 190, isCorrect: true, progress: progress({ score: 190, best: 190, previousBest: 180, improved: true, starEarned: false }) }, "Confirmed, new best"],
  ["a run under the star", { status: "graded", score: 120, isCorrect: true, progress: progress({ score: 120, best: 120, star: false, starEarned: false }) }, "Confirmed"],
  ["a run the server didn't count", { status: "graded", score: 180, isCorrect: true, progress: progress({ counted: false, reason: "flagged" }) }, "Confirmed"],
  ["a grade with no progress", { status: "graded", score: 180, isCorrect: true, progress: null }, "Confirmed"],
  ["a rejected run", { status: "rejected", reason: "stamp" }, ""],
];
for (const [name, answer, line] of CASES) {
  rows.clear();
  rows.set("r1", { id: "r1", type: "sudoku", stamp: "", packSeed: 1, puzzle: { type: "sudoku" }, sealed: "s", answer: "a", msRemaining: 1, playedAt: Date.now(), provisional: null, status: "queued", attempts: 0 });
  await queue.flushQueue({ ensureSession: async () => null, grade: async () => answer as never });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(<OfflineRunResult runId="r1" type="sudoku" onPlayAgain={() => {}} onBack={() => {}} />);
  });
  await act(async () => void (await new Promise((r) => setTimeout(r, 60))));
  const said = [...host.querySelectorAll(".jz-meta-line")].map((el) => el.textContent ?? "").find((t) => /^Confirmed/.test(t)) ?? "";
  check(rows.get("r1")?.["status"] === (answer["status"] === "rejected" ? "rejected" : "confirmed"), `${name}: the run is settled`);
  check(said === line, `${name}: the result says "${line}" (${said || host.textContent})`);
  await act(async () => root.unmount());
  host.remove();
}
console.log(`synced-star-check: ${passes} passed, ${fails} failed`);
console.log(fails ? "FAIL" : "PASS: a run synced later says the star it earned.");
process.exit(fails ? 1 : 0);

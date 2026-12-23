/**
 * Browser page for scripts/shots/wordthief-shots.ts (Dec 2026, Word Thief's first half): mounts the unregistered stage,
 * reveal and intro example on their own with the app's CSS, in a phone-sized column. The deal and a graded run are
 * handed in through `window.__thiefShots`; the live check is the real server check, run in Node through Playwright's
 * exposed `__thiefCheck`.
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { WordThiefIntroExample, WordThiefReveal, WordThiefStage } from "@/puzzles/wordThief";

const params = new URLSearchParams(location.search);
const view = params.get("view") ?? "stage";
const w = window as unknown as {
  __thiefShots?: { puzzle: unknown; answer: string; extra: Record<string, unknown> | null; startedAgoMs: number };
  __thiefCheck?: (m: string) => Promise<unknown>;
};
const shots = w.__thiefShots;
const phaseStartedAt = Date.now() - (shots?.startedAgoMs ?? 0);
const checkMoves = (m: string) => (w.__thiefCheck ? w.__thiefCheck(m) : Promise.resolve(null)) as never;

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--jz-bg)", padding: 16, gap: 12, boxSizing: "border-box" }} data-shots-page={view}>
      {view === "stage" ? <WordThiefStage puzzle={shots?.puzzle as never} phaseStartedAt={phaseStartedAt} now={Date.now()} locked={false} onSubmit={() => undefined} checkMoves={checkMoves} /> : null}
      {view === "reveal" ? <WordThiefReveal puzzle={shots?.puzzle as never} myAnswer={shots?.answer ?? ""} myCorrect={true} myReactionAvgMs={null} timeLimitMs={90_000} myExtra={shots?.extra ?? null} /> : null}
      {view === "intro" ? <WordThiefIntroExample /> : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

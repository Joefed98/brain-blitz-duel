/**
 * Browser page for scripts/shots/sprint-shots.ts (Dec 2026, Hundred Metres' first half): mounts the unregistered stage,
 * reveal and intro example on their own with the app's CSS, in a phone-sized column. No router, server or registry: the
 * deal and a kit run's log are handed in through `window.__sprintShots` (dealt in Node by the real generator).
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { SprintIntroExample, SprintReveal, SprintStage } from "@/puzzles/sprint";

const params = new URLSearchParams(location.search);
const view = params.get("view") ?? "stage";
const shots = (window as unknown as { __sprintShots?: { puzzle: unknown; answer: string; startedAgoMs: number } }).__sprintShots;
const puzzle = shots?.puzzle;
const phaseStartedAt = Date.now() - (shots?.startedAgoMs ?? 0);

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--jz-bg)", padding: view === "stage" ? 0 : 16, gap: 12 }} data-shots-page={view}>
      {view === "stage" ? <SprintStage puzzle={puzzle as never} phaseStartedAt={phaseStartedAt} now={Date.now()} locked={false} onSubmit={() => undefined} /> : null}
      {view === "reveal" ? <SprintReveal puzzle={puzzle as never} myAnswer={shots?.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={25_000} /> : null}
      {view === "intro" ? <SprintIntroExample /> : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

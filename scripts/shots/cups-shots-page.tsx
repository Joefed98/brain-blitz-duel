/**
 * Browser page for scripts/shots/cups-shots.ts (Dec 2026, Three Cups' first half): mounts the unregistered stage, reveal
 * and intro example on their own with the app's CSS, in a phone-sized column. No router, server or registry: the run
 * and a kit run's log are handed in through `window.__cupsShots` (dealt in Node by the real generator).
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { CupsIntroExample, CupsReveal, CupsStage } from "@/puzzles/cups";

const params = new URLSearchParams(location.search);
const view = params.get("view") ?? "stage";
const shots = (window as unknown as { __cupsShots?: { puzzle: unknown; answer: string; extra: Record<string, unknown> | null; startedAgoMs: number } }).__cupsShots;
const puzzle = shots?.puzzle;
const phaseStartedAt = Date.now() - (shots?.startedAgoMs ?? 0);

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--jz-bg)", padding: 16, gap: 12, boxSizing: "border-box" }} data-shots-page={view}>
      {view === "stage" ? <CupsStage puzzle={puzzle as never} phaseStartedAt={phaseStartedAt} now={Date.now()} locked={false} onSubmit={() => undefined} /> : null}
      {view === "reveal" ? <CupsReveal puzzle={puzzle as never} myAnswer={shots?.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={120_000} myExtra={shots?.extra ?? null} /> : null}
      {view === "intro" ? <CupsIntroExample /> : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

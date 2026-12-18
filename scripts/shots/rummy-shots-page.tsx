/**
 * Browser page for scripts/shots/rummy-shots.ts (Dec 2026, Rummy Rush's first half): mounts the unregistered stage,
 * reveal and intro example on their own with the app's CSS, in a phone-sized column. No router, server or registry:
 * the stage plays its own sim in the page; the reveal replays a kit run handed in through `window.__rummyShots`.
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { RummyIntroExample, RummyReveal, RummyStage } from "@/puzzles/rummy";
import { generateRummy } from "@/lib/duel/rummy";

const params = new URLSearchParams(location.search);
const view = params.get("view") ?? "stage";
const level = (params.get("level") ?? "normal") as "easy" | "normal" | "hard" | "expert";
const puzzle = generateRummy(Number(params.get("seed") ?? 77), level === "normal" ? null : level);
const answer = (window as unknown as { __rummyShots?: { answer: string } }).__rummyShots?.answer ?? "";

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--jz-bg)", padding: view === "stage" ? 0 : 16, gap: 12 }} data-shots-page={view}>
      {view === "stage" ? <RummyStage puzzle={puzzle as never} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={() => undefined} /> : null}
      {view === "reveal" ? <RummyReveal puzzle={puzzle as never} myAnswer={answer} myCorrect={false} myReactionAvgMs={null} timeLimitMs={93_000} /> : null}
      {view === "intro" ? <RummyIntroExample /> : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

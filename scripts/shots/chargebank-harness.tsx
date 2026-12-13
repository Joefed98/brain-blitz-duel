/**
 * Browser page for scripts/shots/chargebank-shots.ts: mounts Charge & Bank's real stage (src/puzzles/chargebank.tsx) with
 * the app's CSS under a stand-in for the game frame's 60 px header, as a round would show it. The stage needs no network:
 * it plays, records and encodes its run on the phone; `window.__cbSubmitted` collects what it would send. `?view=intro`
 * shows the intro still and `?view=reveal&answer=…` the reveal.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { ChargebankIntroExample, ChargebankReveal, ChargebankStage } from "@/puzzles/chargebank";
import type { PuzzleData } from "@/lib/duel/types";

const q = new URLSearchParams(location.search);
const seed = Number(q.get("seed") ?? 1);
const level = q.get("level");
const puzzle = { type: "chargebank", seed, bankRev: 1, ...(level && level !== "normal" ? { level } : {}) } as unknown as PuzzleData;
const w = window as unknown as { __cbSubmitted: string[] };
w.__cbSubmitted = [];

function App() {
  const view = q.get("view") ?? "stage";
  return (
    <div className="flex flex-col" style={{ height: "100dvh", background: "var(--screen-edge, #070709)" }}>
      <div data-shots-header="" style={{ height: 60, flex: "0 0 60px", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", color: "#F5F5F7", fontFamily: "Archivo, system-ui", fontWeight: 800 }}>
        Charge &amp; Bank · Practice
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {view === "intro" ? (
          <ChargebankIntroExample />
        ) : view === "reveal" ? (
          <ChargebankReveal puzzle={puzzle} myAnswer={q.get("answer") ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={63_000} />
        ) : (
          <ChargebankStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(a) => w.__cbSubmitted.push(a)} />
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

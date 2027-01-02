/**
 * Browser page for scripts/shots/chargebank-shots.ts (a screenshot tool, not a check): mounts Charge & Bank's real
 * Stage (or its Reveal, or its intro still) from src/puzzles/chargebank.tsx with the app's CSS, as the arcade play
 * screen shows it (a `data-arcade-play` page with the game column over the scene canvas, a 52 px stand-in for the game
 * frame's header). The stage needs no network: it plays, records and encodes its run on the phone; what it would send
 * lands in `window.__cbSubmitted`. The tool passes the mode, puzzle and answer through `window.__cb` (or, for the
 * two-thumb proof, `?seed=`).
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { ChargebankIntroExample, ChargebankReveal, ChargebankStage } from "@/puzzles/chargebank";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeClockEnded, arcadeMsRemaining } from "@/lib/arcade/clock";
import { TICK_MS } from "@/lib/arcade/engine";
import { CB_RUN_TICKS } from "@/lib/arcade/chargebank";
import { BANK_REV_DEALT } from "@/lib/arcade/chargebank2";

interface CbHarness {
  mode: "stage" | "reveal" | "intro";
  seed: number;
  answer?: string;
  /** The stamp to play (the one rooms deal when absent). */
  rev?: number;
}
const q = new URLSearchParams(location.search);
const w = window as unknown as { __cb?: CbHarness; __cbSubmitted: string[]; __cbTick: () => number };
const H: CbHarness = w.__cb ?? { mode: (q.get("view") as CbHarness["mode"] | null) ?? "stage", seed: Number(q.get("seed") ?? 1), answer: q.get("answer") ?? "" };
const puzzle = { type: "chargebank", seed: H.seed, bankRev: H.rev ?? BANK_REV_DEALT } as unknown as PuzzleData;
w.__cbSubmitted = [];
// The sim tick the stage has reached (from the run clock it reports every frame), for the tool's frame timing.
w.__cbTick = () => (arcadeClockEnded() ? -1 : Math.round((CB_RUN_TICKS * TICK_MS - arcadeMsRemaining(CB_RUN_TICKS * TICK_MS)) / TICK_MS));

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      {H.mode === "stage" ? (
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", font: "800 17px Archivo, system-ui", color: "#F5F5F7", letterSpacing: 0.5 }}>
            CHARGE &amp; BANK
          </div>
          <ChargebankStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(a) => w.__cbSubmitted.push(a)} />
        </div>
      ) : H.mode === "reveal" ? (
        // Stand-ins round the game's own part (ArcadeReveal's header and the buttons), so the run picture is sized in
        // about the space it has on the real screen.
        <div style={{ padding: "0 14px 14px", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", font: "800 18px Archivo, system-ui", color: "#EEF2FF" }}>Charge &amp; Bank</div>
          <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
            <ChargebankReveal puzzle={puzzle} myAnswer={H.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={63_000} />
          </div>
          <div data-standin="buttons" style={{ height: 48, marginTop: 10, flexShrink: 0, display: "flex", gap: 10 }}>
            <div style={{ flex: 1, borderRadius: 14, background: "#101A33" }} />
            <div style={{ flex: 1, borderRadius: 14, background: "#E2C07A" }} />
          </div>
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <ChargebankIntroExample />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

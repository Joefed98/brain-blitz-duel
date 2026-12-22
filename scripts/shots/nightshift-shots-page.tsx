/**
 * Browser page for scripts/shots/nightshift-shots.ts (Dec 2026, Night Shift's first half): the unregistered stage, a
 * moment of a run (the game's own renderer through ArtStill, stepped to a tick with a logged run's inputs), the reveal and
 * the intro, under a stand-in for the game frame's 60 px header, with the app's CSS. Inputs come through
 * `window.__nsShots` (worked out in Node by the real sim and bots).
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { NightshiftIntroExample, NightshiftReveal, NightshiftStage } from "@/puzzles/nightshift";
import { nightshiftArtGame, NS_WORLD_H, NS_WORLD_W } from "@/lib/arcade/nightshift.renderer";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { NsState } from "@/lib/arcade/nightshift";

const q = new URLSearchParams(location.search);
const view = q.get("view") ?? "stage";
const shots = (window as unknown as { __nsShots?: { seed: number; events: ArcadeInputEvent[]; ticks: number; answer: string; caption: string } }).__nsShots;
const puzzle = { type: "nightshift", seed: shots?.seed ?? 1, shiftRev: 1 } as never;
const byTick = new Map((shots?.events ?? []).map((e) => [e.t, e]));

function App() {
  return (
    <div className="flex flex-col" style={{ height: "100dvh", background: "var(--screen-edge)" }}>
      <div data-shots-header="" style={{ height: 60, flex: "0 0 60px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--jz-text)", fontFamily: "var(--jz-font)", fontWeight: 800 }}>
        Night Shift · Practice
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {view === "intro" ? <NightshiftIntroExample /> : null}
        {view === "reveal" ? <NightshiftReveal puzzle={puzzle} myAnswer={shots?.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={108_000} /> : null}
        {view === "stage" ? <NightshiftStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={() => undefined} /> : null}
        {view === "moment" ? (
          <ArtStill
            game={nightshiftArtGame("normal")}
            worldW={NS_WORLD_W}
            worldH={NS_WORLD_H}
            seed={shots?.seed ?? 1}
            ticks={shots?.ticks ?? 0}
            input={(s: NsState) => byTick.get(s.tick + 1) ?? null}
            caption={shots?.caption ?? ""}
          />
        ) : null}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

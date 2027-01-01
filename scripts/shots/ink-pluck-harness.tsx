/**
 * Browser page for scripts/shots/ink-pluck-shots.ts (a screenshot tool, not a check): mounts Rainbow Bridge's real Stage from
 * src/puzzles/inkBridge.tsx with the app's CSS, as the arcade play screen shows it. What it would send lands in
 * `window.__inkSent`; the tool passes the stored puzzle through `window.__ink`, or `?seed=&level=&rev=` by hand.
 */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { inkBridgePuzzle } from "@/puzzles/inkBridge";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeClockEnded, arcadeMsRemaining } from "@/lib/arcade/clock";
import { TICK_MS } from "@/lib/arcade/engine";
import { inkBridgeGameFor } from "@/lib/arcade/inkBridge";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { replayInkBridgeRun } from "@/lib/duel/inkBridge";
import { armRoundEnd } from "@/lib/roundEnd/run";
import { inkPluckParts } from "@/lib/arcade/inkPluck";

const q = new URLSearchParams(location.search);
const w = window as unknown as { __ink?: Record<string, unknown>; __inkSent: string[]; __inkTick: () => number };
const puzzle = (w.__ink ?? { type: "inkbridge", seed: Number(q.get("seed") ?? 1), inkRev: Number(q.get("rev") ?? 22), level: q.get("level") ?? "normal" }) as unknown as PuzzleData;
const RUN = inkBridgeGameFor((puzzle as { inkRev: number }).inkRev, (puzzle as { level?: unknown }).level).runTicks;
w.__inkSent = [];
// The sim tick the stage has reached (from the run clock it reports every frame), for the tool's frame timing.
w.__inkTick = () => (arcadeClockEnded() ? -1 : Math.round((RUN * TICK_MS - arcadeMsRemaining(RUN * TICK_MS)) / TICK_MS));
const { Stage, Reveal } = inkBridgePuzzle;
const roundEnd = inkBridgePuzzle.roundEnd!;
armRoundEnd("shots", "inkbridge", roundEnd, false, () => undefined);

/** The round's own box on the run just sent, all counted, as the server would grade it. */
function Box({ answer }: { answer: string }) {
  const p = puzzle as { seed: number; inkRev: number; level?: unknown };
  const run = replayInkBridgeRun(p.seed, answer, p.inkRev, p.level), parts = inkPluckParts(run.state);
  const box = {
    outcome: run.levels >= run.total ? { result: "win" } : { result: "loss", cause: "clock" },
    stage: "ready",
    score: { shown: run.score, value: run.score, max: 200, text: String(run.score), pending: false },
    parts: parts.map((x) => ({ name: x.label, shown: x.points, value: x.points, max: x.max })),
    stored: { total: run.total, levels: run.levels },
    count: () => null,
    line: roundEnd.line?.({ extra: { total: run.total, levels: run.levels } } as never) ?? "",
    button: { label: "Continue", onPress: () => undefined },
    still: true,
  } as unknown as PerformanceBox;
  return (
    <div data-round-end-box="" style={{ position: "fixed", zIndex: 60, display: "grid", placeItems: "center", inset: "52px 0 0 0" }}>
      <PerformanceBoxContext.Provider value={box}>
        <roundEnd.Box />
      </PerformanceBoxContext.Provider>
    </div>
  );
}

function Page() {
  const [sent, setSent] = useState("");
  const [show, setShow] = useState<string | null>(null);
  (window as unknown as { __inkShow: (v: string) => void }).__inkShow = setShow;
  if (show === "reveal") return <div style={{ padding: 16, color: "#fff" }}><Reveal puzzle={puzzle} myAnswer={sent} myCorrect={false} myReactionAvgMs={null} timeLimitMs={78_000} /></div>;
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ height: 52, flexShrink: 0 }} />
        <Stage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(a: string) => { w.__inkSent.push(a); setSent(a); }} />
      </div>
      {show === "box" && sent ? <Box answer={sent} /> : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);

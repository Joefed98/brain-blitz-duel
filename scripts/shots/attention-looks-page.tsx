/**
 * Browser page for scripts/shots/attention-looks.ts (the December 2026 looks build, Attention): one Attention game's real
 * stage inside the real play screen (PhoneShell and GameLayout, so the live header, the puzzle frame and every stylesheet
 * apply), on a deal handed in by the tool. A review tool, never imported by the app and not a check.
 *
 * `window.__looks` holds the deal and when the round began; `window.__looksApi` lets the tool lock the stage,
 * play the round-end moment (src/lib/roundEnd/moment.ts) and mount the game's performance box with figures and its result line handed in.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { TimerBar } from "@/components/duel/TimerBar";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { GAME_MODULES, type GameModuleDefinition } from "@/lib/duel/gameModules";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import { setRoundEndMoment, type RoundEndMoment } from "@/lib/roundEnd/moment";

interface Looks {
  puzzle: PuzzleData;
  startAt: number;
  limitMs: number;
  view?: "stage" | "reveal" | "intro";
  answer?: string;
  extra?: Record<string, unknown> | null;
}
const looks = (window as unknown as { __looks: Looks }).__looks;
const type = looks.puzzle.type as PuzzleType;
const startedAt = looks.startAt;
const api: Record<string, unknown> = {};
(window as unknown as { __looksApi: typeof api }).__looksApi = api;

function Play({ def }: { def: GameModuleDefinition }) {
  const [now, setNow] = useState(Date.now());
  const [locked, setLocked] = useState(false);
  const [box, setBox] = useState<PerformanceBox | null>(null);
  useEffect(() => {
    api["lock"] = (on: boolean) => setLocked(on);
    api["moment"] = (m: Omit<RoundEndMoment, "type" | "startedAt"> & { intoMs: number }) =>
      setRoundEndMoment({ type, phase: m.phase, outcome: m.outcome, ms: m.ms, still: m.still, startedAt: performance.now() - m.intoMs });
    api["box"] = (b: Omit<PerformanceBox, "button">) => setBox({ ...b, button: { label: "Continue", onPress: () => undefined } });
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);
  const Stage = def.Stage!;
  const Box = def.roundEnd?.Box;
  const left = Math.max(0, startedAt + looks.limitMs - now);
  return (
    <PhoneShell constrained gameScreen play gameType={type}>
      <GameLayout
        label="Practice"
        level={puzzleLevel(looks.puzzle)}
        title={gameDisplayName(type)}
        timer={<TimerBar msRemaining={left} totalMs={looks.limitMs} active={!locked} />}
        locked={locked}
        held={locked}
        overlay={
          box && Box ? (
            <div data-looks-box="" style={{ position: "absolute", inset: 0, zIndex: 20, display: "grid", placeItems: "center" }}>
              <PerformanceBoxContext.Provider value={box}>
                <Box />
              </PerformanceBoxContext.Provider>
            </div>
          ) : null
        }
      >
        <Stage
          puzzle={looks.puzzle}
          phaseStartedAt={startedAt}
          now={now}
          locked={locked}
          onSubmit={(answer) => {
            api["submitted"] = answer;
            setLocked(true);
          }}
          onDraftAnswer={(answer) => {
            api["draft"] = answer;
          }}
        />
      </GameLayout>
    </PhoneShell>
  );
}

function Reveal({ def }: { def: GameModuleDefinition }) {
  const R = def.Reveal!;
  return (
    <PhoneShell constrained gameScreen reveal gameType={type}>
      <div style={{ padding: 16, overflow: "auto" }} data-scrollable="">
        <R puzzle={looks.puzzle} myAnswer={looks.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={looks.limitMs} myExtra={looks.extra ?? null} />
      </div>
    </PhoneShell>
  );
}

void (GAME_MODULES[type] as () => Promise<GameModuleDefinition>)().then((def) =>
  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={new QueryClient()}>{looks.view === "reveal" ? <Reveal def={def} /> : looks.view === "intro" ? <div data-intro-shot="" style={{ width: 340, margin: "40px auto" }}><def.IntroExample /></div> : <Play def={def} />}</QueryClientProvider>,
  ),
);

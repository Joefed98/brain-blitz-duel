/**
 * Browser page for scripts/shots/looks-logic-c.ts (the December 2026 looks build, Logic part C): the real play shell
 * (PhoneShell, GameLayout, the header and its timer) round one game's real Stage, on a deal and a board state handed in
 * from Node, so a level, a finish or the performance box is drawn in a second. A tool, never imported by the app.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";

import "../../src/styles.css";
import { AnswerReveal } from "@/components/duel/AnswerReveal";
import { GameIntroExample, GameStage } from "@/components/duel/GameParts";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { TimerBar } from "@/components/duel/TimerBar";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { loadGameDef, loadedGameDef } from "@/lib/duel/gameLoader";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { clearAllStageStateForReload } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { setRoundEndMoment, type RoundEndMoment } from "@/lib/roundEnd/moment";

const client = new QueryClient();
let root: Root | null = null;
let serial = 0;

interface MountOptions {
  puzzle: PuzzleData;
  /** Stage values by name (useStageState), encoded by the page's own decoder. */
  state?: Record<string, unknown>;
  /** ms left of the round's clock. */
  left?: number;
  total?: number;
  locked?: boolean;
  box?: Omit<PerformanceBox, "button">;
  /** The answer reveal of a stored answer, or the game's intro still, in place of the play screen. */
  reveal?: { answer: string; correct: boolean; score: number; extra?: Record<string, number | string | boolean> };
  intro?: boolean;
}
let last: MountOptions | null = null;
const sent: string[] = [];

function App({ o, id }: { o: MountOptions; id: string }) {
  const type = o.puzzle.type;
  const total = o.total ?? 90_000;
  if (o.intro)
    return (
      <QueryClientProvider client={client}>
        <PhoneShell constrained gameScreen gameType={type}>
          <div data-looks-intro="" style={{ flex: 1, display: "grid", placeItems: "center" }}>
            <GameIntroExample type={type} />
          </div>
        </PhoneShell>
      </QueryClientProvider>
    );
  if (o.reveal)
    return (
      <QueryClientProvider client={client}>
        <PhoneShell constrained gameScreen reveal gameType={type}>
          <AnswerReveal round={1} practice puzzle={o.puzzle} answersReady myAnswer={o.reveal.answer} myCorrect={o.reveal.correct} myReactionAvgMs={null} myMsRemaining={20_000} myScore={o.reveal.score} myExtra={(o.reveal.extra ?? null) as never} startedAt={Date.now()} now={Date.now()} players={[]} onBack={() => undefined} />
        </PhoneShell>
      </QueryClientProvider>
    );
  const Box = o.box ? loadedGameDef(type)?.roundEnd?.Box : undefined;
  return (
    <QueryClientProvider client={client}>
      <PhoneShell constrained gameScreen play gameType={type}>
        <GameLayout
          label="Practice"
          title={gameDisplayName(type)}
          timer={<TimerBar msRemaining={o.left ?? total * 0.96} totalMs={total} active={false} />}
          overlay={
            o.box && Box ? (
              <div data-looks-box="" style={{ position: "absolute", inset: 0, zIndex: 40, display: "grid", placeItems: "center" }}>
                <PerformanceBoxContext.Provider value={{ ...o.box, button: { label: "Continue", onPress: () => undefined } }}>
                  <Box />
                </PerformanceBoxContext.Provider>
              </div>
            ) : null
          }
        >
          <GameStage
            key={id}
            stateKey={id}
            puzzle={o.puzzle}
            phaseStartedAt={Date.now()}
            roundNow={Date.now}
            now={Date.now()}
            locked={Boolean(o.locked)}
            onSubmit={(a: string) => sent.push(a)}
            onDraftAnswer={(a: string) => { (window as unknown as { __draft?: string }).__draft = a; }}
          />
        </GameLayout>
      </PhoneShell>
    </QueryClientProvider>
  );
}

const api = {
  sent,
  async mount(o: MountOptions) {
    await loadGameDef(o.puzzle.type);
    setRoundEndMoment(null);
    clearAllStageStateForReload();
    last = o;
    const id = `looks-${++serial}`;
    if (o.state) {
      const { seedStageStateForShots } = (await import("./looks-logic-c-state")) as { seedStageStateForShots: (key: string, v: Record<string, unknown>) => void };
      seedStageStateForShots(id, o.state);
    }
    root?.unmount();
    const host = document.getElementById("root")!;
    root = createRoot(host);
    flushSync(() => root!.render(<App o={o} id={id} />));
    (api as { id?: string }).id = id;
    await document.fonts.ready;
  },
  /** The same round, re-drawn with the box over it. */
  box(box: MountOptions["box"], left?: number) {
    last = { ...last!, ...(box ? { box } : {}), ...(left !== undefined ? { left } : {}) };
    flushSync(() => root!.render(<App o={last!} id={(api as { id?: string }).id!} />));
  },
  end(moment: Partial<RoundEndMoment> | null) {
    if (!moment) return setRoundEndMoment(null);
    setRoundEndMoment({ type: last!.puzzle.type, phase: "finish", outcome: { result: "win" }, startedAt: performance.now(), ms: 3500, still: false, ...moment } as RoundEndMoment);
  },
  /** Every running animation held at `ms` after it was made (delays included), so a finish can be pictured mid-way. */
  freeze(ms: number, within = "body") {
    for (const a of document.getAnimations()) {
      const target = (a.effect as KeyframeEffect | null)?.target as Element | null;
      if (!target?.closest(within)) continue;
      a.pause();
      a.currentTime = ms;
    }
  },
};
(window as unknown as { __looks: typeof api }).__looks = api;
document.body.dataset["ready"] = "1";

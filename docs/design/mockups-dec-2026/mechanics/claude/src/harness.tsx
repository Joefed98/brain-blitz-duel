/** Mockup page only: one arcade game's real play screen (the app's own shell, header and Stage) on a given deal. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../../../../../src/styles.css";
import { GameLayout, PhoneShell } from "../../../../../../src/components/duel/PhoneShell";
import { GameStage } from "../../../../../../src/components/duel/GameParts";
import { FrameScore } from "../../../../../../src/components/duel/GameFrame";
import { SteadyOrPlain } from "../../../../../../src/components/duel/SteadyStage";
import { TimerBar } from "../../../../../../src/components/duel/TimerBar";
import { puzzleName } from "../../../../../../src/lib/duel/registry";
import { loadGameDef } from "../../../../../../src/lib/duel/gameLoader";
import { arcadeMsRemaining } from "../../../../../../src/lib/arcade/clock";

import "./kit";
const M = (window as any).__mech;
const puzzle = M.puzzle;
const start = Date.now();

function Page() {
  const [now, setNow] = useState(start);
  const [best] = useState(M.best ?? 168);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);
  const total = M.runMs ?? puzzle.timeLimitMs ?? 60000;
  const left = M.msLeft ?? arcadeMsRemaining(total);
  return (
    <PhoneShell constrained gameScreen play gameType={puzzle.type}>
      <GameLayout label="Practice" title={puzzleName(puzzle.type)} onHelp={() => {}} score={<FrameScore label="Best" value={best} />} timer={<TimerBar msRemaining={left} totalMs={total} active />}>
        <SteadyOrPlain Stage={GameStage} steady stateKey="mech" practice puzzle={puzzle} phaseStartedAt={start} roundNow={Date.now} now={now} locked={false} onSubmit={() => ((window as any).__submitted = true)} onDraftAnswer={() => {}} checkWord={async () => null as never} checkMoves={async () => null} {...({} as any)} />
      </GameLayout>
    </PhoneShell>
  );
}

// The game's own streak words and edge light are left out here: they would cover the move being shown.
if (M.scene) document.head.insertAdjacentHTML("beforeend", "<style>.feel-combo{display:none!important}</style>");
void loadGameDef(puzzle.type).then(async () => {
  if (M.scene) (window as any).__scene = (await import(/* @vite-ignore */ `/docs/design/mockups-dec-2026/mechanics/claude/src/scenes/${M.scene}.ts`)).default;
  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={new QueryClient()}>
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    </QueryClientProvider>,
  );
});

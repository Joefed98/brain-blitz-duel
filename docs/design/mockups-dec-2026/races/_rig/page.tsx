/** The rig's page: one game's real stage under the real game header, and the art canvas the ideas are drawn on. */
import "../../../../../src/styles.css";
import { useState, useEffect, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GameLayout, PhoneShell } from "../../../../../src/components/duel/PhoneShell";
import { FrameScore } from "../../../../../src/components/duel/GameFrame";
import { TimerBar } from "../../../../../src/components/duel/TimerBar";
import { arcadeMsRemaining } from "../../../../../src/lib/arcade/clock";
import { gameDisplayName } from "../../../../../src/lib/duel/gameNames";
import type { PuzzleStageProps } from "../../../../../src/puzzles/types";
import "./mech";

const H = (window as any).__rig as { type: string; puzzle: any; runMs: number; best: number };
const files = import.meta.glob("../../../../../src/puzzles/*.tsx");
const FILE: Record<string, string> = { bintoss: "binToss" };

const START = Date.now();
function Screen({ Stage }: { Stage: ComponentType<PuzzleStageProps> }) {
  const [, tick] = useState(0);
  useEffect(() => void ((window as any).__rigTick = () => tick((n) => n + 1)), []);
  return (
    <PhoneShell constrained gameScreen play gameType={H.type as never}>
      <GameLayout label="Practice" title={gameDisplayName(H.type as never)} score={<FrameScore label="Best" value={(H as any).score ?? H.best} />} timer={<TimerBar msRemaining={(H as any).ms ?? arcadeMsRemaining(H.runMs)} totalMs={H.runMs} active />}>
        <Stage puzzle={H.puzzle} phaseStartedAt={START} now={START} locked={false} onSubmit={() => undefined} onDraftAnswer={() => undefined} />
      </GameLayout>
    </PhoneShell>
  );
}
const load = files[`../../../../../src/puzzles/${FILE[H.type] ?? H.type}.tsx`]!;
/** A game whose world is built from its deal is given our course before it is mounted. */
const setups = import.meta.glob("../*/setup.ts"), setup = setups[`../${H.type}/setup.ts`];
void (setup ? setup() : Promise.resolve()).then(load).then((m: any) => {
  const def = Object.values(m).find((v: any) => v && typeof v === "object" && "Stage" in v) as { Stage: ComponentType<PuzzleStageProps> };
  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={new QueryClient()}>
      <Screen Stage={def.Stage} />
    </QueryClientProvider>,
  );
});

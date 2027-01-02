/**
 * Browser page for scripts/shots/play-lib.ts (a review tool, not a check): one Sports game's real Stage with the app's
 * CSS, filling a phone-sized page as the play screen does. The tool passes the type and puzzle through `window.__play`.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { useState, type ComponentType } from "react";
import { PerformanceBoxContext, type PerformanceBox } from "../../src/components/roundEnd/performanceBox";
import type { PuzzleStageProps } from "../../src/puzzles/types";

const H = (window as unknown as { __play: { type: string; puzzle: never; submitted?: string; box?: (b: BoxStill | null) => void } }).__play;
/** looks-stills.ts: a game's performance box, centred over its stage as the shared host does. */
interface BoxStill {
  score: string;
  parts: [string, number][];
  line: string;
  end: PerformanceBox["outcome"];
}
const BOXES: Record<string, () => Promise<ComponentType>> = {
  freekick: async () => (await import("../../src/puzzles/freekickBox")).FreekickBox,
  downhill: async () => (await import("../../src/puzzles/downhillBox")).DownhillBox,
  racing: async () => (await import("../../src/puzzles/racingBox")).RacingBox,
  slipstream: async () => (await import("../../src/puzzles/slipstreamBox")).SlipstreamBox,
};
function BoxOver() {
  const [b, set] = useState<{ B: ComponentType; v: BoxStill } | null>(null);
  H.box = (v) => void (v ? BOXES[H.type]!().then((B) => set({ B, v })) : set(null));
  if (!b) return null;
  const { B, v } = b;
  const n = Number(v.score);
  const value: PerformanceBox = {
    outcome: v.end,
    score: { shown: n, value: n, max: 200, text: v.score, pending: Number.isNaN(n) },
    parts: v.parts.map(([name, x]) => ({ name, shown: x, value: x, max: null, text: String(x) })),
    line: v.line,
    stored: {},
    count: () => null,
    button: { label: "Continue", onPress: () => undefined },
    still: true,
  };
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 5, display: "grid", placeItems: "center" }}>
      <PerformanceBoxContext.Provider value={value}>
        <B />
      </PerformanceBoxContext.Provider>
    </div>
  );
}
/** A game's own reveal of the run the puzzle carries. */
const revealOf = (d: { Reveal?: unknown }): ComponentType<PuzzleStageProps> => {
  const R = d.Reveal as ComponentType<{ puzzle: unknown; solution: null; myAnswer: string }>;
  return ({ puzzle }) => (
    <div style={{ padding: 16 }}>
      <R puzzle={puzzle} solution={null} myAnswer={(puzzle as unknown as { __answer: string }).__answer} />
    </div>
  );
};
const STAGES: Record<string, () => Promise<ComponentType<PuzzleStageProps>>> = {
  bullseye: async () => (await import("../../src/puzzles/bullseye")).bullseyePuzzle.Stage,
  alleyroll: async () => (await import("../../src/puzzles/alleyroll")).alleyRollPuzzle.Stage,
  bintoss: async () => (await import("../../src/puzzles/binToss")).binTossPuzzle.Stage,
  curling: async () => (await import("../../src/puzzles/curling")).curlingPuzzle.Stage,
  downhill: async () => (await import("../../src/puzzles/downhill")).DownhillStage,
  freekick: async () => (await import("../../src/puzzles/freekick")).freekickPuzzle.Stage,
  "freekick-reveal": async () => revealOf((await import("../../src/puzzles/freekick")).freekickPuzzle),
  racing: async () => (await import("../../src/puzzles/racing")).racingPuzzle.Stage,
  slipstream: async () => (await import("../../src/puzzles/slipstream")).slipstreamPuzzle.Stage,
  "slipstream-reveal": async () => {
    const { SlipstreamRunPicture } = await import("../../src/puzzles/slipstreamRunPicture");
    return ({ puzzle }) => <SlipstreamRunPicture puzzle={puzzle} myAnswer={(puzzle as unknown as { __answer: string }).__answer} />;
  },
  "racing-reveal": async () => revealOf((await import("../../src/puzzles/racing")).racingPuzzle),
  // The reveal's picture of a run (the puzzle carries the answer as __answer).
  pool: async () => (await import("../../src/puzzles/pool")).poolPuzzle.Stage,
  homerun: async () => (await import("../../src/puzzles/homerun")).homerunPuzzle.Stage,
  "downhill-reveal": async () => {
    const { DownhillRunPicture } = await import("../../src/puzzles/downhillRunPicture");
    return ({ puzzle }) => <DownhillRunPicture puzzle={puzzle} myAnswer={(puzzle as unknown as { __answer: string }).__answer} />;
  },
  hover: async () => (await import("../../src/puzzles/hover")).hoverPuzzle.Stage,
  breaker: async () => (await import("../../src/puzzles/breaker")).breakerPuzzle.Stage,
  snake: async () => (await import("../../src/puzzles/snake")).snakePuzzle.Stage,
  blockfall: async () => (await import("../../src/puzzles/blockfall")).blockfallPuzzle.Stage,
  goldrush: async () => (await import("../../src/puzzles/goldrush")).goldrushPuzzle.Stage,
  fragile: async () => (await import("../../src/puzzles/fragile")).fragilePuzzle.Stage,
  bringdown: async () => (await import("../../src/puzzles/bringdown")).bringdownPuzzle.Stage,
  touchdown: async () => (await import("../../src/puzzles/touchdown")).touchdownPuzzle.Stage,
  pastlives: async () => (await import("../../src/puzzles/pastlives")).pastlivesPuzzle.Stage,
  sender: async () => (await import("../../src/puzzles/sender")).senderPuzzle.Stage,
  swallow: async () => (await import("../../src/puzzles/swallow")).swallowPuzzle.Stage,
  flail: async () => (await import("../../src/puzzles/flail")).flailPuzzle.Stage,
};

void STAGES[H.type]!().then((Stage) =>
  createRoot(document.getElementById("root")!).render(
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <BoxOver />
        <Stage puzzle={H.puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
      </div>
    </div>,
  ),
);

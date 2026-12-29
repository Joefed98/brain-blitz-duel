/**
 * Browser page for scripts/shots/looks-speed-b.ts (the December 2026 looks build): Tenfall, Snap, Hundred Metres and True
 * Colours each in the exact state its signed picture shows, on new-games-page.ts's Vite server. Pictures only: the state is
 * put together here, no round is played and nothing is graded.
 */
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { sprintScene } from "./looks-speed-b/sprint";
import { snapScene } from "./looks-speed-b/snap";
import { tendropScene } from "./looks-speed-b/tendrop";
import { truecoloursScene } from "./looks-speed-b/truecolours";

export interface SceneArgs {
  level: string;
  view: "play" | "win" | "loss" | "box-win" | "box-loss";
  /** The finish's progress, 0 to 1. */
  at: number;
}
export interface Scene {
  screen: ReactNode;
  box?: ReactNode;
  parts?: { win: [string, number][]; loss: [string, number][] };
  line?: { win: string; loss: string };
}

const SCENES: Record<string, (args: SceneArgs) => Scene> = { tendrop: tendropScene, snap: snapScene, sprint: sprintScene, truecolours: truecoloursScene };

const q = new URLSearchParams(location.search);
const view = (q.get("view") ?? "play") as SceneArgs["view"];
const scene = SCENES[q.get("game")!]!({ level: q.get("level") ?? "normal", view, at: Number(q.get("at") ?? 1) });
const result = view.endsWith("loss") ? "loss" : "win";
const parts = scene.parts?.[result] ?? [];
const outcome: RoundOutcome = result === "win" ? { result } : { result, cause: "clock" };
const score = parts.reduce((sum, [, v]) => sum + v, 0);
const box: PerformanceBox = {
  outcome,
  score: { shown: score, value: score, max: 200, text: String(score), pending: false },
  parts: parts.map(([name, value]) => ({ name, shown: value, value, max: null, text: String(value) })),
  line: scene.line?.[result] ?? "",
  button: { label: "Continue", onPress: () => undefined },
  still: q.get("still") !== "0",
};

createRoot(document.getElementById("root")!).render(
  <div data-arcade-play={q.get("game") === "tendrop" ? "" : undefined} data-puzzle-surface={q.get("game")!} style={{ position: "relative", height: "100dvh", display: "flex", flexDirection: "column", background: "#000", overflow: "hidden" }}>
    <div style={{ height: 52, flex: "none", background: "#04060c" }} />
    {scene.screen}
    {view.startsWith("box") ? (
      <div style={{ position: "absolute", inset: "52px 0 0", display: "grid", placeItems: "center", zIndex: 9 }}>
        <PerformanceBoxContext.Provider value={box}>{scene.box}</PerformanceBoxContext.Provider>
      </div>
    ) : null}
  </div>,
);

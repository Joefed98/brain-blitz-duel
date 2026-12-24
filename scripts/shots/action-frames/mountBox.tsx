/** The frame tool's box: a game's registered Box over its finish, on made-up stored values (a picture, never a score). */
import { createRoot } from "react-dom/client";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";

export interface BoxShot {
  score: number | null;
  parts: [string, number, number][];
  line: string;
  /** How far the count has got (1 all of it). */
  at?: number;
}

export function mountBox(Box: React.ComponentType, shot: BoxShot, win: boolean, header: number): void {
  document.getElementById("box-host")?.remove();
  const host = document.createElement("div");
  host.id = "box-host";
  host.style.cssText = `position:fixed;left:0;right:0;bottom:0;top:${header}px;display:grid;place-items:center`;
  document.body.appendChild(host);
  const at = shot.at ?? 1;
  const value: PerformanceBox = {
    outcome: win ? { result: "win" } : { result: "loss", cause: "clock" },
    score: { shown: shot.score === null ? null : Math.round(shot.score * at), value: shot.score, max: 200, text: shot.score === null ? "Scoring…" : String(Math.round(shot.score * at)), pending: false },
    parts: shot.parts.map(([name, v, max]) => ({ name, value: shot.score === null ? null : v, shown: shot.score === null ? null : v, max, text: shot.score === null ? "" : String(v) })),
    line: shot.line,
    button: { label: "Continue", onPress: () => {} },
    still: true,
  };
  createRoot(host).render(
    <PerformanceBoxContext.Provider value={value}>
      <Box />
    </PerformanceBoxContext.Provider>,
  );
}

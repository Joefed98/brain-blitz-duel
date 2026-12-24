/**
 * Sheets only (never imported by the app): mounts one game's performance box in the play area of the running dev page,
 * over the finish's settled last frame, with stand-in values, until the shared round end shows it itself.
 */
import { createRoot } from "react-dom/client";

import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { FlightpathBox } from "@/components/puzzles/boxes/FlightpathBox";
import { PuckRushBox } from "@/components/puzzles/boxes/PuckRushBox";
import { RingerBox } from "@/components/puzzles/boxes/RingerBox";
import { SwishBox } from "@/components/puzzles/boxes/SwishBox";

const BOXES = { bullseye: FlightpathBox, bintoss: SwishBox, alleyroll: RingerBox, puckrush: PuckRushBox } as const;

export function mountBox(game: keyof typeof BOXES, value: Omit<PerformanceBox, "button">): void {
  const area = document.querySelector<HTMLElement>("[data-game-stage] canvas")?.getBoundingClientRect();
  if (!area) throw new Error("no play area");
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:${area.left}px;top:${area.top}px;width:${area.width}px;height:${area.height}px;display:grid;place-items:center;z-index:50`;
  document.body.append(host);
  const Box = BOXES[game];
  createRoot(host).render(
    <PerformanceBoxContext.Provider value={{ ...value, button: { label: "Continue", onPress: () => undefined } }}>
      <Box />
    </PerformanceBoxContext.Provider>,
  );
}

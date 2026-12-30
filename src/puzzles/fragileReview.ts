import { FR_FLOOR_Y, FR_POP } from "@/lib/arcade/fragile";
import { replayFragileRun, type FragilePuzzleData } from "@/lib/duel/fragile";

export type Flight = {
  id: number;
  outcome: "home" | "marked" | "drop" | "knock" | "air";
  lifts: number;
  start: number;
  end: number;
  fades: number;
  marked: boolean;
};

/** Collect only the events on this tick. Effects from earlier ticks
 * linger in the renderer. The server replay is the sole source of facts. */
export function fragileReview(puzzle: FragilePuzzleData, answer: string) {
  const flights: Flight[] = [];
  const r = replayFragileRun(puzzle.seed, answer, puzzle.level, (s) => {
    for (const p of s.pops) {
      if (p.t !== s.tick) continue;
      if (p.k === FR_POP.launch) {
        flights[p.z] = {
          id: p.z,
          outcome: "air",
          lifts: 0,
          start: p.t,
          end: 0,
          fades: 0,
          marked: false,
        };
      }
      const f = flights[p.z];
      if (!f) continue;
      if (p.k === FR_POP.flick) f.lifts++;
      if (p.k === FR_POP.fade) f.fades++;
      if (p.k === FR_POP.mark) f.marked = true;
      if (p.k === FR_POP.smash || p.k === FR_POP.bank) {
        f.end = p.t;
        f.outcome =
          p.k === FR_POP.bank
            ? f.marked
              ? "marked"
              : "home"
            : p.y === FR_FLOOR_Y
              ? "drop"
              : "knock";
      }
    }
  });
  for (const f of flights) if (!f.end) f.end = r.state.tick;
  // Start on a loss worth learning from. On a clean run, find the
  // marked bank that needed the most saves.
  const first =
    flights.find((f) => f.outcome === "drop" || f.outcome === "knock") ??
    flights.find((f) => f.outcome === "air") ??
    flights.filter((f) => f.outcome === "marked").sort((a, b) => b.lifts - a.lifts)[0] ??
    flights[0];
  return {
    flights,
    first,
    most: r.most,
    marked: r.juggled,
    broken: r.broken,
    left: r.globes - flights.length,
  };
}

export function flightResult(f: Flight) {
  switch (f.outcome) {
    case "marked":
      return "Home with a snowflake";
    case "home":
      return "Through the ring";
    case "drop":
      return "Hit the spikes";
    case "knock":
      return "Broke on a second knock";
    case "air":
      return "Still in the air";
  }
}

export function flightTip(f: Flight) {
  if (f.outcome === "knock") return "Vary launch heights to keep them apart.";
  if (f.outcome === "drop")
    return f.marked
      ? "Save marked glass first. Bank it for the bonus."
      : "Tap the glass just above the spikes.";
  if (f.fades) return "The gold faded. Aim ahead of the moving ring.";
  if (f.outcome === "air") return "Keep more glass up together to fill it faster.";
  if (f.outcome === "home") return "For a snowflake, lift the group again as it fills.";
  return null;
}

/**
 * The game-feel kit's haptics (lane C, PR C3, 29 Nov 2026; presentation only): the one place the kit calls
 * `haptic()`, both in-game (a live board on screen, no demo, replay or reveal: lib/haptics.ts's gates), so
 * haptics-check's CALL_SITES lists this file once.
 *
 *  - the heartbeat: once a second while a pilot's run is tense (its last life), started and stopped by `setTense`;
 *  - the charge ramp: when the play area charges past OVERLOAD and LIGHTNING (lib/feel/combo.ts's milestones);
 *  - the last seconds' heartbeat (PR C4, components/fx/SurgePulse.tsx), through the same feelHeartbeat;
 *  - Overcharge (set 2, lib/feel/overcharge.ts): the charge ramp as it is about to start, the power-down as it ends.
 */
import { haptic } from "@/lib/haptics";
import { onComboMoment } from "./combo";
import { CRACKLE_FROM_LEVEL } from "./milestones";
import type { FeelPilotGame } from "./pilot";

/** The heartbeat's beat, ms (once a second, as a resting pulse quickened by the moment). */
export const HEARTBEAT_MS = 1000;

export function feelHeartbeat(): boolean {
  return haptic("heartbeat", { inGame: true });
}

export function feelCharge(): boolean {
  return haptic("charge", { inGame: true });
}

/** Overcharge's end (set 2): a soft power-down. */
export function feelPowerDown(): boolean {
  return haptic("powerDown", { inGame: true });
}

/** When each pilot's run is tense (its state, read structurally, never written): its last life. */
const num = (s: Record<string, unknown>, key: string): number | null => (typeof s[key] === "number" ? (s[key] as number) : null);
export const TENSE: Readonly<Partial<Record<FeelPilotGame, (s: Record<string, unknown>) => boolean>>> = {
  // High Rise (skylineRev 11+): one life left.
  skyline: (s) => num(s, "lives") === 1,
  // Breaker (a ladder level with lives): the last ball in play.
  breaker: (s) => num(s, "lives") === 1,
};

let beating: { game: string; timer: ReturnType<typeof setInterval> } | null = null;

/** Starts or stops the heartbeat for a pilot (the arcade observer calls it each frame; cheap when nothing changes). */
export function setTense(game: string, tense: boolean): void {
  if (tense && beating?.game === game) return;
  if (!tense && beating?.game !== game) return;
  if (beating) clearInterval(beating.timer);
  beating = null;
  if (!tense || typeof setInterval === "undefined") return;
  feelHeartbeat();
  beating = {
    game,
    timer: setInterval(() => {
      // The round left the screen (a reveal, a new page): stop rather than tick on silently.
      if (typeof document !== "undefined" && !document.querySelector("[data-game-stage]")) return setTense(game, false);
      feelHeartbeat();
    }, HEARTBEAT_MS),
  };
}

/** The arcade observer's frame: a pilot's tension from its state (a run's end stops the heartbeat). */
export function tenseFrame(game: string, state: object, over: boolean): void {
  const tense = TENSE[game as FeelPilotGame];
  if (!tense && beating?.game !== game) return;
  setTense(game, !over && !!tense?.(state as Record<string, unknown>));
}

/** Whether a heartbeat is running (checks). */
export function heartbeatRunning(): string | null {
  return beating?.game ?? null;
}

// The charge ramp on OVERLOAD and LIGHTNING (installed once, on first import).
let installed = false;
export function installChargeHaptics(): void {
  if (installed) return;
  installed = true;
  onComboMoment((m) => {
    if (m.kind === "milestone" && m.level >= CRACKLE_FROM_LEVEL) feelCharge();
  });
}

/** Test hook: stop the heartbeat. */
export function resetFeelHapticsForTest(): void {
  if (beating) clearInterval(beating.timer);
  beating = null;
}

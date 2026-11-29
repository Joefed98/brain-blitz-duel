/**
 * The pilot games' combo, as the feel kit sees it (lane C, PR C2; presentation only). Each pilot names the combo its
 * state already keeps (read structurally, never written); the arcade observer (lib/fx/arcade.ts) reports it each frame
 * and the kit (lib/fx/kit.ts) reports Ascend's. The store turns rises and breaks into moments for the effects layer
 * (components/fx/ComboCharge.tsx): a milestone callout, the frame's charge level, and a drain when the combo breaks.
 */
import { chargeLevel, milestoneCrossed, type Milestone } from "./milestones";
import type { FeelPilotGame } from "./pilot";
import { notePilotFrame } from "./surge";

const num = (s: Record<string, unknown>, key: string): number => (typeof s[key] === "number" ? (s[key] as number) : 0);

/** Each canvas pilot's combo, read from its state. */
export const COMBO_SOURCES: Readonly<Partial<Record<FeelPilotGame, (state: Record<string, unknown>) => number>>> = {
  // Breaker: bricks broken since the ball last touched the paddle (the no-touch chain).
  breaker: (s) => num(s, "chain"),
  // Gemstone: the steps of the cascade now running.
  matchup: (s) => num(s, "lastSteps"),
  // High Rise: perfect drops in a row.
  skyline: (s) => num(s, "streak"),
  // Summit: cards played in a row (the run).
  tripeaks: (s) => num(s, "run"),
};

/**
 * Games whose combo stays up after it ends (Gemstone's last cascade, Ascend's last run of fast taps): the charge
 * drains when it has not risen for this long.
 */
export const COMBO_IDLE_DRAIN_MS: Readonly<Partial<Record<FeelPilotGame, number>>> = {
  matchup: 1500,
  numhunt: 3500,
};

export type ComboMoment =
  | { kind: "milestone"; game: string; milestone: Milestone; level: number }
  | { kind: "level"; game: string; level: number }
  | { kind: "drain"; game: string; level: number };

const listeners = new Set<(m: ComboMoment) => void>();
let current: { game: string; combo: number; level: number; risenAt: number } | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function onComboMoment(fn: (m: ComboMoment) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(m: ComboMoment): void {
  for (const fn of listeners) fn(m);
}

function clearIdle(): void {
  if (idleTimer !== null) clearTimeout(idleTimer);
  idleTimer = null;
}

/** A pilot's combo is now `combo`. Rises past a milestone burst its word; a fall drains the charge. */
export function setCombo(game: string, combo: number, at: number = now()): void {
  const value = Number.isFinite(combo) ? Math.max(0, Math.floor(combo)) : 0;
  if (!current || current.game !== game) current = { game, combo: 0, level: 0, risenAt: at };
  const before = current.combo;
  if (value === before) return;
  const level = chargeLevel(value);
  const was = current.level;
  current.combo = value;
  current.level = level;
  if (value > before) {
    current.risenAt = at;
    const hit = milestoneCrossed(before, value);
    if (hit) emit({ kind: "milestone", game, milestone: hit, level });
    else if (level !== was) emit({ kind: "level", game, level });
    const idle = COMBO_IDLE_DRAIN_MS[game as FeelPilotGame];
    clearIdle();
    if (idle && level > 0 && typeof setTimeout !== "undefined") idleTimer = setTimeout(() => breakCombo(game), idle);
    return;
  }
  // A fall: the combo broke (or restarted lower).
  clearIdle();
  if (was > 0) emit({ kind: "drain", game, level });
}

/** The combo broke (a wrong tap, the run ended, the stage went away). */
export function breakCombo(game: string): void {
  if (!current || current.game !== game) return;
  setCombo(game, 0);
}

/** The arcade observer's frame: reads a canvas pilot's combo from its state. */
export function comboFrame(game: string, state: object, over: boolean): void {
  notePilotFrame(game);
  const source = COMBO_SOURCES[game as FeelPilotGame];
  if (!source) return;
  setCombo(game, over ? 0 : source(state as Record<string, unknown>));
}

/** The charge level now (0 with no pilot combo). */
export function comboLevel(): number {
  return current?.level ?? 0;
}

/** Test hook: forget the combo, the timer and nothing else (listeners stay). */
export function resetComboForTest(): void {
  clearIdle();
  current = null;
}

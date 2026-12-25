/**
 * Shared clock. All round deadlines derive from the server-stamped
 * `phase_started_at`, so every phone needs to agree on "now". We ask the server
 * for its time a few times, keep the sample with the shortest round trip, and
 * store offset = server_time − (client_time − rtt / 2).
 */

import { POLICIES, fetchFor, withDeadline } from "@/lib/net/request";

import { serverTimeFn } from "./time.functions";

/**
 * A sample's time limit, ms, and the slowest round trip kept once the clock has been measured (8 Nov 2026, the
 * performance audit's item 6): a sample's error is up to half its round trip, so a 2 s trip could leave the
 * clock ~1 s out, close to the room's 1.5 s receipt check. A stalled sample no longer holds the room screen.
 */
export const CLOCK_SAMPLE_TIMEOUT_MS = 3_000;
export const CLOCK_MAX_RTT_MS = 1_000;

/**
 * Re-measured at every round (19 Oct 2026, #115's audit item 7): a device clock that moved after the
 * last measurement (an automatic time update, a phone asleep in a pocket) left `serverNow` reading
 * ahead, and a phone more than 1.5 s ahead had the last taps of Flash, Bang On, Ascend and
 * Lightbender dropped by the room's receipt check (grade.ts latestTapMs). The room page re-measures
 * at each new round and whenever the app comes back to the foreground; clock-round-check proves it.
 */
let deviceNow: () => number = () => Date.now();
let fetchServerTime: () => Promise<{ now: number }> = () => serverTimeFn({ fetch: fetchFor(POLICIES.clock) });

/** Checks only: stand-ins for the device clock and the server's time. */
export function setClockSourcesForCheck(sources: {
  deviceNow?: () => number;
  serverTime?: () => Promise<{ now: number }>;
}): void {
  if (sources.deviceNow) deviceNow = sources.deviceNow;
  if (sources.serverTime) fetchServerTime = sources.serverTime;
}

let offsetMs = 0;
let calibrating: Promise<void> | null = null;
let calibrated = false;

let demoNow: number | null = null;

export function serverNow(): number {
  return demoNow ?? deviceNow() + offsetMs;
}

/**
 * The intro demo's touches only (src/components/duel/StagedDemo.tsx): runs `run` with the round's clock at the moment the
 * touch was recorded, or each would land a frame late and a game played against the clock would drift off its recording.
 */
export function withDemoClock<T>(at: number, run: () => T): T {
  demoNow = at;
  try {
    return run();
  } finally {
    demoNow = null;
  }
}

export function clockOffsetMs(): number {
  return offsetMs;
}

async function sample(): Promise<{ offset: number; rtt: number } | null> {
  try {
    const before = deviceNow();
    const { now } = await withDeadline(fetchServerTime(), CLOCK_SAMPLE_TIMEOUT_MS);
    const after = deviceNow();
    if (!Number.isFinite(now)) return null;
    const rtt = after - before;
    return { offset: now - (after - rtt / 2), rtt };
  } catch {
    return null;
  }
}

/** Measures the offset afresh. Called on load, at room start, at every round and on returning to the app. */
export async function calibrateServerClock(): Promise<void> {
  if (typeof window === "undefined") return;
  if (calibrating) return calibrating;
  calibrating = (async () => {
    let best: { offset: number; rtt: number } | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const taken = await sample();
      if (taken && (!best || taken.rtt < best.rtt)) best = taken;
    }
    // A slow trip is kept only when nothing better was ever measured (better than the device's own clock).
    if (best && (best.rtt <= CLOCK_MAX_RTT_MS || !calibrated)) {
      offsetMs = Math.round(best.offset);
      calibrated = true;
    }
  })();
  try {
    await calibrating;
  } finally {
    calibrating = null;
  }
}

/** Whether the server's clock has been measured since the app opened. */
export const clockMeasured = () => calibrated;

/** Calibrates once per page load. */
export async function initServerClock(): Promise<void> {
  if (calibrated) return;
  await calibrateServerClock();
}

export function toMs(timestamp: string | null | undefined): number | null {
  if (!timestamp) return null;
  const value = new Date(timestamp).getTime();
  return Number.isFinite(value) ? value : null;
}

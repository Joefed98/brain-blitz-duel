import { burstEdge, BURST_INPUT_FIRE, type BurstDirection, type BurstState } from "./burst";

/** Revision 17. The latest still-held source wins. Read the last dispatched
 * direction and fire parity from the simulation, never from DOM event order. */
export function burstControls() {
  const held = new Map<string, -1 | 1>();
  let pending: "tap" | "key" | null = null;
  let blockedTicks = 0;

  function clear() {
    held.clear();
    pending = null;
  }
  return {
    clear,
    press(source: string, dir: -1 | 1) {
      if (!held.has(source)) held.set(source, dir);
    },
    release(source: string) {
      held.delete(source);
    },
    shoot(source: "tap" | "key") {
      // A single latch, even if multiple pointers tap between frames.
      pending = source;
      blockedTicks = 0;
    },
    cancelTap() {
      if (pending === "tap") pending = null;
    },
    tick(s: BurstState) {
      let dir: BurstDirection = 0;
      for (const value of held.values()) dir = value;
      const event = burstEdge(s, dir, pending !== null);
      // Give a simultaneous shot the next free slot, up to two ticks later.
      // Never buffer a tap until the beam cooldown ends.
      if (pending) {
        blockedTicks++;
        if (event?.k === BURST_INPUT_FIRE || blockedTicks > 2) pending = null;
      }
      return event;
    },
  };
}

/**
 * Pinball's thumb zones on the phone: which flippers are held, from any number
 * of fingers (and keys) at once. Each pointer holds the side of the arena it
 * went down on until it lifts, so holding both halves raises both flippers and
 * lifting one finger drops only its own flipper (another finger still on that
 * side keeps it up). A press shorter than a tick is latched so its flipper still
 * rises for one tick. Phone-side only: the sim sees just the held bitmask the
 * Stage records (PIN_INPUT_FLIPPERS).
 */
import { PIN_LEFT, PIN_PULL_MAX, PIN_RIGHT } from "./pinball";
import { P4_LANE_COUNT } from "./pinball4";
import { PLUNGER_CANCEL_PX, PLUNGER_PULL_PX } from "./pinballPlungerTuning";

export interface PinHeldTracker {
  /** A finger or key went down on side 0 (left) or 1 (right). */
  down: (id: number | string, side: number) => void;
  /** That finger or key lifted (or was cancelled). */
  up: (id: number | string) => void;
  /** Everything lifted (a new run). */
  clear: () => void;
  /** The mask to send for the next tick: held now, plus anything pressed since the last tick. */
  takeTick: () => number;
  /** The mask held right now (no latch). */
  held: () => number;
}

export function pinHeldTracker(): PinHeldTracker {
  const pointers = new Map<number | string, number>();
  let latched = 0;
  const bit = (side: number) => (side === 0 ? PIN_LEFT : PIN_RIGHT);
  const held = () => {
    let mask = 0;
    for (const side of pointers.values()) mask |= bit(side);
    return mask;
  };
  return {
    down: (id, side) => {
      pointers.set(id, side === 0 ? 0 : 1);
      latched |= bit(side);
    },
    up: (id) => {
      pointers.delete(id);
    },
    clear: () => {
      pointers.clear();
      latched = 0;
    },
    takeTick: () => {
      const mask = held() | latched;
      latched = 0;
      return mask;
    },
    held,
  };
}

/** Which flipper a screen x drives: the left or right half of the arena box. */
export function pinSideOf(box: { left: number; width: number } | undefined, clientX: number): number {
  if (!box || box.width < 1) return 0;
  return clientX < box.left + box.width / 2 ? 0 : 1;
}

/* ============ The plunger (pinRev 13, 23 Dec 2026; docs/arcade-standard/pinball.md "pinRev 13") ============ */

/** How far a thumb that has moved `px` table px down has pulled the plunger: 0 inside the cancel distance, else its power + 1. */
export function pinPullOf(px: number): number {
  const past = px - PLUNGER_CANCEL_PX;
  if (!(past > 0)) return 0;
  return Math.min(PIN_PULL_MAX, 1 + Math.trunc((past * PIN_PULL_MAX) / PLUNGER_PULL_PX));
}

/** What the sim is told: the pull, the halves the thumbs landed on, and 1 when it is let go to launch. */
export interface PinPull {
  pull: number;
  sides: number;
  go: number;
}

export interface PinPlungerTracker {
  /** A thumb landed on a half (0 left, 1 right) at `y` table px. The first one pulls; one on the other half unnames the ramp. */
  down: (id: number, side: number, y: number) => void;
  move: (id: number, y: number) => void;
  /** A thumb lifted. The pulling one lets the plunger go: past the cancel distance it launches, inside it nothing does. */
  up: (id: number) => void;
  /** The phone took a touch away: the plunger springs back and nothing launches. */
  cancel: (id: number) => void;
  /** Keys: one letter lane further (1) or back (−1), then a flipper key names the ramp and launches as it lifts. */
  lane: (by: number) => void;
  keyDown: (side: number) => void;
  keyUp: (side: number) => void;
  clear: () => void;
  /** What to log on the next tick, or null when nothing has changed since the last one. */
  takeTick: () => PinPull | null;
}

export function pinPlungerTracker(): PinPlungerTracker {
  const bit = (side: number) => (side === 0 ? PIN_LEFT : PIN_RIGHT);
  const thumbs = new Map<number, number>();
  let puller: { id: number; y: number } | null = null;
  let keys = 0;
  let lanes = 0;
  let pull = 0;
  let go: PinPull | null = null;
  let told = "0:0";
  const sides = () => {
    let mask = keys;
    for (const side of thumbs.values()) mask |= bit(side);
    return mask;
  };
  const drop = () => {
    thumbs.clear();
    puller = null;
    keys = 0;
    lanes = 0;
    pull = 0;
  };
  const letGo = () => {
    if (pull > 0) go = { pull, sides: sides(), go: 1 };
    drop();
  };
  return {
    down: (id, side, y) => {
      if (keys || lanes) drop();
      thumbs.set(id, side === 0 ? 0 : 1);
      if (!puller) puller = { id, y };
    },
    move: (id, y) => {
      if (puller?.id === id) pull = pinPullOf(y - puller.y);
    },
    up: (id) => {
      if (puller?.id === id) letGo();
      else thumbs.delete(id);
    },
    cancel: (id) => {
      if (puller?.id === id) drop();
      else thumbs.delete(id);
    },
    lane: (by) => {
      if (puller) return;
      lanes = Math.max(0, Math.min(P4_LANE_COUNT, lanes + by));
      // The middle of that lane's powers.
      pull = lanes ? 1 + Math.trunc(((2 * lanes - 1) * PIN_PULL_MAX) / (2 * P4_LANE_COUNT)) : 0;
    },
    keyDown: (side) => {
      if (!puller) keys |= bit(side);
    },
    keyUp: (side) => {
      if (keys & bit(side)) letGo();
    },
    clear: () => {
      drop();
      go = null;
      told = "0:0";
    },
    takeTick: () => {
      if (go) {
        const out = go;
        go = null;
        told = "0:0";
        return out;
      }
      const mask = sides();
      const now = `${pull}:${mask}`;
      if (now === told) return null;
      told = now;
      return { pull, sides: mask, go: 0 };
    },
  };
}

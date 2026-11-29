/**
 * Crazy Golf's aim from the player's gestures (lane F, desktop size PR 3b, 29 Nov 2026; the landscape board,
 * lib/gameFrame/landscape.ts): the one place the stage turns a pull (a drag from where the finger went down to where it
 * is now) or an aim key into the aim and the shot it sends, so landscape-check runs the stage's own arithmetic. The
 * stage hands these the points as the world sees them (ArcadeCanvasStage maps a pointer through tapMapping.ts
 * `arenaPointer`, which on a turned board is the inverse turn; a drag's vector is `arenaDelta` of the screen's) and
 * the keys as they were pressed (aim left and right turn the aim the same way on screen whatever the board's
 * orientation, and up and down set a power, not a direction, so no key turns with the board). Pure: no sim import.
 */

/** A pull this long (world px) is full power; a shorter one than MIN_PULL is let go without a putt. */
export const GOLF_FULL_PULL = 150;
export const GOLF_MIN_PULL = 12;

export interface GolfAimState {
  dx: number;
  dy: number;
  power: number;
  chip?: boolean;
}

/** The pull from the touch-down point to the point now (world px): the putt goes the other way. Null while too short. */
export function golfPull(
  anchor: { x: number; y: number } | null,
  x: number,
  y: number,
  chip: boolean,
): (GolfAimState & { chip: boolean; hx: number; hy: number }) | null {
  if (!anchor) return null;
  const dx = anchor.x - x;
  const dy = anchor.y - y;
  const len = Math.hypot(dx, dy);
  if (len < GOLF_MIN_PULL) return null;
  return { dx: dx / len, dy: dy / len, power: Math.min(1, len / GOLF_FULL_PULL), chip, hx: x, hy: y };
}

/** The aim a key press gives (null: not an aim key). Left / Right turn the aim 3°, Up / Down move the power by 4 %. */
export function golfAimOfKey(cur: GolfAimState, key: string): GolfAimState | null {
  const turn = (deg: number): GolfAimState => {
    const r = (deg * Math.PI) / 180;
    return { dx: cur.dx * Math.cos(r) - cur.dy * Math.sin(r), dy: cur.dx * Math.sin(r) + cur.dy * Math.cos(r), power: cur.power };
  };
  if (key === "ArrowLeft") return turn(-3);
  if (key === "ArrowRight") return turn(3);
  if (key === "ArrowUp") return { ...cur, power: Math.min(1, cur.power + 0.04) };
  if (key === "ArrowDown") return { ...cur, power: Math.max(0.02, cur.power - 0.04) };
  return null;
}

/** The shot's input fields for an aim: kind (putt or chip), the direction in 1/4000ths and the power (0 to `powerMax`). */
export function golfShotFields(
  aim: { dx: number; dy: number; power: number },
  chip: boolean,
  kinds: { putt: number; chip: number },
  powerMax: number,
): { k: number; a: number; b: number; c: number } {
  return {
    k: chip ? kinds.chip : kinds.putt,
    a: Math.round(aim.dx * 4000),
    b: Math.round(aim.dy * 4000),
    c: Math.max(1, Math.round(aim.power * powerMax)),
  };
}

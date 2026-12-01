/**
 * Upright sprites on a turned world (lane F, 29 Nov 2026, Joe: only the gameplay geometry turns; lib/gameFrame/landscape.ts):
 * while a world is drawn turned (the landscape board's rotor, a quarter turn clockwise), everything with an obvious "up" that
 * is not play geometry, such as a character or figure, a flag, a sign or an icon drawn in the world, is turned back by
 * `turn` radians about its own anchor, so it reads upright on screen and stays where it was. Display only: a setting of
 * this one draw's, removed after it; nothing is moved, hit areas and play are unchanged, nothing reaches a sim. Text has its
 * own wrapper (uprightText.ts); painters that cache a layer holding such a sprite key the cache on `spriteTurn()`.
 */
type Ctx = CanvasRenderingContext2D;

let turn = 0;

/** Runs `draw` with the sprites' turn set (0: none, as always), restoring the previous setting whatever happens. */
export function withUprightSprites<T>(radians: number, draw: () => T): T {
  const before = turn;
  turn = radians;
  try {
    return draw();
  } finally {
    turn = before;
  }
}

/** The turn that sets a sprite upright now (0 outside a turned world). */
export const spriteTurn = (): number => turn;

/** Draws a sprite with an obvious "up": turned back about (cx, cy) on a turned world, exactly as it is otherwise. */
export function uprightSprite(ctx: Ctx, cx: number, cy: number, draw: () => void): void {
  if (!turn) {
    draw();
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.translate(-cx, -cy);
  try {
    draw();
  } finally {
    ctx.restore();
  }
}

/**
 * How a figure that stands beside a ball and follows the shot's line (Crazy Golf's Captain) is placed: `angle` radians about
 * the ball, `mirror` flipping it left to right first. Upright (turn 0) it is turned to the shot's line, exactly as always.
 * On a turned world it stands head up on screen, on the side the shot goes (mirrored for a shot to the screen's left; the
 * world turned a quarter clockwise sends the line (dx, dy) to (-dy, dx), so its screen x is -dy).
 */
export function figureStance(turnRadians: number, dx: number, dy: number): { angle: number; mirror: boolean } {
  if (!turnRadians) return { angle: Math.atan2(dy, dx), mirror: false };
  return { angle: turnRadians, mirror: -dy < -1e-9 };
}

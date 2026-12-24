type Context = CanvasRenderingContext2D;
type Frame = { ctx: Context; W: number; H: number };
/** The near wall, gun and panel the finish draws instead of the gallery's (world px; aim and muzzle in view px). */
export type IronNear = {
  wall(ctx: Context, v: View, t: number): void;
  gun(ctx: Context, aimX: number, aimY: number, t: number, recoil: number, flash: number): void;
  panel(ctx: Context, v: View): void;
  muzzle(aimX: number, aimY: number): { X: number; Y: number };
};
type View = { W: number; H: number; sc: number; ox: number; x0: number; x1: number; y1: number };
export declare const ironBrushes: {
  iron3: { HY: number; view(W: number, H: number): View; sky(ctx: Context, v: View, t: number): void; ranges(ctx: Context, v: View): void };
  fin4: { MOMENT: number; iron(frame: Frame, time: number, win: boolean, near?: IronNear): void };
};

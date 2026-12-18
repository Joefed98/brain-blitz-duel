type Context = CanvasRenderingContext2D;
type Frame = { ctx: Context; W: number; H: number };
type View = { W: number; H: number; sc: number; ox: number; x0: number; x1: number; y1: number };
export const ironBrushes: {
  iron3: { HY: number; view(W: number, H: number): View; sky(ctx: Context, v: View, t: number): void; ranges(ctx: Context, v: View): void };
  fin4: { MOMENT: number; iron(frame: Frame, time: number, win: boolean): void };
};

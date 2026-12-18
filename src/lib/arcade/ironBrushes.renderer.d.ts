type Context = CanvasRenderingContext2D;
type Frame = { ctx: Context; W: number; H: number };
export const ironBrushes: {
  fin4: { MOMENT: number; iron(frame: Frame, time: number, win: boolean): void };
};

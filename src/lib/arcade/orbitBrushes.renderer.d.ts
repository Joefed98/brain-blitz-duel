type Context = CanvasRenderingContext2D;
type Frame = { ctx: Context; W: number; H: number };
export declare const orbitBrushes: {
  pop(ctx: Context, label: string, x: number, y: number, k: number, opts: { size: number; color?: string; glow?: string; rise?: number }): void;
  text(ctx: Context, s: string, x: number, y: number, size: number, o?: Record<string, unknown>): void;
  seg(t: number, a: number, b: number): number;
  fin: { MOMENT: number; orbit(frame: Frame, time: number, win: boolean): void };
};

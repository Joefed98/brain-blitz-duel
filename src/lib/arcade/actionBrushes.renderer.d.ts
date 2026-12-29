type Context = CanvasRenderingContext2D;
type Frame = { ctx: Context; W: number; H: number };
type Finish = (frame: Frame, time: number, win: boolean) => void;
type Patch = (
  ctx: Context,
  walls: { xL: number; xR: number },
  side: number,
  top: number,
  bottom: number,
  time: number,
  held?: boolean,
  camera?: number,
) => void;
export declare const brushes: {
  pop(ctx: Context, label: string, x: number, y: number, k: number, opts: { size: number }): void;
  fin: Record<"moon" | "grap" | "rise", Finish>;
  fin4: { roof: Finish };
  moon: {
    lantern(
      ctx: Context,
      x: number,
      y: number,
      t: number,
      scale: number,
      registered?: boolean,
    ): void;
    walls(
      ctx: Context,
      layout: { W: number; H: number; wall: number },
      cam: number,
      t: number,
    ): void;
    vines: Patch;
    ice: Patch;
    ninja(
      ctx: Context,
      box: { x: number; y: number; w: number; h: number },
      pose: unknown,
      face: number,
      t: number,
      opts: { showBox: boolean },
    ): void;
  };
  pose(name: string, phase?: number): unknown;
  captain(
    ctx: Context,
    x: number,
    y: number,
    size: number,
    pose: unknown,
    opts: { t: number; wind: number },
  ): void;
  captainBackLit(
    ctx: Context,
    x: number,
    y: number,
    size: number,
    phase: number,
    opts: { t: number; rot: number },
  ): void;
  grap: {
    back(ctx: Context, w: number, h: number, cam: number, t: number): void;
    motes(ctx: Context, w: number, h: number, t: number): void;
  };
  grap3: {
    platform(
      ctx: Context,
      x: number,
      top: number,
      floor: number,
      layout: { W: number; thickness: number },
      lit: boolean,
    ): void;
    vine(
      ctx: Context,
      x: number,
      y: number,
      rx: number,
      ry: number,
      glow: number,
      t: number,
      held: boolean,
    ): void;
    track(ctx: Context, x0: number, x1: number, y: number, ax: number): void;
  };
  roof4: {
    scene(
      frame: Frame,
      t: number,
      opts: {
        play: boolean;
        bleed?: number;
        route?: { open: number; at: number; until: number } | undefined;
        moves: { at: number; to: number; kind: string }[];
        haz: { wall: number; kind: string; a: number; b: number }[];
      },
    ): unknown;
    hero(
      frame: Frame,
      t: number,
      scene: unknown,
      opts: { draw(ctx: Context, q: { x: number; y: number }, size: number, rot: number): void },
    ): void;
  };
  rise2: {
    sky(ctx: Context, w: number, h: number, t: number): void;
    city(
      ctx: Context,
      w: number,
      h: number,
      cam: number,
      t: number,
      options?: { lit: number; ground?: number },
    ): void;
    block(
      ctx: Context,
      x: number,
      y: number,
      w: number,
      h: number,
      opts: { gold: boolean; seed: number; sheen?: number; glow?: boolean },
    ): void;
    crane(
      ctx: Context,
      w: number,
      y: number,
      x: number,
      t: number,
      cone: { x: number; y: number; w: number },
    ): void;
  };
};

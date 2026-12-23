/** Each game's pictures: the clock left and the score in the real header, and the module that draws the play screen. */
export interface Mock {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  ratio: number;
  frame: string;
  /** The canvas under the flat one, for the 3D engine's games. */
  deep: HTMLCanvasElement;
}
export interface MockModule {
  /** Draws the frame; returns the play area's size in CSS px. */
  draw(m: Mock): Promise<{ play: [number, number]; extra?: string }>;
}
export interface MockGame {
  seconds: number;
  frames: Record<string, { left: number; score: number }>;
  load(): Promise<MockModule>;
}

const set = (total: number, mid: [number, number], win: number, loss: number, winScore = 200) => ({
  start: { left: total, score: 0 },
  mid: { left: mid[0], score: mid[1] },
  "win-1": { left: win, score: winScore },
  "win-2": { left: win, score: winScore },
  "win-3": { left: win, score: winScore },
});
const loss = (left: number, score: number) => ({
  "loss-1": { left, score },
  "loss-2": { left, score },
  "loss-3": { left, score },
});

export const GAMES: Record<string, MockGame> = {
  matchup: {
    seconds: 90,
    frames: { ...set(90, [48, 96], 9, 0), ...loss(0, 151) },
    load: () => import("./matchup"),
  },
  bubble: {
    seconds: 90,
    frames: { ...set(90, [52, 88], 14, 0), ...loss(21, 122) },
    load: () => import("./bubble"),
  },
  inkbridge: {
    seconds: 120,
    frames: { ...set(120, [58, 85], 33, 0), ...loss(0, 113) },
    load: () => import("./inkbridge"),
  },
  tilt: {
    seconds: 90,
    frames: {
      ...set(90, [44, 96], 17, 0),
      ...loss(0, 141),
      held: { left: 47, score: 96 },
      "dip-1": { left: 52, score: 96 },
      "dip-2": { left: 51, score: 96 },
      "dip-3": { left: 51, score: 96 },
    },
    load: () => import("./tilt"),
  },
  outpost: {
    seconds: 120,
    frames: { ...set(120, [63, 104], 12, 0), ...loss(38, 86) },
    load: () => import("./outpost"),
  },
};

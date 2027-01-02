/** How each race's rivals are drawn from their runs, by puzzle type: the phones' and the TV's side of solo.ts. Never in the Worker. */

export interface RaceLook {
  /**
   * The numbers of a run that place it on the course, and the furthest each may be eased: when the server's word moves a rival
   * from where this screen had them, the difference is let out over a few frames, and a longer one is a real jump.
   */
  ease: Readonly<Record<string, number>>;
  /** The run's part of the course those are measured in, where it isn't one line (Vertigo's pieces): nothing is eased across two. */
  within?: string;
  /** How far down the stage a word goes, px: under what the game itself keeps at the top. */
  words: number;
  /** Where a run is in the world, for the renderers that only ask that. */
  at(run: never): { gx: number; gy: number };
}
type N = Record<string, number>;
const look = (words: number, ease: RaceLook["ease"], at: (run: N) => { gx: number; gy: number }, within?: string): RaceLook => ({ words, ease, at: at as RaceLook["at"], ...(within ? { within } : {}) });
const PX = 256;

export const RACE_LOOKS: Readonly<Record<string, RaceLook>> = {
  hover: look(10, { x: 220 * PX, y: 220 * PX }, (s) => ({ gx: s["x"]!, gy: s["y"]! })),
  downhill: look(118, { px: 160 * PX, py: 220 * PX }, (s) => ({ gx: s["px"]!, gy: s["py"]! })),
  vertigo: look(10, { at: 1 << 20, u: 1 << 18, h: 1 << 18 }, (s) => ({ gx: s["at"]!, gy: s["u"]! }), "pi"),
  swerve: look(84, { x: 1 << 20, y: 1 << 20, z: 1 << 20 }, (s) => ({ gx: s["x"]!, gy: s["z"]! })),
  slipstream: look(10, { pos: 1 << 20, lat: 256, height: 256 }, (s) => ({ gx: s["pos"]!, gy: s["lat"]! })),
  racing: look(10, { s: 1 << 20, x: 1 << 18 }, (s) => ({ gx: s["s"]!, gy: s["x"]! })),
  ricochet: look(10, { x: 400, y: 260 * PX }, (s) => ({ gx: s["x"]!, gy: s["y"]! })),
  orbit: look(10, { x: 260 * PX, y: 260 * PX }, (s) => ({ gx: s["x"]!, gy: s["y"]! })),
};

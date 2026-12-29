/** The leans (-1 left … 1 right) and headings (radians) Downhill's flat skier has a picture for (downhillFlat.data.ts). */
export const DOWNHILL_LEANS = [-1, -0.5, 0, 0.5, 1] as const;
export const DOWNHILL_YAWS = [-0.3, 0, 0.3] as const;
/** The nearest entry's index. */
export const nearestOf = (list: readonly number[], v: number): number => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b]! - v) ? i : b), 0);

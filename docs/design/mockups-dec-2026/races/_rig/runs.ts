/** A recorded paper run in the browser: the state at any moment, smoothed between ticks. */
export interface Run { game: string; id: string; level: "normal" | "expert"; seed: number; len: number; t: number | null; at90: number; splits: (number | null)[]; count: Record<string, number>; acts: number[]; states: any[] }
export const load = async (game: string, level: string, id: string, seed = 1): Promise<Run> => (await fetch(`/.shots/races/${game}-${level}-${id}-${seed}.json`)).json();
/** The game's header follows the race: the clock left, and the points the distance has earned. */
export function header(clock: number, share: number) { const H = (window as any).__rig; H.ms = Math.max(0, 90 - clock) * 1000; H.score = Math.round(148 * Math.min(1, share)); }
/** What the frame says beside itself, read by shoot.ts. */
export const say = (o: Record<string, unknown>) => { (window as any).__say = o; };

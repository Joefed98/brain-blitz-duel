/** The mountain is built from its deal, so our course is set into the deal before the stage is mounted. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { course, HALF, line } from "./model";
const w = window as any, c = course(w.__course.level), take: number[] = w.__course.take ?? [0, 0, 0, 0, 0, 0], L = line(c, take), M = 20, X0 = 195;
/** The rolls are real shapes in the hill: it eases, lips over, then falls away. */
const lips = L.lips.map((l) => l.s), slope = (s: number) => { let g = c.slope(s); for (const l of lips) { const d = s - l; if (d > -9 && d <= 0) g += (0.02 - g) * Math.sin((Math.PI * (d + 9)) / 18) ** 2 * 0.95; if (d > 0 && d < 12) g += 0.3 * Math.sin((Math.PI * d) / 12); } return g; };
const hill: { y: number; g: number }[] = []; for (let s = 0; s <= c.len; s += 1.5) hill.push({ y: Math.round(s * M), g: Math.round(slope(s) * 1000) });
const gates = L.gates.map((g) => ({ x: Math.round(X0 + g.x * M), y: Math.round(g.s * M), hw: g.hw }));
w.__downhill = { c, L, take };
Object.assign(w.__mechHooks, {
  "downhill.downhillInit": (orig: any, a: any[]) => { const s = orig(...a); s.plan = { ...s.plan, gates, gold: [], finish: Math.round(c.len * M), hill, parSplits: [] }; return s; },
  "downhill.downhillPoles": (_: any, [, g]: any[]) => [(g.x - (g.hw ?? 4) * M) * 256, (g.x + (g.hw ?? 4) * M) * 256],
  "downhill3dLayout.dh3dWidths": () => ({ fence: HALF, piste: HALF - 0.6, arch: HALF + 1.1 }),
});
w.__setupHooks = { ...w.__mechHooks };

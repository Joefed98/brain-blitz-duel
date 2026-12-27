import type { ThemeScreen } from "../../../../../scripts/theme-screens";
import career from "../../../../../scripts/screens/career";
import { TABS_FINAL_FRAMES } from "../../../../../scripts/screens/tabs-final";
export interface Job { id: string; page: string; base: string; tall?: boolean; o?: Record<string, unknown> }
const C = Object.fromEntries(career().map((s) => [s.name, s]));
export const BASES: Record<string, () => ThemeScreen> = {
  bare: () => ({ name: "bare", mode: "rated", globals: { __harnessRated: { screen: "vs-art" } }, waitMs: 200 }) as ThemeScreen,
  home: () => TABS_FINAL_FRAMES().home!, career: () => C["career: overview"]!,
};
const one = (k: string, base = "bare"): Job => ({ id: k, page: k, base });
export const JOBS: Job[] = [1, 2, 3, 4].flatMap((f) => [...["a1", "a2", "b1", "b2"].map((d) => one(`${f}${d}`)), one(`${f}home`, "home"), one(`${f}career`, f === 2 ? "bare" : "career"), one(`${f}report`)]).concat([{ ...one("all"), tall: true }]);

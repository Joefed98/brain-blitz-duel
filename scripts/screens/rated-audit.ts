/**
 * The rated audit's two new lines (24 Dec 2026; docs/audit-dec24/rated.md F6 and F8), for theme-check and no-wrap-check:
 * the search once no recorded run can be played, and the result of a match the ratings engine refused. Each drawn dark and
 * light at every size, from scripts/rated-fixture.tsx. Found by scripts/area-screens.ts.
 */
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const rated = (screen: string) => ({ mode: "rated" as const, plain: true, globals: { __harnessRated: { screen } } });

const DARK: ThemeScreen[] = [
  { name: "rated audit: searching with no recorded run", ...rated("searching-no-recorded") },
  { name: "rated audit: a match that couldn't be rated", ...rated("result-not-rated"), waitMs: 1600 },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];

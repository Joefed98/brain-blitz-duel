import type { ThemeScreen } from "../../../../../scripts/theme-screens";
import { TABS_FINAL_FRAMES } from "../../../../../scripts/screens/tabs-final";
import { tierFor } from "../../../../../src/lib/rated/tiers";
export interface Job { id: string; page: string; base?: string; o?: Record<string, unknown>; full?: boolean; scroll?: number; clip?: string; /** Scroll so the new part is in view. */ see?: boolean }
const F = TABS_FINAL_FRAMES();
/** Compete's fixture at this round's rating, so one player runs through every picture. */
const compete = (): ThemeScreen => {
  const g = F.compete!.globals as { __harnessRatedStatus: { me: object; standing: object } }, s = g.__harnessRatedStatus, r = { ...tierFor(1482, null), rating: 1482 };
  return { ...F.compete!, globals: { ...g, __harnessRatedStatus: { ...s, me: { ...s.me, rank: r }, standing: { ...s.standing, rank: r, puzzles: { rating: 1530, matches: 22 }, arcade: { rating: 1410, matches: 18 } } } } };
};
export const BASES: Record<string, () => ThemeScreen> = {
  bare: () => ({ name: "bare", mode: "rated", globals: { __harnessRated: { screen: "vs-art" } }, waitMs: 200 }) as ThemeScreen,
  home: () => F.home!, compete, you: () => F.you!,
};
const dirs = ["A", "B", "C"] as const;
const SEARCH: Job[] = dirs.flatMap((dir) => {
  const s = (id: string, o: object): Job => ({ id: `4${dir}-${id}`, page: "search", o: { dir, ...o } });
  const x = { A: 5600, B: 5600, C: 5600 }[dir];
  return [s("1-start", { t: 650 }), s("2-5s", { t: 5250 }), s("3-30s", { t: 30400 }), s("4-cancel", { t: 12200, cancelAt: 12000 }), s("5-found", { t: x + 330, foundAt: x }), s("6-landing", { t: x + 620, foundAt: x }), s("7-vs", { t: x + 1500, foundAt: x }), ...(dir === "A" ? [s("8-long", { t: x + 1500, foundAt: x, long: true })] : [])];
});

const FEED: Job[] = [
  ...dirs.flatMap((d): Job[] => [
    { id: `1${d}-1-home`, page: `1${d}-home`, base: "home" },
    { id: `1${d}-2-compete`, page: `1${d}-compete`, base: "compete", see: true },
    { id: `1${d}-5-solo-home`, page: `1${d}-home`, base: "home", o: { solo: true } },
    { id: `1${d}-6-solo-compete`, page: `1${d}-compete`, base: "compete", see: true, o: { solo: true } },
    { id: `1${d}-7-long`, page: `1${d}-compete`, base: "compete", see: true, o: { long: true } },
    { id: `1${d}-3-items`, page: "items", o: { dir: d }, clip: ".items > *" },
  ]),
  { id: "1A-4-page", page: "1A-page" }, { id: "1A-4-tap", page: "1A-page", o: { open: true } }, { id: "1A-8-solo-page", page: "1A-page", o: { solo: true } }, { id: "1A-9-long-page", page: "1A-page", o: { long: true } },
  { id: "1B-4-tap", page: "1B-tap" }, { id: "1B-8-long-tap", page: "1B-tap", o: { long: true } }, { id: "1C-4-tap", page: "1C-tap" }, { id: "1C-8-long-tap", page: "1C-tap", o: { long: true } },
];
const WATCH: Job[] = dirs.flatMap((d): Job[] => {
  const base = d === "A" ? { base: "compete", see: true } : d === "C" ? { base: "home" } : {}, r = `2${d}-ranked`, m = `2${d}-room`;
  return [
    { id: `2${d}-01-find`, page: `2${d}-find`, ...base }, { id: `2${d}-02-ranked`, page: r }, { id: `2${d}-03-puzzle`, page: r, o: { mode: "puzzle" } }, { id: `2${d}-04-ranked-sealed`, page: r, o: { mode: "sealed" } },
    { id: `2${d}-05-room`, page: m }, { id: `2${d}-06-room-sealed`, page: m, o: { mode: "sealed" } }, { id: `2${d}-07-room-party`, page: m, o: { mode: "party" } },
    d === "B" ? { id: "2B-08-empty", page: "2B-find", o: { empty: true } } : { id: `2${d}-08-empty`, page: `2${d}-empty`, ...base },
    { id: `2${d}-09-long-find`, page: `2${d}-find`, ...base, o: { long: true } }, { id: `2${d}-10-long-ranked`, page: r, o: { long: true } }, { id: `2${d}-11-long-room`, page: m, o: { long: true } },
  ];
}).concat([{ id: "2-1-result", page: "2A-ranked", o: { mode: "result" } }, { id: "2-2-room-result", page: "2A-room", o: { mode: "result" } }, { id: "2-3-long-result", page: "2A-ranked", o: { mode: "result", long: true } }]);
const CAREER: Job[] = dirs.flatMap((d): Job[] => {
  const c = `3${d}-career`, r = `3${d}-report`;
  return [
    { id: `3${d}-01-career`, page: c }, { id: `3${d}-02-career-whole`, page: c, full: true }, ...(d === "A" ? [{ id: "3A-03-games", page: c, o: { tab: "Games" } }, { id: "3A-04-rivals", page: c, o: { tab: "Rivals" } }, { id: "3A-06-long-rivals", page: c, o: { tab: "Rivals", long: true } }] : []),
    { id: `3${d}-05-empty`, page: c, o: { empty: true } }, { id: `3${d}-06-long-career`, page: c, full: true, o: { long: true } },
    { id: `3${d}-07-report-won`, page: r, o: { r: "won" } }, { id: `3${d}-08-report-lost`, page: r, o: { r: "lost" } }, { id: `3${d}-09-report-placement`, page: r, o: { r: "placement" } }, { id: `3${d}-10-long-report`, page: r, o: { r: "won", long: true } },
  ];
});
export const JOBS: Job[] = [...SEARCH, { id: "4-cancelled", page: "cancelled", base: "compete" }, ...FEED, ...WATCH, ...CAREER];

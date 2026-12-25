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
/** Round 2. */
const j2 = (id: string, page: string, o: object = {}, more: Partial<Job> = {}): Job => ({ id, page, o: o as Record<string, unknown>, ...more });
const BOX: Job[] = [1, 2, 3].flatMap((k) => [j2(`c${"ABC"[k - 1]}-1`, "3A-career", { box: k }), j2(`c${"ABC"[k - 1]}-2-empty`, "3A-career", { box: k, empty: true })]);
const WATCH2: Job[] = [1, 2, 3].flatMap((k) => { const w = (id: string, o: object) => j2(`w${"ABC"[k - 1]}-${id}`, "watch", { v: k, ...o }); return [
  w("1-ranked", { kind: "ranked", t: 3000 }), ...(k === 2 ? [w("2-ranked-later", { kind: "ranked", t: 6000 })] : [w("2-switched", { kind: "ranked", t: 6000, sw: 5000, to: "priya" })]), w("3-puzzle", { kind: "puzzle", t: 3000 }),
  w("4-room", { kind: "room", t: 3000 }), ...(k === 2 ? [] : [w("5-room-switched", { kind: "room", t: 5000, sw: 4000, to: "kez" })]), ...(k === 1 ? [w("6-finished", { kind: "room", t: 7000, done: true })] : []), ...(k === 3 ? [w("6-sheet", { kind: "room", t: 3000, sheet: true })] : []),
  w("7-long-ranked", { kind: "ranked", t: 6000, long: true }), w("8-long-room", { kind: "room", t: 3000, long: true, ...(k === 3 ? { sheet: true } : {}) })]; });
const RAD: Job[] = dirs.flatMap((dir) => { const s = (id: string, o: object) => j2(`s${dir}-${id}`, "radar", { dir, ...o }), x = 5600; return [s("1-start", { t: 650 }), s("2-5s", { t: 5250 }), s("3-30s", { t: 30400 }), s("4-cancel", { t: 12170, cancelAt: 12000 }), s("5-found", { t: x + 300, foundAt: x }), s("6-landing", { t: x + 660, foundAt: x }), s("7-vs", { t: x + 1600, foundAt: x }), ...(dir === "A" ? [s("8-long", { t: x + 1600, foundAt: x, long: true })] : [])]; });
const LINE: Job[] = dirs.flatMap((dir) => { const e = (id: string, scene: string, t: number, o: object = {}) => j2(`e${dir}-${id}`, "round", { dir, scene, t, ...o }); return [
  e("1-quiet", "arcade", 400), e("2-arriving", "arcade", 790), e("3-line", "arcade", 1800), e("4-leaving", "arcade", 2990), e("5-many", "arcade", 6200), e("6-puzzle", "puzzle", 1800), e("7-puzzle-many", "puzzle", 6200), e("8-puzzle-after", "puzzle", 7900), e("9-ranked", "ranked", 1800), e("10-ranked-you", "ranked", 4600), e("11-ranked-life", "ranked", 6600), e("12-hidden", "hidden", 5000), e("13-last", "last", 1800), e("15-long", "arcade", 4500, { long: true }), e("16-long-many", "puzzle", 6200, { long: true }), e("17-nobody", "none", 1500), e("18-ranked-quiet", "ranked", 3400)]; });
const DAILY: Job[] = dirs.flatMap((dir) => [...(["perfect", "middling", "poor", "long"] as const).map((day, i) => j2(`d${dir}-${i + 1}-${day}`, "daily", { dir, day })), ...(["perfect", "middling", "poor"] as const).map((day, i) => j2(`d${dir}-${i + 5}-card-${day}`, "daily-card", { dir, day }, { clip: ".sc" })), j2(`d${dir}-8-chat`, "daily-chat", { dir }), j2(`d${dir}-9-empty`, "daily", { dir, day: "empty" })]);
/** Round 3. */
const WATCH3: Job[] = (["D", "E"] as const).flatMap((k) => { const w = (id: string, o: object) => j2(`w${k}-${id}`, "watch3", { v: k, ...o }), f = k === "E"; return [
  w("1-ranked", { kind: "ranked", t: 3000 }), ...(f ? [w("2-ranked-full", { kind: "ranked", t: 4000, full: true })] : []), w("3-ranked-switched", { kind: "ranked", t: 6000, sw: 5000, to: "priya", ...(f ? { full: true } : {}) }), w("4-puzzle", { kind: "puzzle", t: 3000 }), ...(f ? [w("5-puzzle-full", { kind: "puzzle", t: 3000, full: true })] : []),
  w("6-room", { kind: "room", t: 3000 }), ...(f ? [w("7-room-full", { kind: "room", t: 4000, full: true }), w("8-room-sheet", { kind: "room", t: 6000, on: "kez", full: true, sh: 5000 })] : [w("7-room-switched", { kind: "room", t: 5000, sw: 4000, to: "kez" })]),
  w("9-long-ranked", { kind: "ranked", t: 6000, long: true }), ...(f ? [w("9b-long-full", { kind: "ranked", t: 6000, long: true, full: true })] : []), w("9c-long-room", { kind: "room", t: 3000, long: true })]; });
const FEED3: Job[] = (["arcade", "puzzle"] as const).flatMap((game) => (["feed", "slot"] as const).flatMap((how) => { const f = (id: string, o: object) => j2(`${how === "feed" ? "kF" : "kA"}-${game}-${id}`, "round3", { how, game, ...o }); return [f("1-one", { t: 1100, calm: true }), f("2-busy", { t: game === "arcade" ? 3550 : 3500 }), f("3-long", { t: game === "arcade" ? 3000 : 3500, long: true })]; }));
/** Round 4: the ticker in A's slot, two ways, and A as it was, in a quiet room of 4 and a full one of 16. */
const TICK: Job[] = (["step", "drift", "slot"] as const).flatMap((how) => (["arcade", "puzzle"] as const).flatMap((game) => { const f = (id: string, o: object) => j2(`k${{ step: "S", drift: "D", slot: "B" }[how]}-${game}-${id}`, "round4", { how, game, ...o }); return [f("1-quiet", { n: 4, t: 5000 }), f("2-busy", { n: 16, t: 5500 }), f("3-long", { n: 16, t: 5500, long: true })]; }));
export const JOBS: Job[] = [...TICK, ...WATCH3, ...FEED3, ...BOX, ...WATCH2, ...RAD, ...LINE, ...DAILY, ...SEARCH, { id: "4-cancelled", page: "cancelled", base: "compete" }, ...FEED, ...WATCH, ...CAREER];

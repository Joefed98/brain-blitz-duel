/**
 * The leaderboard screens' stand-in server answers (wave 4, session W4a; docs/leaderboards.md) for theme-check and
 * no-wrap-check (scripts/theme-screens.ts LEADERBOARD_SCREENS, served by scripts/safe-area-harness.tsx from
 * window.__harnessBoards). Longest names (16 characters), four-digit ratings, a shared place, hidden players, the
 * Top 500 line and a pinned row far down the board, so every single-line text is drawn at its widest.
 */
import type { AroundBoardPage, BoardRow, BoardVisibility, DailyAroundPage, DailyBoardPage, DailyYesterday, RatingBoardPage } from "../src/lib/leaderboards/boards";

export interface HarnessBoards {
  rating: RatingBoardPage;
  /** The category boards' answer (Top Logic players). */
  category: RatingBoardPage;
  daily: DailyBoardPage;
  visibility: BoardVisibility;
  /**
   * Stage 7 (PR 1): the board opened on you, served by the harness's aroundBoardFn. Absent, that read is refused and the
   * board opens at the top (the screens drawn before Stage 7 keep their draws).
   */
  around?: AroundBoardPage;
  /**
   * Stage 7 (PR 2): the Daily board opened on you, served by the harness's dailyAroundBoardFn. Absent, that read is
   * refused and the Daily board opens on the top 100 (the Daily screens drawn before PR 2 keep their draws).
   */
  dailyAround?: DailyAroundPage;
}

const LONG = ["Quintessential_1", "Thunderstruck_22", "Lightning_Bolt_7", "MegaVoltage_2026", "Supercalifragil_", "Electromagnetic9"];

const FRAMES = ["frame.gold", "frame.silver", "frame.plain", "frame.bronze"];
const NAME_COLOURS = ["name-colour.gold-leaf", null, "name-colour.chrome", "name-colour.sapphire"];
const TIERS = ["top500", "lightning", "storm", "volt", "surge", null];

/** A visible row's card (Joe's rule, 11 Nov 2026), the widest a row can get: three badges, a tier, a name colour. */
function cardOf(i: number) {
  return {
    avatarId: "captain-joulz",
    colour: (i * 3) % 32,
    gem: null,
    cardArt: i % 2 ? "card-art.grid" : "card-art.bolt-stripes",
    frame: FRAMES[i % FRAMES.length]!,
    nameColour: NAME_COLOURS[i % NAME_COLOURS.length]!,
    badges: i % 3 === 0 ? ["flawless", "daily-habit", "first-star"] : i % 3 === 1 ? ["flawless"] : [],
    title: "rookie",
  };
}

export function row(rank: number, value: number, i: number, extra: Partial<BoardRow> = {}): BoardRow {
  const hidden = extra.hidden === true;
  return {
    ...(hidden ? {} : { card: cardOf(i), tier: TIERS[i % TIERS.length]! }),
    rank,
    value,
    isMe: false,
    isFriend: false,
    hidden,
    deleted: false,
    name: hidden ? null : LONG[i % LONG.length]!,
    colour: hidden ? null : (i * 3) % 32,
    playerNumber: hidden ? null : 1000 + i,
    ...extra,
  };
}

/**
 * Stage 7 (PR 1): the board opened on you, at its widest: 16-character names, a shared place, hidden players, your own
 * row with the gap line, five-digit places. `friends` gives a small friends board (you and n − 1 friends).
 */
export function aroundFixture(opts: { friends?: number } = {}): AroundBoardPage {
  if (opts.friends !== undefined) {
    const rows = [
      row(1, 1388, 1, { isFriend: true }),
      row(2, 1278, 5, { isMe: true, name: "Electromagnetic9" }),
      row(3, 1230, 2, { isFriend: true }),
    ];
    const mine = opts.friends <= 1 ? [row(1, 1278, 5, { isMe: true, name: "Electromagnetic9" })] : rows.slice(0, opts.friends);
    const me = mine.find((r) => r.isMe) ?? null;
    return { ready: true, rows: mine, top: mine.slice(0, 3), me, gap: me && me.rank > 1 ? { points: 111, rank: 1 } : null, total: mine.length, country: "GB" };
  }
  const rows: BoardRow[] = [
    row(12_313, 1340, 0),
    row(12_314, 1322, 1),
    row(12_315, 1301, 2, { hidden: true }),
    row(12_316, 1295, 3),
    row(12_317, 1290, 4, { isFriend: true }),
    row(12_318, 1278, 5, { isMe: true, name: "Electromagnetic9" }),
    row(12_319, 1261, 0),
    row(12_320, 1244, 1),
    row(12_320, 1244, 2),
    row(12_322, 1205, 3, { hidden: true }),
    row(12_323, 1199, 4),
  ];
  return {
    ready: true,
    rows,
    top: [row(1, 3104, 0, { top500: 1 }), row(2, 3061, 1, { top500: 2, hidden: true }), row(3, 2987, 2, { top500: 3 })],
    me: rows[5]!,
    gap: { points: 13, rank: 12_317 },
    total: 41_208,
    country: "GB",
    refreshedAt: "2026-10-26T12:00:00.000Z",
  };
}

export function boardsFixture(opts: { empty?: boolean; dailyReason?: DailyBoardPage["meReason"]; dailyFinal?: boolean } = {}): HarnessBoards {
  const ratingRows: BoardRow[] = opts.empty
    ? []
    : [
        row(1, 3104, 0, { top500: 1 }),
        row(2, 3061, 1, { top500: 2, hidden: true }),
        row(3, 2987, 2, { top500: 3 }),
        row(3, 2987, 3, { top500: 3, isFriend: true }),
        ...Array.from({ length: 46 }, (_, i) => row(5 + i, 2918 - i * 7, 4 + i, i % 9 === 4 ? { hidden: true } : {})),
      ];
  const me: BoardRow = row(4812, 1278, 5, { isMe: true, name: "Electromagnetic9" });
  const dailyRows: BoardRow[] = [
    row(1, 1184, 0, { timeMs: 252_000 }),
    row(2, 1176, 1, { timeMs: 271_000, isFriend: true }),
    row(3, 1171, 2, { timeMs: 245_000, hidden: true }),
    ...Array.from({ length: 97 }, (_, i) => row(4 + i, 1158 - i * 4, 3 + i, { timeMs: 288_000 + i * 1_000, ...(i % 11 === 3 ? { hidden: true } : {}) })),
  ];
  const meDaily = opts.dailyReason ? null : row(412, 694, 5, { isMe: true, timeMs: 400_000, name: "Electromagnetic9" });
  return {
    rating: { ready: true, rows: ratingRows, me: opts.empty ? null : me, total: opts.empty ? 0 : 12_318, country: "GB", refreshedAt: "2026-10-26T12:00:00.000Z" },
    category: { ready: true, rows: ratingRows.slice(0, 5), me, total: 2_318, country: "GB" },
    daily: {
      exists: true,
      day: "",
      kind: "daily_puzzle",
      players: 2_318,
      final: opts.dailyFinal === true,
      open: true,
      rows: dailyRows,
      me: meDaily,
      meReason: opts.dailyReason ?? null,
      prevDay: "2026-10-25",
      nextDay: null,
    },
    visibility: { show: true, setting: null, adult: true },
  };
}

/**
 * Stage 7 (PR 2): yesterday's winner at its widest: a 16-character name, or a shared 1st (two or three names), or a
 * hidden player.
 */
export function yesterdayFixture(opts: { winners?: 1 | 2 | 3; hidden?: boolean } = {}): DailyYesterday {
  const n = opts.winners ?? 1;
  const winners = Array.from({ length: n }, (_, k) => row(1, 1192, k, { timeMs: 231_000, ...(opts.hidden && k === 0 ? { hidden: true } : {}) }));
  return { day: "2026-10-25", frozenAt: "2026-10-26T00:30:00.000Z", winners };
}

/**
 * Stage 7 (PR 2): the Daily board opened on you, at its widest: 16-character names, a shared place, hidden players,
 * four-digit places, your own row with the gap and your share, every row's time; with yesterday's winner unless
 * `yesterday` is false.
 */
export function dailyAroundFixture(opts: { yesterday?: DailyYesterday | false } = {}): DailyAroundPage {
  const t = (s: number) => s * 1000;
  const rows: BoardRow[] = [
    row(1_407, 702, 0, { timeMs: t(238) }),
    row(1_408, 700, 1, { timeMs: t(280) }),
    row(1_409, 699, 2, { timeMs: t(242), hidden: true }),
    row(1_410, 697, 3, { timeMs: t(211) }),
    row(1_410, 697, 4, { timeMs: t(211), isFriend: true }),
    row(1_412, 694, 5, { timeMs: t(252), isMe: true, name: "Electromagnetic9" }),
    row(1_413, 694, 0, { timeMs: t(259) }),
    row(1_414, 690, 1, { timeMs: t(178) }),
    row(1_415, 688, 2, { timeMs: t(284) }),
    row(1_416, 687, 3, { timeMs: t(301), hidden: true }),
    row(1_417, 680, 4, { timeMs: t(1_199) }),
  ];
  return {
    exists: true,
    day: "",
    kind: "daily_puzzle",
    players: 7_318,
    final: false,
    open: true,
    rows,
    top: [row(1, 1184, 0, { timeMs: t(252) }), row(2, 1176, 1, { timeMs: t(271), hidden: true }), row(3, 1171, 2, { timeMs: t(245) })],
    me: rows[5]!,
    meReason: null,
    gap: { points: 4, rank: 1_410 },
    prevDay: "2026-10-25",
    nextDay: null,
    yesterday: opts.yesterday === false ? null : (opts.yesterday ?? yesterdayFixture()),
  };
}

/**
 * Home's rival line on the server (stage 10 PR 10.7; the rules in ./rival.ts). Reads only, through the boards' own
 * reads (src/lib/data/leaderboards.server.ts, so privacy is the boards': leaderboards.row_json) and the two reads the
 * boards leave out (src/lib/data/rivals.server.ts: blocks, and the nudge's friend). Records nothing: this isn't a
 * board view. The answer names the rival, their card and the gap, never their id.
 */
import { readAroundBoard, readDailyBoard } from "@/lib/data/leaderboards.server";
import { readDateOfBirth } from "@/lib/data/profiles.server";
import { readDailyFriendNudge, readRivalBlocked } from "@/lib/data/rivals.server";
import type { Db } from "@/lib/data/db.server";
import { ukDayKey } from "@/lib/duel/daily";
import { RIVAL_LINE_LIMIT, withinRateLimit } from "@/lib/duel/rateLimit.server";
import { nameplatesFor } from "@/lib/identity/nameplates.server";
import { AROUND_SPAN, DAILY_BOARD_KINDS, DAILY_ROOM_KIND, type DailyBoardKind } from "@/lib/leaderboards/boards";

import { eligible, pointsToPass, rowAbove, type RivalAnswer, type RivalKind, type RivalLine, type RivalRow } from "./rival";

/** A candidate before its card is read: the row above, which board, and the gap. */
interface Pick {
  kind: RivalKind;
  source: "daily" | "rating";
  daily?: DailyBoardKind;
  row: RivalRow;
  points?: number;
  /** A nudge's friend's finished total (the only score the line ever carries before you've played). */
  score?: number;
}

const warn = (what: string, e: { message: string } | null | undefined) => {
  if (e) console.warn(`[rival-line] ${what}: ${e.message}`);
};

/** The Joulz Rating opened on you: the friend just above, else the player just above (Friends, then Global). */
async function ratingPicks(client: Db, viewer: string): Promise<{ friends: RivalRow[]; global: RivalRow[]; me: RivalRow | null; meGlobal: RivalRow | null }> {
  const [friends, global] = await Promise.all(
    (["friends", "global"] as const).map((scope) =>
      readAroundBoard(client, { viewer, board: "joulz", period: "season", scope, span: AROUND_SPAN }).then(({ data, error }) => {
        warn(`rating ${scope}`, error);
        return data && data.ready ? data : null;
      }),
    ),
  );
  return {
    friends: (friends?.rows ?? []) as RivalRow[],
    me: (friends?.me ?? null) as RivalRow | null,
    global: (global?.rows ?? []) as RivalRow[],
    meGlobal: (global?.me ?? null) as RivalRow | null,
  };
}

/** Today's Daily boards (Puzzle, then Arcade), Friends and Top 100, as the viewer may see them. */
async function dailyPages(client: Db, viewer: string, day: string) {
  return Promise.all(
    DAILY_BOARD_KINDS.map(async (kind) => {
      const [friends, top] = await Promise.all(
        (["friends", "top100"] as const).map((scope) =>
          readDailyBoard(client, { viewer, kind: DAILY_ROOM_KIND[kind], day, scope }).then(({ data, error }) => {
            warn(`daily ${kind} ${scope}`, error);
            return data && data.exists ? data : null;
          }),
        ),
      );
      const me = (top?.me ?? friends?.me ?? null) as RivalRow | null;
      // Played: a row of your own, or a finished run still waiting for the board (or not counted on it).
      const played = !!me || ["pending", "not_counted", "new_account"].includes(top?.meReason ?? "");
      return {
        kind,
        exists: !!top,
        played,
        me,
        friends: (friends?.rows ?? []) as RivalRow[],
        // Your row among your friends (the page's `me` carries your place on the whole board, not among friends).
        friendsMe: ((friends?.rows ?? []) as RivalRow[]).find((r) => r.isMe) ?? null,
        top: (top?.rows ?? []) as RivalRow[],
      };
    }),
  );
}

/**
 * The line for a signed-in player, or none. A guest (no account), a rate-limited caller and a failed read all get
 * none; nothing here ever throws to the phone.
 */
export async function rivalLine(
  client: Db,
  viewer: string,
  options: { nowMs?: number; ratedForEveryone: boolean },
): Promise<RivalAnswer> {
  const { data: born } = await readDateOfBirth(client, viewer);
  if (born === null) return { line: null };
  if (!(await withinRateLimit(client, viewer, RIVAL_LINE_LIMIT))) return { busy: true };
  const day = ukDayKey(options.nowMs ?? Date.now());

  // The candidates in Joe's order; the first one not blocked wins.
  const ordered: Pick[][] = [];
  if (options.ratedForEveryone) {
    const r = await ratingPicks(client, viewer);
    ordered.push(candidates(r.friends, r.me, "friend", "rating"));
    ordered.push(candidates(r.global, r.meGlobal, "near", "rating"));
  }
  const pages = await dailyPages(client, viewer, day);
  for (const p of pages) ordered.push(candidates(p.friends, p.friendsMe, "friend", "daily", p.kind));
  for (const p of pages) ordered.push(candidates(p.top, p.me, "near", "daily", p.kind));

  const ids = ordered.flat().map((c) => c.row.pid!);
  const { data: blocked, error: blockError } = await readRivalBlocked(client, viewer, ids);
  warn("blocks", blockError);
  if (blockError) return { line: null };
  let chosen: Pick | null = null;
  for (const group of ordered) {
    chosen = group.find((c) => eligible(c.row, blocked)) ?? null;
    if (chosen) break;
  }

  // Before you've played a Daily: the friend placed highest on it, with their finished total (Joe, 5 Dec 2026).
  if (!chosen) {
    for (const p of pages) {
      if (!p.exists || p.played) continue;
      const { data: friend, error } = await readDailyFriendNudge(client, { viewer, kind: DAILY_ROOM_KIND[p.kind], day });
      warn(`nudge ${p.kind}`, error);
      if (!friend) continue;
      chosen = { kind: "nudge", source: "daily", daily: p.kind, row: { pid: friend.pid, name: friend.name } as RivalRow, score: friend.total };
      break;
    }
  }
  if (!chosen) return { line: null };
  return { line: await withCard(client, chosen) };
}

/**
 * The rows above you on one board, nearest first, that the line may name (blocks are checked after, in one read for
 * every board). The first is `rowAbove` with no blocks; the rest are the ones above it, in case it is blocked.
 */
function candidates(rows: readonly RivalRow[], me: RivalRow | null, kind: RivalKind, source: "daily" | "rating", daily?: DailyBoardKind): Pick[] {
  if (!me) return [];
  const out: Pick[] = [];
  const none = new Set<string>();
  let left = rows.filter((r) => r.rank < me.rank);
  for (;;) {
    const row = rowAbove(left, me, none);
    if (!row) break;
    out.push({ kind, source, ...(daily ? { daily } : {}), row, points: pointsToPass(row, me) });
    left = left.slice(0, left.indexOf(row));
  }
  return out;
}

/** The chosen row's card (one read); the name is the board's, or the nudge read's. */
async function withCard(client: Db, pick: Pick): Promise<RivalLine | null> {
  const pid = pick.row.pid!;
  const cards = await nameplatesFor(client, [pid]).catch((e: unknown) => {
    console.warn(`[rival-line] card: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  });
  const card = cards?.get(pid) ?? null;
  const name = pick.row.name;
  if (!name) return null;
  return {
    kind: pick.kind,
    source: pick.source,
    ...(pick.daily ? { daily: pick.daily } : {}),
    name,
    colour: pick.row.colour ?? card?.colour ?? null,
    card,
    ...(pick.points !== undefined ? { points: pick.points } : {}),
    ...(pick.score !== undefined ? { score: pick.score } : {}),
  };
}

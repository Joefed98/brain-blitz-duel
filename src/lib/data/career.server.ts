/**
 * The career page's stored data (25 Dec 2026; supabase/migrations/20261225200000_rated_career.sql; docs/rated/career.md):
 * one player's rated matches read back as a history. Server only, the service role's, read only. Every number is as
 * stored; a value that isn't there comes back null, never worked out.
 */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export type StoredResult = "win" | "loss" | "draw";

export interface StoredCareerMatch {
  id: string;
  atMs: number;
  result: StoredResult;
  place: number | null;
  /** 4 or 8 for a match decided on placings; null for a 1v1. */
  players: number | null;
  /** The Joulz Rating stored before and after (null in placement). */
  before: number | null;
  after: number | null;
  /** The others in it, by account id: none left when their account was removed. */
  others: { id: string; side: "live" | "recorded" }[];
  /** Each game's stored scores, by account id. */
  games: Record<string, number>[];
  /** The match engine's own winner of each game and this player's slot, when still held. */
  winners: string[] | null;
  slot: number | null;
}

export interface StoredCareer {
  /** The season the totals, peak, points and matches are from; null: every match. */
  season: string | null;
  played: number;
  wins: number;
  listed: number;
  peak: number | null;
  points: number[];
  matches: StoredCareerMatch[];
  best: { type: string; score: number }[];
  rivals: { id: string; played: number; wins: number; losses: number; latest: StoredResult[] }[];
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const resultOf = (v: unknown): StoredResult => (v === "win" || v === "loss" ? v : "draw");

export function parseCareer(data: unknown): StoredCareer {
  const o = rec(data);
  return {
    season: str(o["season"]) || null,
    played: num(o["played"]) ?? 0,
    wins: num(o["wins"]) ?? 0,
    listed: num(o["listed"]) ?? 0,
    peak: num(o["peak"]),
    points: list(o["points"]).map(num).filter((n): n is number => n !== null),
    matches: list(o["matches"]).map((v) => {
      const m = rec(v);
      const format = rec(m["format"]);
      const winners = list(m["winners"]).map(str);
      return {
        id: str(m["id"]),
        atMs: num(m["at"]) ?? 0,
        result: resultOf(m["result"]),
        place: num(m["place"]),
        players: format["kind"] === "placings" ? num(format["players"]) : null,
        before: num(m["before"]),
        after: num(m["after"]),
        others: list(m["others"]).map((x) => ({ id: str(rec(x)["id"]), side: rec(x)["side"] === "recorded" ? ("recorded" as const) : ("live" as const) })),
        games: list(m["games"]).map((g) => rec(g) as Record<string, number>),
        winners: winners.length ? winners : null,
        slot: num(m["slot"]),
      };
    }),
    best: list(o["best"]).map((v) => ({ type: str(rec(v)["type"]), score: num(rec(v)["score"]) ?? 0 })),
    rivals: list(o["rivals"]).map((v) => {
      const r = rec(v);
      return { id: str(r["id"]), played: num(r["played"]) ?? 0, wins: num(r["wins"]) ?? 0, losses: num(r["losses"]) ?? 0, latest: list(r["latest"]).map(resultOf) };
    }),
  };
}

/** One player's career as stored (at most `matches` of the newest matches, 100 at the most). */
export async function readCareer(client: Db, q: { userId: string; nowMs: number; matches: number }): Promise<Result<StoredCareer | null>> {
  // Not in the generated types yet: called through its name (as rated_week_change is).
  const rpc = client.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: Result<unknown>["error"] }>;
  const { data, error } = await rpc.call(client, "rated_career", { p_user_id: q.userId, p_now: new Date(q.nowMs).toISOString(), p_list: q.matches });
  return { data: error ? null : parseCareer(data), error };
}

/** One player's record against one other, whoever else they have met more often (null: they never met). */
export async function readPairRecord(client: Db, userId: string, rival: string): Promise<Result<StoredCareer["rivals"][number] | null>> {
  const rpc = client.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: Result<unknown>["error"] }>;
  const { data, error } = await rpc.call(client, "rated_career_pair", { p_user_id: userId, p_rival: rival });
  return { data: error || !data ? null : (data as StoredCareer["rivals"][number]), error };
}

/** The account with this public player number, or null. */
export async function readUserByNumber(client: Db, playerNumber: number): Promise<{ data: string | null; error: { message: string } | null }> {
  const { data, error } = await client.from("profiles").select("user_id").eq("player_number", playerNumber).maybeSingle();
  return { data: (data as { user_id: string } | null)?.user_id ?? null, error };
}

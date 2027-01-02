/** The tale of the tape's stored figures (supabase/migrations/20270102140000_ranked_tape.sql; docs/rated/tape.md). Server only, read only. */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export type TapeResult = "win" | "loss" | "draw";
export interface StoredTapeSide {
  season: string | null;
  wins: number;
  losses: number;
  draws: number;
  best: { type: string; score: number } | null;
  /** Newest first, at most five. */
  last: TapeResult[];
}
export interface StoredTape {
  me: StoredTapeSide;
  them: StoredTapeSide;
  /** My live 1v1s against them, newest first. */
  met: TapeResult[];
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const results = (v: unknown): TapeResult[] => (Array.isArray(v) ? v.map((r) => (r === "win" || r === "loss" ? r : "draw")) : []);
const sideOf = (v: unknown): StoredTapeSide => {
  const o = rec(v);
  const best = rec(o["best"]);
  return {
    season: typeof o["season"] === "string" ? o["season"] : null,
    wins: num(o["wins"]),
    losses: num(o["losses"]),
    draws: num(o["draws"]),
    best: typeof best["type"] === "string" ? { type: best["type"], score: num(best["score"]) } : null,
    last: results(o["last"]),
  };
};

export async function readTape(client: Db, player: string, other: string, nowMs: number): Promise<Result<StoredTape>> {
  // Not in the generated types: called through its name, as rated_career is.
  const rpc = client.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: Result<unknown>["error"] }>;
  const { data, error } = await rpc.call(client, "rated_tape", { p_player: player, p_other: other, p_now: new Date(nowMs).toISOString() });
  const o = rec(data);
  return { data: { me: sideOf(o["me"]), them: sideOf(o["them"]), met: results(o["met"]) }, error };
}

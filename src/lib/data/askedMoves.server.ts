/** The moves a live check has already answered (asked_moves, 20261226200100; duel/askedMoves.server.ts). Server only. */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

/** The list stored under a key, or "" for none. */
export async function readAskedMoves(client: Db, key: string): Promise<Result<string>> {
  const { data, error } = await client.from("asked_moves").select("log").eq("key", key).maybeSingle();
  return { data: data?.log ?? "", error };
}

/** Grows a list from the one read (`old`); answers the list now stored: `next` when this call wrote it. */
export async function putAskedMoves(client: Db, key: string, old: string, next: string): Promise<Result<string | null>> {
  const { data, error } = await client.rpc("asked_moves_put", { p_key: key, p_old: old, p_new: next });
  return { data: typeof data === "string" ? data : null, error };
}

/** Whether a sealed practice deal (its token's SHA-256) has been graded. */
export async function readPracticeDealGraded(client: Db, dealKey: string): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("practice_deal_graded", { p_deal_key: dealKey });
  return { data: data === true, error };
}

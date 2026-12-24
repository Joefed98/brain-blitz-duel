/**
 * A database error is logged here in full and the caller gets one plain message (DB_ERROR_MESSAGE) in its place, so
 * the phone shows the same friendly line for every database error.
 */
import { noteServerError } from "@/lib/serverErrors";

export const DB_ERROR_MESSAGE = "Something went wrong there. Give it another go.";

/** A database message with every quoted value but an object's name ("relation "x"", "constraint "y"") replaced. */
export function redactDbMessage(line: string): string {
  return line.replace(/"[^"]*"/g, (quoted, at: number, all: string) =>
    /\b(relation|constraint|column|function|table|index|schema) $/.test(all.slice(0, at)) ? quoted : '"…"',
  );
}

export function dbError(error: { message?: unknown; code?: unknown } | null | undefined, where: string): Error {
  const line = `[db] ${where}: ${String(error?.message ?? "unknown error")}${error?.code ? ` (${String(error.code)})` : ""}`;
  console.error(line);
  // Crash reporting on the server (L2, Dec 2026; serverCrash.server.ts): only the names of tables, columns and
  // constraints are kept in quotes; any other quoted value (an input the database refused) is left out of what is sent.
  noteServerError(new Error(redactDbMessage(line)), `db:${where}`);
  return new Error(DB_ERROR_MESSAGE);
}

/**
 * What a data function (src/lib/data/) answered, or a thrown dbError when the database refused it (server reliability,
 * 24 Dec 2026). supabase-js answers `{ data: null, error }` for a failed read or write and never throws, so code that
 * takes `data` alone reads an outage as "nothing there". Every read that decides something goes through this: the
 * caller gets one plain line it can try again, and nothing is written on the strength of an empty answer.
 */
export function orThrow<T>(answer: { data: T; error?: { message?: unknown; code?: unknown } | null | undefined }, where: string): T {
  if (answer.error) throw dbError(answer.error, where);
  return answer.data;
}

/**
 * True when the error says a table or function isn't there at all (a database behind its migrations), which some
 * lookups answer as "none"; every other error is a failed read and never that.
 */
export function isMissingRelation(error: { message?: unknown; code?: unknown } | null | undefined): boolean {
  return ["42P01", "PGRST205", "42883", "PGRST202"].includes(String(error?.code ?? ""));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a room, attempt or player id shaped as the database stores it (checked before any query uses it). */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

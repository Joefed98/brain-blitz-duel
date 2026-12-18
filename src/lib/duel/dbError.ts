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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a room, attempt or player id shaped as the database stores it (checked before any query uses it). */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

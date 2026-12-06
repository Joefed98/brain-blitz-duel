/**
 * King of the Hill on the phone (Stage 7, PR 6): the reads the Games tab and a game's page make. Nothing here works out
 * a king or a place; the server answers.
 */
import type { HillBoardPage, HillKing } from "./hills";

export type HillRefusal = { ok: false; reason: string; message: string };
type Answer<T> = ({ ok: true } & T) | HillRefusal;

type Functions = typeof import("./hills.functions");
let override: Partial<Functions> | null = null;

/** Checks only: stands in for the server functions (hills-ui-check); null puts the real ones back. */
export function setHillFunctionsForChecks(stand: Partial<Functions> | null): void {
  override = stand;
}

async function fns(): Promise<Functions> {
  if (override) return override as Functions;
  return import("./hills.functions");
}

const OFFLINE: HillRefusal = { ok: false, reason: "error", message: "We couldn’t load the hill. Try again in a moment." };

async function call<T>(run: () => Promise<Answer<T>>): Promise<Answer<T>> {
  try {
    const answer = await run();
    return answer && typeof answer === "object" && typeof (answer as { ok?: unknown }).ok === "boolean" ? answer : OFFLINE;
  } catch {
    return OFFLINE;
  }
}

export const hillsApi = {
  board: (game: string) => call(async () => (await fns()).hillBoardFn({ data: { game } }) as Promise<Answer<{ page: HillBoardPage }>>),
  kings: () => call(async () => (await fns()).hillKingsFn() as Promise<Answer<{ week: string; kings: HillKing[] }>>),
};

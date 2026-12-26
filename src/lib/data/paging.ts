/**
 * Whole tables of rows, however many (ranked and economy fixes, 26 Dec 2026, T8). Supabase's REST answers at most 1,000
 * rows a request and says nothing when it stops there, so a read that must have every row asks for them a page at a
 * time, each page starting after the last row of the one before (never an offset, which skips rows when one is
 * removed in between). Server only.
 */
import type { Result } from "./rooms.server";

/** Rows asked for at once: under Supabase's own limit, so a page shorter than this is the last one. */
export const PAGE_ROWS = 500;

/**
 * Every row of a read. `page(after)` reads up to PAGE_ROWS rows in the order of one unique column, those past `after`
 * (null: from the start); `keyOf` gives a row's value in that column. The first failed page is the whole read's answer.
 */
export async function readAll<T>(
  page: (after: string | null) => PromiseLike<{ data: T[] | null; error: Result<null>["error"] }>,
  keyOf: (row: T) => string,
): Promise<Result<T[]>> {
  const rows: T[] = [];
  let after: string | null = null;
  for (;;) {
    const { data, error } = await page(after);
    if (error) return { data: [], error };
    const got = data ?? [];
    rows.push(...got);
    if (got.length < PAGE_ROWS) return { data: rows, error: null };
    after = keyOf(got[got.length - 1]!);
  }
}

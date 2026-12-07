/**
 * King of the Hill: the server functions the screens call (Stage 7, PR 6; docs/leaderboards.md "King of the Hill").
 * Reads only, for the signed-in caller (guests included, who have no row of their own). The hill deal itself is dealt
 * by practiceGenerateFn({ hill: true }) and runs are recorded by practice's grading, never here.
 *
 *   hillBoardFn({ game })   a game's hill this week: the top 5, your place, the rule, when it closes
 *   hillKingsFn()           every game's king this week, for the Games tab
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { record, text } from "@/lib/validate";

const WORD_MAX = 32;

async function setup() {
  const { adminDb } = await import("@/lib/data/db.server");
  return { client: await adminDb(), hills: await import("./hills.server") };
}

export const hillBoardFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { game: string }) => ({ game: text(record(input)["game"], WORD_MAX, "game") }))
  .handler(async ({ data, context }) => {
    const { client, hills } = await setup();
    return hills.hillBoard(client, context.userId, data);
  });

export const hillKingsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { client, hills } = await setup();
    return hills.hillKings(client, context.userId);
  });

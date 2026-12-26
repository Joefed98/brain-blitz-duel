/**
 * Giving one badge. Apart from the rest of the badges (badges.server.ts), which read the Daily's boards, so a reward
 * still owed (src/lib/economy/owedRewards.server.ts) can be a badge without the economy reaching any ranking code.
 */
import { badgeAwardRpc, type BadgeAwardOutcome } from "@/lib/data/badges.server";
import type { Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";

import { BADGE_BY_SLUG } from "./catalogue";

/** Awards one earnable badge once; records badge_earned and, for a Legendary's 250, coins_credited. */
export async function awardBadge(
  client: Db,
  userId: string,
  slug: string,
  detail: Record<string, string | number | boolean> = {},
): Promise<BadgeAwardOutcome["status"]> {
  const { data, error } = await badgeAwardRpc(client, { userId, badge: slug, detail });
  if (error || !data) throw new Error(`badges: ${error?.message ?? "no answer"}`);
  const def = BADGE_BY_SLUG.get(slug);
  if (data.status === "awarded") recordEvents({ event: "badge_earned", playerId: userId, props: { badge: slug, rarity: def?.rarity ?? null } });
  if (data.coins?.status === "ok")
    recordEvents({ event: "coins_credited", playerId: userId, props: { reason: "badge_reward", amount: data.coins.amount ?? null } });
  return data.status;
}

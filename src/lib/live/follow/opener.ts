import { checkOverride } from "@/lib/checkOverride";
import type { ChannelOpener } from "../liveChannel";

/**
 * The live channel opener for Follow (stage 3 PR 8): the private Supabase opener, or none. Under browser automation none
 * unless a page sets `window.__DUELZ_ALLOW_LIVE__` (outside a production build), as the race feed.
 */
export async function openerFor(): Promise<ChannelOpener | null> {
  if (typeof window === "undefined") return null;
  // Screenshots and browser checks stand in a channel of their own (never in a production build: checkOverride).
  const standIn = checkOverride<ChannelOpener>("__DUELZ_LIVE_OPENER__");
  if (standIn) return standIn;
  const automated = typeof navigator !== "undefined" && navigator.webdriver;
  if (automated && checkOverride<boolean>("__DUELZ_ALLOW_LIVE__") !== true) return null;
  try {
    const { supabaseOpener } = await import("../liveChannel");
    return await supabaseOpener();
  } catch {
    return null;
  }
}

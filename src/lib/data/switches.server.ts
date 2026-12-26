/**
 * The app's switches (public.app_switches, supabase/migrations/20261225120000_event_feed.sql): read as the server answers,
 * so one takes effect with no deploy. Service role only; nothing here writes.
 */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export type AppSwitch = "event_feed" | "event_ticker";

/** Whether a switch is on. A missing row reads as off. */
export async function readSwitch(client: Db, name: AppSwitch): Promise<Result<boolean>> {
  const { data, error } = await client.from("app_switches").select("is_on").eq("name", name).maybeSingle();
  return { data: data?.is_on === true, error };
}

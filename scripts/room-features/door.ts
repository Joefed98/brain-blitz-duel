/**
 * The doors of the kind of room, Connect a TV and watching on joulz.uk (docs/rooms-tv-jan2.md), through scripts/room-features.sh, which says
 * what it is pointed at and asks first. It writes one row of the database, so nothing is deployed:
 *
 *   open <kinds|tv|watch>   rooms hosted by the account live rounds are set to (scripts/live-server.sh … host CODE) have it
 *   shut <kinds|tv|watch>   nobody has, from the next thing anyone does
 *   open all, shut all      the three at once
 *   who                     what each says now; changes nothing
 *
 * No account, name or key is printed. Keys: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF.
 */
import { stop } from "../live-real";
import { ROOM_FEATURES } from "../../src/lib/roomFeatures/features";

const SAID: Record<string, string> = { kinds: "The kind of room", tv: "Connect a TV", watch: "Watching a match" };
const [command = "", ...rest] = process.argv.slice(2);
const dry = rest.includes("--dry-run");
const [what = "", ...more] = rest.filter((w) => w !== "--dry-run");
const known = (ROOM_FEATURES as readonly string[]).includes(what) || (["open", "shut"].includes(command) && what === "all");
if (!["open", "shut", "who"].includes(command) || more.length || (command === "who" ? what !== "" : !known)) stop("Say one of: open or shut and then kinds, tv, watch or all; who (through scripts/room-features.sh).");
// A stand-in for Supabase on this machine, for the check only: never another address.
const standIn = process.env["LIVE_CLOUDFLARE_STANDIN"] ?? "";
if (standIn && !/^http:\/\/127\.0\.0\.1:\d+$/.test(standIn)) stop("LIVE_CLOUDFLARE_STANDIN is for the check, on this machine only.");
const need = (name: string): string => process.env[name]?.trim() || stop(`${name} isn't set here. Run this in the cloud environment "Joulz deploy".`);

async function sql<T>(query: string): Promise<T[]> {
  const res = await fetch(`${standIn || "https://api.supabase.com"}/v1/projects/${need("SUPABASE_PROJECT_REF")}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${need("SUPABASE_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(30_000),
  });
  const said: unknown = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(said)) stop(`Supabase said no (${res.status}). If the table room_features isn't there, the app with this code hasn't been deployed yet.`);
  return said as T[];
}

if (command !== "who" && !dry) {
  const [door] = await sql<{ hosts: number }>("SELECT cardinality(hosts) AS hosts FROM public.live_door");
  if (command === "open" && !door?.hosts) stop("No host is set, so there is nobody to open it for: bash scripts/live-server.sh joulz.uk host CODE first.");
  await sql(`UPDATE public.room_features SET open = ${command === "open"} ${what === "all" ? "" : `WHERE feature = '${what}'`} RETURNING feature`);
}
const rows = await sql<{ feature: string; open: boolean }>("SELECT feature, open FROM public.room_features ORDER BY feature");
for (const feature of ROOM_FEATURES) console.log(`${SAID[feature]}: ${rows.some((r) => r.feature === feature && r.open) ? "OPEN, for rooms one account hosts and no others" : "shut, for everybody"}.`);
const [main] = await sql<{ open: boolean }>("SELECT open FROM public.live_door");
if (!main?.open && rows.some((r) => r.open)) console.log("But the live games' own door is shut, so nobody has any of it: bash scripts/live-server.sh joulz.uk open.");
if (dry) console.log(`Would then ${command} ${what}.`);

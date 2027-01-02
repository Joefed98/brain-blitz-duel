/**
 * Whose rooms on joulz.uk may be dealt live rounds (docs/live/go-live.md), through scripts/live-server.sh, which says what it is pointed
 * at and asks first. It writes one row of the database, live_door, so nothing is deployed:
 *
 *   host <room code>   the account that hosts that room, and nobody else. Nothing is opened by it
 *   open               rooms that account hosts may be dealt live rounds
 *   stop               the one off switch: no room is, from the next one dealt; a live round being played is finished
 *   who                what it says now; changes nothing
 *
 * No account id, name or key is printed but the host's own name in that room. Keys: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF.
 */
import { stop } from "./live-real";

const [command = "", ...rest] = process.argv.slice(2);
const dry = rest.includes("--dry-run");
const [code = "", ...more] = rest.filter((w) => w !== "--dry-run");
if (!["host", "open", "stop", "who"].includes(command) || more.length || (command === "host") !== !!code) stop("Say one of: host <room code>, open, stop, who (through scripts/live-server.sh).");
if (code && !/^[A-Z0-9]{4,10}$/.test(code)) stop("That isn't a room code.");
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
  if (!res.ok || !Array.isArray(said)) stop(`Supabase said no (${res.status}). If the table live_door isn't there, the app with this code hasn't been deployed yet.`);
  return said as T[];
}
const say = ({ open, hosts }: { open: boolean; hosts: number }): void =>
  console.log(`Live rounds: ${open && hosts ? "OPEN, for rooms one account hosts and no others" : "shut, for everybody"}.${hosts ? "" : " No host is set."}`);
const NOW = "open, cardinality(hosts) AS hosts";
interface Door {
  open: boolean;
  hosts: number;
}

if (command === "host") {
  // A room made lately and still going: an old code says nothing about who is asking.
  const rooms = await sql<{ id: string; name: string | null; guest: boolean | null }>(
    `SELECT d.id, (SELECT p.display_name FROM public.duel_players p WHERE p.duel_id = d.id AND p.user_id = d.host_user_id) AS name, (SELECT u.is_anonymous FROM auth.users u WHERE u.id = d.host_user_id) AS guest FROM public.duels d WHERE d.room_code = '${code}' AND d.host_user_id IS NOT NULL AND d.disbanded_at IS NULL AND d.status = 'waiting' AND d.created_at > now() - interval '2 hours'`,
  );
  const [room] = rooms;
  if (rooms.length !== 1 || !room) stop(`No room ${code} is waiting to start. Make one on the phone that will host, and leave it open.`);
  console.log(`Room ${code} is hosted by: ${room.name ?? "no name"}.`);
  if (room.guest !== false) stop("That phone is playing as a guest. Sign in on it first, make a new room, and give me its code.");
  if (dry) console.log("Would let in that account's rooms alone.");
  else say((await sql<Door>(`UPDATE public.live_door SET hosts = ARRAY[d.host_user_id] FROM public.duels d WHERE d.id = '${room.id}' RETURNING ${NOW}`))[0] ?? stop("The door's row isn't there."));
} else if (command === "who" || dry) {
  say((await sql<Door>(`SELECT ${NOW} FROM public.live_door`))[0] ?? stop("The door's row isn't there."));
  if (command !== "who") console.log(`Would then ${command === "open" ? "open it" : "shut it"}.`);
} else {
  const [now] = await sql<Door>(`UPDATE public.live_door SET open = ${command === "open"} WHERE ${command === "open" ? "cardinality(hosts) > 0" : "true"} RETURNING ${NOW}`);
  if (!now) stop("No host is set, so there is nobody to open it for: say whose rooms first (host <room code>).");
  say(now);
}

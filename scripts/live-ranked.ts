/**
 * Who on joulz.uk may be dealt live rounds in Ranked (docs/rated/live-ranked.md). It writes live_door's `ranked` and the list
 * live_ranked_players, so nothing is deployed. Each word that changes something asks for "joulz.uk" to be typed first.
 *
 *   bun scripts/live-ranked.ts let <username>    lets that account in. Nothing is opened by it
 *   bun scripts/live-ranked.ts out <username>    takes it off the list
 *   bun scripts/live-ranked.ts open              a match between two accounts on the list may have live games
 *   bun scripts/live-ranked.ts stop              the off switch: none has, from the next match made; one being played goes on
 *   bun scripts/live-ranked.ts who               what it says now; changes nothing
 *
 * `--dry-run` at the end says what would change. Ranked also needs the live server's own door open (`bash scripts/live-server.sh
 * joulz.uk open`), and `who` says both. Keys: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF. No account id or key is printed.
 */
import { stop } from "./live-real";

const SAY = "Say one of: let <username>, out <username>, open, stop, who (docs/rated/live-ranked.md).";
const [command = "", ...rest] = process.argv.slice(2);
const dry = rest.includes("--dry-run");
const [name = "", ...more] = rest.filter((w) => w !== "--dry-run");
if (!["let", "out", "open", "stop", "who"].includes(command) || more.length || (command === "let" || command === "out") !== !!name) stop(SAY);
if (name && !/^[A-Za-z0-9_]{3,16}$/.test(name)) stop("That isn't a username.");
const key = name.toLowerCase();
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
  if (!res.ok || !Array.isArray(said)) stop(`Supabase said no (${res.status}). If the table live_ranked_players isn't there, the app with this code hasn't been deployed yet.`);
  return said as T[];
}
async function who(): Promise<void> {
  const [door] = await sql<{ open: boolean; ranked: boolean; names: string[] | null; listed: number }>(
    "SELECT d.open, d.ranked, (SELECT array_agg(p.username ORDER BY p.username_key) FROM public.live_ranked_players l JOIN public.profiles p ON p.user_id = l.user_id) AS names, (SELECT count(*)::int FROM public.live_ranked_players) AS listed FROM public.live_door d",
  );
  if (!door) stop("The door's row isn't there.");
  const on = door.open && door.ranked && door.listed > 1;
  console.log(`Live rounds in Ranked: ${on ? "OPEN, between the accounts on the list and no others" : "shut, for everybody"}.`);
  if (!on) console.log(`  Ranked's own switch: ${door.ranked ? "open" : "shut"}. The live server's door: ${door.open ? "open" : "shut"}.${door.listed > 1 ? "" : " It takes two accounts on the list."}`);
  console.log(`  On the list: ${door.names?.join(", ") ?? "nobody"}.`);
}

if (command !== "who") {
  const what = { let: `let ${name} be dealt live games in Ranked`, out: `take ${name} off the list`, open: "open live games in Ranked to the accounts on the list", stop: "stop live games in Ranked" }[command]!;
  if (name) {
    const [found] = await sql<{ guest: boolean | null }>(`SELECT (SELECT u.is_anonymous FROM auth.users u WHERE u.id = p.user_id) AS guest FROM public.profiles p WHERE p.username_key = '${key}'`);
    if (!found) stop(`Nobody is called ${name}.`);
    if (command === "let" && found.guest !== false) stop(`${name} isn't signed in to an account.`);
  }
  if (dry) console.log(`Would ${what}.`);
  else {
    process.stdout.write(`This will ${what}, on joulz.uk. Type joulz.uk to go on: `);
    let typed = "";
    for await (const line of console) {
      typed = line.trim();
      break;
    }
    console.log("");
    if (typed !== "joulz.uk") stop("Not confirmed: nothing was changed.");
    if (command === "let") await sql(`INSERT INTO public.live_ranked_players (user_id) SELECT user_id FROM public.profiles WHERE username_key = '${key}' ON CONFLICT (user_id) DO NOTHING RETURNING 1 AS done`);
    else if (command === "out") await sql(`DELETE FROM public.live_ranked_players l USING public.profiles p WHERE p.user_id = l.user_id AND p.username_key = '${key}' RETURNING 1 AS done`);
    else await sql(`UPDATE public.live_door SET ranked = ${command === "open"} WHERE only_row RETURNING ranked`);
  }
}
await who();
process.exit(0);

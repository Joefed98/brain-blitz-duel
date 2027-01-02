/**
 * The real live server's secret and route, for scripts/live-server.sh (docs/live/go-live.md). Only ever joulz.uk's: the names are written
 * here, and the test copy's own are scripts/test-address/setup.ts's. Run it through live-server.sh, which says so and asks first.
 *
 * The secret is made from the database's own secret key, as the test copy's is, so any session in "Joulz deploy" makes the same one and
 * it is written down nowhere. Whoever holds that key can already write to the database, so it opens nothing new.
 *
 * No value is ever printed. Keys: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF.
 */
import { createHmac } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { keyFile, stop } from "./live-real";

const SITE = "https://joulz.uk";
const ZONE = "joulz.uk";
const PATTERN = "joulz.uk/live/*";
const LIVE_WORKER = "joulz-live";
const APP_WORKER = "joulz";
const COMMANDS = ["secret", "route", "unroute", "key"];

const [command = "", ...rest] = process.argv.slice(2);
if (!COMMANDS.includes(command) || rest.some((r) => r !== "--dry-run")) stop(`Say one of: ${COMMANDS.join(", ")} (through scripts/live-server.sh).`);
const dry = rest.length > 0;
// A stand-in for Cloudflare, Supabase and joulz.uk on this machine, for the check only: never another address.
const standIn = process.env["LIVE_CLOUDFLARE_STANDIN"] ?? "";
if (standIn && !/^http:\/\/127\.0\.0\.1:\d+$/.test(standIn)) stop("LIVE_CLOUDFLARE_STANDIN is for the check, on this machine only.");
const cloudflare = `${standIn || "https://api.cloudflare.com"}/client/v4`;
const supabase = `${standIn || "https://api.supabase.com"}/v1`;
const site = standIn || SITE;

const need = (name: string): string => process.env[name]?.trim() || stop(`${name} isn't set here. Run this in the cloud environment "Joulz deploy".`);

interface Answer<T> {
  success: boolean;
  result: T;
  errors?: { message?: string }[];
}
async function cf<T>(method: string, path: string, allow: string, body?: unknown): Promise<T> {
  const res = await fetch(cloudflare + path, {
    method,
    headers: { Authorization: `Bearer ${need("CLOUDFLARE_API_TOKEN")}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30_000),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const said = (await res.json().catch(() => null)) as Answer<T> | null;
  if (!res.ok || !said?.success) stop(`Cloudflare said no (${res.status}: ${String(said?.errors?.[0]?.message ?? "no reason given").slice(0, 200)}). The token must be allowed: ${allow}.`);
  return said!.result;
}

async function makeSecret(): Promise<string> {
  const ref = need("SUPABASE_PROJECT_REF");
  const res = await fetch(`${supabase}/projects/${ref}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${need("SUPABASE_ACCESS_TOKEN")}` }, signal: AbortSignal.timeout(30_000) });
  const keys = (await res.json().catch(() => null)) as { name?: string; type?: string; api_key?: string | null }[] | null;
  if (!res.ok || !Array.isArray(keys)) stop(`Supabase didn't hand over the project's keys (${res.status}). SUPABASE_ACCESS_TOKEN must be allowed to read the project's API keys, secret ones too.`);
  const secret = keys!.filter((k) => k.type === "secret" && /^sb_secret_[A-Za-z0-9_-]{20,}$/.test(k.api_key ?? ""));
  // One and the same each time, or none: with several, the one Supabase itself calls "default".
  const one = secret.length === 1 ? secret[0] : secret.find((k) => k.name === "default");
  if (!one) stop(secret.length ? "The project has several secret keys and none is called default, so I won't guess." : "Supabase shows no whole secret key for the project. SUPABASE_ACCESS_TOKEN must be allowed to read it.");
  return createHmac("sha256", one!.api_key!).update("joulz.uk: live server").digest("hex");
}

/** Whether matches are being let in now. A secret changed under a running match would lose it. */
async function matchesOn(): Promise<boolean> {
  for (const kind of ["field", "crowd"]) {
    const res = await fetch(`${site}/live/${kind}/supported`, { signal: AbortSignal.timeout(15_000) }).catch(() => stop(`Nothing answers at ${SITE}, so I can't tell whether the live server is off.`));
    if (res.ok && (await res.text()).includes('"on":true')) return true;
  }
  return false;
}

if (command === "secret") {
  if (dry) console.log(`Would make the secret from the database's own key, and give it to ${LIVE_WORKER} and ${APP_WORKER} as LIVE_HMAC_KEY.`);
  else {
    if (await matchesOn()) stop(`The live server is letting matches in. Turn it off first: bash scripts/live-server.sh joulz.uk off`);
    const text = await makeSecret();
    const account = need("CLOUDFLARE_ACCOUNT_ID");
    for (const worker of [LIVE_WORKER, APP_WORKER]) {
      await cf("PUT", `/accounts/${account}/workers/scripts/${worker}/secrets`, "Account, Workers Scripts, Edit", { name: "LIVE_HMAC_KEY", text, type: "secret_text" });
      console.log(`${worker} has the secret (not shown).`);
    }
  }
} else if (command === "key") {
  const file = keyFile(SITE);
  if (dry) console.log(`Would write the secret to ${file}, for this user only.`);
  else {
    const text = await makeSecret();
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(file, `LIVE_HMAC_KEY=${text}\n`, { mode: 0o600 });
    console.log(`Written to ${file} (not shown).`);
  }
} else if (dry) {
  console.log(command === "route" ? `Would lead ${PATTERN} to ${LIVE_WORKER}.` : `Would take ${PATTERN} away from ${LIVE_WORKER}.`);
} else {
  const allow = "Zone joulz.uk, Workers Routes, Edit, and Zone, Read";
  const [zone] = await cf<{ id: string; name: string }[]>("GET", `/zones?name=${ZONE}`, allow);
  if (zone?.name !== ZONE) stop(`This token can't see the zone ${ZONE}. The token must be allowed: ${allow}.`);
  const routes = await cf<{ id: string; pattern: string; script?: string }[]>("GET", `/zones/${zone!.id}/workers/routes`, allow);
  const here = routes.find((r) => r.pattern === PATTERN);
  if (here && here.script !== LIVE_WORKER) stop(`${PATTERN} already leads somewhere else (${here.script || "nowhere"}). Look at it in Cloudflare first.`);
  if (command === "route") {
    if (!here) await cf("POST", `/zones/${zone!.id}/workers/routes`, allow, { pattern: PATTERN, script: LIVE_WORKER });
    console.log(`${PATTERN} ${here ? "already leads" : "now leads"} to ${LIVE_WORKER}.`);
  } else {
    if (here) await cf("DELETE", `/zones/${zone!.id}/workers/routes/${here.id}`, allow);
    console.log(here ? `${PATTERN} is gone: no phone can reach the live server.` : `${PATTERN} wasn't there.`);
  }
}

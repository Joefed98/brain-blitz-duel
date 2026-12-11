/**
 * network-key-check (L11 of the load and safety audit, Dec 2026): every per-network limit counts an IPv6 address by its
 * /64, never the whole address, and the server (networkOf / addressKey in src/lib/duel/rateLimit.server.ts) and the
 * database (public.network_of / public.network_key, 20261211130100_network_key_v6.sql, which the new-guest hook and the
 * ban notes use) agree on every key.
 *
 * What it proves, on a local PostgreSQL 16 with every migration applied (scripts/server-fn-harness.ts):
 * - IPv6 addresses in one /64, however they're written (compressed, upper case, bracketed, a zone, an IPv4 tail), share
 *   one key; the next /64 has another;
 * - IPv4 keys are unchanged from before (SHA-256 of 'duelz-ip:' and the address), and ::ffff:a.b.c.d is a.b.c.d;
 * - malformed text is kept as it came (so nothing new matches it);
 * - 2,000 seeded random addresses in every spelling give the same network and key in TypeScript and SQL.
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 */
import { addressKey, networkOf } from "../src/lib/duel/rateLimit.server";
import { postgresBin, startLocalDb } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  if (!ok) console.log(`FAIL ${label}`);
}

if (!postgresBin()) {
  if (process.env.CI) {
    console.log("FAIL network-key-check: no PostgreSQL binaries on CI");
    process.exit(1);
  }
  console.log("NOTE network-key-check: no PostgreSQL binaries here; skipped");
  process.exit(0);
}

async function oldKey(address: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`duelz-ip:${address}`)));
  const hex = Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

// A small seeded PRNG (mulberry32), so every run checks the same addresses.
let seed = 0x5eed1;
const rand = (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;

/** One random address in one of many spellings. */
function randomAddress(): string {
  const kind = Math.floor(rand() * 8);
  const byte = () => Math.floor(rand() * 256);
  if (kind === 0) return `${byte()}.${byte()}.${byte()}.${byte()}`;
  if (kind === 1) return `::ffff:${byte()}.${byte()}.${byte()}.${byte()}`;
  if (kind === 2) return pick(["nonsense", "1:2:3", "1::2::3", "12345::1", "1.2.3.4.5", "::g", "", "1:2:3:4:5:6:7:8:9", "1.2.3.999", "::1.2.3"]);
  const words = Array.from({ length: 8 }, () => (rand() < 0.3 ? 0 : Math.floor(rand() * 65536)));
  const hex = words.map((w) => {
    const h = w.toString(16);
    return rand() < 0.3 ? h.padStart(4, "0") : h;
  });
  if (kind === 3) return hex.join(":");
  if (kind === 4) {
    // Compress one run of zero groups.
    const start = Math.floor(rand() * 7);
    const end = start + 1 + Math.floor(rand() * (8 - start - 1));
    const cut = [...hex.slice(0, start), "", ...hex.slice(end)];
    const s = cut.join(":");
    return start === 0 ? `:${s}` : end === 8 ? `${s}:` : s;
  }
  if (kind === 5) return hex.join(":").toUpperCase();
  if (kind === 6) return `[${hex.join(":")}]`;
  return `${hex.slice(0, 6).join(":")}:${byte()}.${byte()}.${byte()}.${byte()}`;
}

const db = startLocalDb("network-key-");
try {
  check(db.failed === null, `every migration applies (${JSON.stringify(db.failed)})`);
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;

  // One /64, many spellings.
  const home = ["2001:db8:1:2:3:4:5:6", "2001:DB8:1:2::9", "2001:0db8:0001:0002:ffff:ffff:ffff:ffff", "[2001:db8:1:2::1]", "2001:db8:1:2::1%wlan0", "2001:db8:1:2:0:0:1.2.3.4"];
  const homeKeys = new Set(await Promise.all(home.map(addressKey)));
  check(homeKeys.size === 1, `one /64 is one key however it's written (${homeKeys.size} keys)`);
  check(networkOf(home[0]!) === "2001:0db8:0001:0002::/64", `the /64 reads as its four groups (${networkOf(home[0]!)})`);
  check((await addressKey("2001:db8:1:3::1")) !== [...homeKeys][0], "the next /64 is another network");
  check((await addressKey("203.0.113.7")) === (await oldKey("203.0.113.7")), "an IPv4 key is unchanged");
  check((await addressKey("::ffff:203.0.113.7")) === (await addressKey("203.0.113.7")), "::ffff:a.b.c.d is a.b.c.d");
  check((await addressKey("203.0.113.7")) !== (await addressKey("203.0.113.8")), "two IPv4 addresses are two networks");
  check(networkOf("1::2::3") === "1::2::3" && networkOf("nonsense") === "nonsense", "malformed text is kept as it came");

  // TypeScript and SQL agree, on the fixed list and 2,000 seeded random addresses.
  const all = [...home, "203.0.113.7", "::ffff:203.0.113.7", "::1", "::", "1::", "fe80::1%eth0", "64:ff9b::1.2.3.4", ...Array.from({ length: 2000 }, randomAddress)];
  const values = all.map((a, i) => `(${i}, ${lit(a)})`).join(", ");
  const rows = q(
    `SELECT string_agg(i || chr(9) || coalesce(public.network_of(a), '<null>') || chr(9) || public.network_key(a)::text, chr(10) ORDER BY i)
       FROM (VALUES ${values}) v(i, a)`,
  ).split("\n");
  let agree = 0;
  for (const row of rows) {
    const [i, net, key] = row.split("\t");
    const a = all[Number(i)]!;
    const jsNet = networkOf(a);
    const jsKey = await addressKey(a);
    if (net === jsNet && key === jsKey) agree++;
    else check(false, `server and database agree on ${JSON.stringify(a)} (ts ${jsNet} ${jsKey}; sql ${net} ${key})`);
  }
  check(agree === all.length, `server and database agree on all ${all.length} addresses (${agree})`);
  check(
    q(`SELECT has_function_privilege('anon', 'public.network_of(text)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.network_of(text)', 'EXECUTE')`) === "f",
    "phones can't call network_of",
  );
} catch (err) {
  check(false, `network-key-check ran (${err instanceof Error ? err.message : String(err)})`);
} finally {
  db.stop();
}

console.log(`network-key-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}

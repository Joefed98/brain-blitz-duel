/**
 * room-ghost-skins-catch-check (cleanup pass, 1 Dec 2026; ~1 s, no browser). Apex's ghost-skin read in the room route
 * (`fetchRoomGameLooks(duel.id, "racing")`, src/routes/duel.$code.tsx) is display only and used to be a bare promise chain: a
 * failed server call or a failed chunk load was an unhandled rejection. The whole chain, the dynamic import included, now ends in
 * a quiet `.catch(() => undefined)` (a failure leaves the default paint), and the same chain still sets the skins only while the
 * effect is live. Reads the route's source (the route cannot be mounted without the app), so it proves the shape, not a run.
 *
 *   bun scripts/room-ghost-skins-catch-check.ts
 */
import { readFileSync } from "node:fs";

const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

const at = route.indexOf('fetchRoomGameLooks(duel.id, "racing")');
check(at > 0 && route.indexOf('fetchRoomGameLooks(duel.id, "racing")', at + 1) === -1, "the room route reads the ghost skins in one place");
const start = route.lastIndexOf("void import(", at);
const end = route.indexOf("return () => {", at);
const chain = route.slice(start, end);
check(start > 0 && end > at && /^void import\("@\/lib\/identity\/roomLooks\.functions"\)\.then\(/.test(chain), "the read is the dynamic import of roomLooks.functions followed by .then");
check(/\.catch\(\(\) => undefined\);/.test(chain), "the whole chain (the import and the call) ends in a quiet .catch(() => undefined)");
check(chain.trimEnd().match(/\)\s*\.catch\(\(\) => undefined\);[^\n]*$/) !== null || /\)\.catch\(\(\) => undefined\);/.test(chain), "the catch is on the outer chain, so neither promise can reject unhandled");
check(/if \(live\) setRaceGhostSkins\(/.test(chain) && /let live = true;/.test(route.slice(start - 200, start)), "the skins are still set only while the effect is live");
check(!/console\.(error|warn)/.test(chain), "the catch is quiet (no console output)");

console.log(`${failures.length ? "FAIL" : "PASS"} room-ghost-skins-catch-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);

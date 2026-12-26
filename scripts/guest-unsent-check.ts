/**
 * guest-unsent-check (E10 of the ranked and economy audit, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md): a
 * guest about to sign in to another account is told of the rounds still on this phone. The phone's own queue
 * (src/lib/offline/queue.ts, held in memory here), the sign-in's count and its lines. No browser, no database.
 *
 *   bun scripts/guest-unsent-check.ts
 */
import { readFileSync } from "node:fs";

let passed = 0;
let failed = 0;
const check = (ok: boolean, what: string) => {
  if (ok) passed++;
  else {
    failed++;
    console.log(`  FAIL ${what}`);
  }
};

const queue = await import("../src/lib/offline/queue");
const { unsentRounds } = await import("../src/lib/account/unsent");
const { stayBehindLines } = await import("../src/components/account/SignUpFlow");

let sends = 0;
const nothing = async () => void sends++;
check((await unsentRounds(nothing)) === 0 && sends === 0, "nothing waiting: nothing is sent and nothing said");

const run = { type: "sudoku", puzzle: "p", sealed: "s", answer: "", msRemaining: 0, playedAt: Date.now(), arcade: false } as never;
await queue.queueRun(run);
await queue.queueRun(run);
check((await unsentRounds(nothing)) === 2 && sends === 1, "two rounds that couldn't be sent are both counted, after one try at sending them");
const started = performance.now();
check((await unsentRounds(() => new Promise(() => undefined), 50)) === 2 && performance.now() - started < 2_000, "a send that never answers doesn't hold the sign-in up");
check((await unsentRounds(() => Promise.reject(new Error("offline")))) === 2, "nor does one that fails");
await queue.flushQueue({ ensureSession: async () => undefined, grade: async () => ({ status: "confirmed" }) as never });
check((await unsentRounds(nothing)) === 0, "once sent, there is nothing to warn of");

const none = { rooms: 0, dailies: 0, challenges: 0, practice: 0 };
check(stayBehindLines({ ...none, unsent: 1 } as never).join() === "1 practice round not saved yet", `the warning has a line for them (${stayBehindLines({ ...none, unsent: 1 } as never).join()})`);
const flow = readFileSync("src/components/account/SignUpFlow.tsx", "utf8");
check(/await unsentRounds\(\)/.test(flow) && /res\.hasProgress \|\| unsent > 0/.test(flow), "and it shows for them alone, with nothing else left behind");

console.log(`guest-unsent-check: ${passed} passed, ${failed} failed`);
console.log(failed ? "FAIL" : "PASS");
process.exit(failed ? 1 : 0);

/**
 * joules-line-check (stars and notifications audit, 24 Dec 2026; docs/audit-dec24/stars-notifications.md finding 6): the
 * finish's Joules line asks the server for this run's Joules whatever the phone's clock says.
 *
 * What it proves: a time taken on the phone reaches the server as the server's own time, on a phone minutes fast or
 * slow; a stored (server) time is sent as it is; Practice's starts when its answer was sent, however long the finish
 * ran, so it covers this run and not the one before.
 *
 *   bun scripts/joules-line-check.tsx
 */
import { mock } from "bun:test";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/practice" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage"]) {
  Object.defineProperty(globalThis, k, { value: k === "window" ? win : (win as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: false }); // as on a phone: the line does ask

let asked: number[] = [];
mock.module(`${process.cwd()}/src/lib/pass/pass.functions.ts`, () => ({
  passJoulesSinceFn: async ({ data }: { data: { sinceMs: number } }) => {
    asked.push(data.sinceMs);
    return { joules: 20 };
  },
}));
const clock = await import("../src/lib/duel/clock");
const api = await import("../src/lib/pass/passApi");
const { notePracticeSent, practiceSentAt } = await import("../src/lib/pass/practiceSent");

let passes = 0;
let fails = 0;
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    fails++;
    console.log(`  FAIL ${label}`);
  }
};

win.localStorage.setItem("duelz-pass:v1", JSON.stringify({ n: 7, open: true }));
const realNow = Date.now;
for (const [phone, ahead] of [["on time", 0], ["5 minutes fast", 300_000], ["5 minutes slow", -300_000], ["31 seconds fast", 31_000]] as const) {
  Date.now = () => realNow() + ahead;
  clock.setClockSourcesForCheck({ deviceNow: () => Date.now(), serverTime: async () => ({ now: realNow() }) });
  await clock.calibrateServerClock();
  asked = [];
  const before = realNow();
  notePracticeSent();
  const after = realNow();
  const sent = practiceSentAt()!;
  await new Promise((r) => setTimeout(r, 40)); // the finish and the box
  check((await api.joulesSince(sent, 7, true)) === 20 && asked[0]! <= before && asked[0]! >= after - 1_200, `a phone ${phone}: the run's own time is asked (${(asked[0] ?? 0) - before} ms from its send)`);
  asked = [];
  await api.joulesSince(1_700_000_000_000, 7);
  check(asked[0] === 1_700_000_000_000, `a phone ${phone}: a stored time is sent as it is`);
}
Date.now = realNow;
asked = [];
check((await api.joulesSince(realNow(), 8, true)) === null && asked.length === 0, "an account with no pass here asks nothing");

console.log(`joules-line-check: ${passes} passed, ${fails} failed`);
console.log(fails ? "FAIL" : "PASS: the finish asks for this run's Joules on the server's clock.");
process.exit(fails ? 1 : 0);

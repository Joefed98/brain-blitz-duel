/**
 * A room read never puts a phone back on the screen before (the room playthrough, 24 Dec 2026,
 * docs/audit-dec24/room-playthrough.md finding 1).
 *
 *   bun scripts/room-read-order-check.ts
 *
 * Plays the order of events the playthrough recorded (a Continue's read overtaken by the pushed row, two reads crossing, a
 * reconnect) through src/lib/duel/roomReadOrder.ts, and proves useDuel.ts puts up every copy of the room through it.
 */
import { readFileSync } from "node:fs";

import { roomReadOrder } from "../src/lib/duel/roomReadOrder";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

/** A phone: what it shows, and the two ways a copy of the room reaches it, as useDuel does them. */
function phone() {
  const order = roomReadOrder();
  let screen = "none";
  return {
    pushed(row: string) {
      if (order.begin()()) screen = row;
    },
    read(row: string) {
      const newest = order.begin();
      return () => {
        if (newest()) screen = row;
      };
    },
    get screen() {
      return screen;
    },
  };
}

{
  const p = phone();
  const first = p.read("result");
  first();
  check(p.screen === "result", "the first read is put up");
  const afterContinue = p.read("result");
  p.pushed("standings");
  afterContinue();
  check(p.screen === "standings", "Continue's read, overtaken by the pushed row, does not bring round results back");
  p.pushed("round_title");
  check(p.screen === "round_title", "the next pushed row is put up");
}
{
  const p = phone();
  const older = p.read("standings");
  const newer = p.read("round_title");
  newer();
  older();
  check(p.screen === "round_title", "two reads crossing: the one that set out last stays");
}
{
  const p = phone();
  const older = p.read("standings");
  const newer = p.read("round_title");
  older();
  check(p.screen === "standings", "a read is put up while nothing newer has been");
  newer();
  check(p.screen === "round_title", "and the newer one replaces it");
}
{
  const p = phone();
  p.pushed("intro");
  p.read("puzzle")();
  check(p.screen === "puzzle", "back on the channel: a read that set out after the last pushed row is put up");
}
{
  const hook = readFileSync(new URL("../src/lib/duel/useDuel.ts", import.meta.url), "utf8");
  // Changed with Joe's approval, 25 Dec 2026: the one `setDuel(` call is the read's. A pushed row takes its ticket, then goes to
  // roomHandover.ts, which shows it (`show: setDuel`) at once or, from the reveal to its results, only if the room hasn't moved on.
  const puts = hook.split("\n").filter((line) => /\bsetDuel\(/.test(line));
  check(puts.length === 1, `useDuel calls setDuel in one place, the read (${puts.length})`);
  check(puts.some((l) => /if \(newest\(\)\) setDuel\(found\);/.test(l)), "useDuel: the read goes through the order");
  check(/roomOrder\.current\.begin\(\)\(\)\) handover\.next\(row\);/.test(hook), "useDuel: the pushed row takes a ticket");
  check(/const newest = roomOrder\.current\.begin\(\);\s*const found = await fetchDuelByCode/.test(hook), "useDuel: the ticket is taken before the read sets out");
}

if (failures.length) {
  console.log(`FAIL: ${failures.length} of ${passes + failures.length} room read order checks`);
  process.exit(1);
}
console.log(`PASS: ${passes} room read order checks (a read overtaken by a newer copy of the room is never put up)`);

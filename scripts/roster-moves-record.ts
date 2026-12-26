/**
 * Recorded once, on the tree before the roster moves (580bb7eef): copy this file and roster-moves-lib.ts there and run
 * `bun scripts/roster-moves-record.ts <commit>`. It refuses a tree that has the moves, and never writes over a record.
 */
import { existsSync, writeFileSync } from "node:fs";
import { DEAL_PINS } from "../src/lib/duel/dealEra";
import { DEALS_FILE, allDeals, digest, type DealsRecord } from "./roster-moves-lib";

if ("preRosterMoves" in DEAL_PINS) throw new Error("this tree has the roster moves: record on the one before them");
if (existsSync(DEALS_FILE)) throw new Error(`${DEALS_FILE} exists: the record is made once`);
const record: DealsRecord = { commit: process.argv[2] ?? "", groups: {} };
for (const [name, rooms] of allDeals(undefined)) record.groups[name] = { rooms: rooms.length, sha: digest(rooms), first: rooms[0]! };
writeFileSync(DEALS_FILE, JSON.stringify(record, null, 1) + "\n");
console.log(`${Object.values(record.groups).reduce((n, g) => n + g.rooms, 0)} deals in ${Object.keys(record.groups).length} groups`);

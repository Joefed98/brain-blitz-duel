/**
 * The Worker `joulz-test`: the app's own build with the test door in front of it (door.ts). scripts/test-address/door.ts writes
 * it beside a build's index.mjs, with that build's own two-phone pages, so nothing here is in joulz.uk's build.
 */
// @ts-expect-error the app's built Worker, there only once it is built
import app from "./index.mjs";
// @ts-expect-error written beside it
import { PLAYS } from "./test-plays.mjs";
import { makeDoor } from "./door";

export { TestTables } from "./plays";
// Everything but fetch (the scheduled jobs) is the app's own.
export default { ...app, fetch: makeDoor(app, PLAYS) };

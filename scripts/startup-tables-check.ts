/** Resolve the build's generated modules exactly as the browser sees them. */
import assert from "node:assert/strict";
import * as live from "../src/design/identity/liveArt";
import { startupTables } from "../src/lib/build/startupTables";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";

for (const [id, original] of [
  ["lib/fx/manifest", { SOUND_MANIFEST }],
  ["design/identity/liveArt", live],
] as const) {
  const code = startupTables().load("/src/" + id + ".ts");
  assert.ok(code);
  const copy = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
  const expected = Object.entries(original).filter(([, value]) => typeof value !== "function");
  assert.deepEqual(Object.keys(copy).sort(), expected.map(([key]) => key).sort());
  for (const [key, value] of expected) assert.deepEqual(copy[key], value);
  console.log("PASS", id, "all table values");
}

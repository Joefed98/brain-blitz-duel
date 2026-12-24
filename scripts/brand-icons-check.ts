/**
 * brand-icons-check (~10 s): the app's icons in public/ are the signed C3 files, and the burst logo and the iPhone launch
 * screens are what scripts/brand-icons.ts draws from the one bolt (logoGeometry.ts), the opening's dial (boltDial.ts) and
 * the tokens (re-run it after changing any of them).
 */
import { spawnSync } from "node:child_process";

const run = spawnSync("bun", ["scripts/brand-icons.ts", "--check"], { stdio: "inherit" });
if (run.status !== 0) {
  console.log("brand-icons-check: FAIL");
  process.exit(1);
}
console.log("brand-icons-check: 1 passed, 0 failed");

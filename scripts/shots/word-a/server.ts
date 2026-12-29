/**
 * The Word part A review tool's page server (Dec 2026 looks build): the harness server the checks use, kept up so one
 * capture run after another needs no restart. Prints and writes its origin.
 *
 *   bun scripts/shots/word-a/server.ts <file to write the origin to>
 */
import { writeFileSync } from "node:fs";
import { startSafeAreaServer } from "../../safe-area-server";

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-word-a", buildId: "word-a-shots" });
writeFileSync(process.argv[2] ?? ".shots/word-a-origin", server.origin);
console.log(server.origin);
await new Promise(() => undefined);

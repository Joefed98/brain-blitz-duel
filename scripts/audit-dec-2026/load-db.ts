/**
 * Load and safety audit (Dec 2026), a tool: starts a throwaway local PostgreSQL with every migration
 * applied (the server-fn harness's own startLocalDb) and holds it open so the audit can query it.
 * Writes the socket directory to $LOAD_DB_FILE (default /tmp/load-db.socket). Never touches a live database.
 *   bun scripts/audit-dec-2026/load-db.ts
 */
import { writeFileSync } from "node:fs";
import { startLocalDb } from "../server-fn-harness";

const db = startLocalDb("load-audit-");
console.log(`applied ${db.applied.length} migrations; failed: ${JSON.stringify(db.failed)}`);
writeFileSync(process.env.LOAD_DB_FILE ?? "/tmp/load-db.socket", db.socketDir);
console.log(`socket dir ${db.socketDir}`);
const stop = () => {
  db.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);

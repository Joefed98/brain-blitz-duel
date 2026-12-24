/** What the reliability checks share: counting, quiet server logs, and the harness with failures switched on. */
import {
  ANON_KEY,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  type LocalDb,
} from "../server-fn-harness";
import { clearFaults, installDbFaults } from "./dbFaults";

export interface Reliability {
  db: LocalDb;
  check(ok: boolean, label: string): void;
  section(name: string, body: () => Promise<void>): Promise<void>;
  /** One value from the database, as psql prints it. */
  q(sql: string): string;
  /** Whether `run` threw (the retryable answer: the phone's own call rejects and is tried again). */
  throws(run: () => Promise<unknown>): Promise<boolean>;
}

export const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Runs `body` against a fresh database with every migration applied, prints the summary and exits. */
export async function runReliability(name: string, pass: string, body: (r: Reliability) => Promise<void>): Promise<never> {
  let passes = 0;
  const failures: string[] = [];
  const say = console.log;
  if (!process.env["RELIABILITY_LOG"]) {
    console.log = () => {};
    console.warn = () => {};
    console.error = () => {};
  }
  const check = (ok: boolean, label: string) => {
    if (ok) passes++;
    else {
      failures.push(label);
      say(`  FAIL ${label}`);
    }
  };
  const why = (err: unknown) => (err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 4).join(" | ") : JSON.stringify(err));
  if (!postgresBin()) {
    if (process.env["CI"]) {
      say(`${name}: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
      process.exit(1);
    }
    say(`  NOTE no PostgreSQL binaries found: not run (CI runs it)\n${name}: skipped locally`);
    process.exit(0);
  }
  const db = startLocalDb(`${name}-`);
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    installDbFaults();
    await body({
      db,
      check,
      q(sql) {
        const out = db.psql(sql);
        if (!out.ok) throw new Error(`psql: ${out.err}`);
        return out.out.trim();
      },
      async section(label, run) {
        try {
          await run();
        } catch (err) {
          check(false, `${label}: threw ${why(err)}`);
        } finally {
          clearFaults();
        }
      },
      async throws(run) {
        try {
          await run();
          return false;
        } catch {
          return true;
        }
      },
    });
  } catch (err) {
    check(false, `harness: ${why(err)}`);
  } finally {
    clearFaults();
    await rest?.stop();
    db.stop();
  }
  say(`${name}: ${passes} passed, ${failures.length} failed`);
  say(failures.length ? "FAIL" : `PASS: ${pass}`);
  process.exit(failures.length ? 1 : 0);
}

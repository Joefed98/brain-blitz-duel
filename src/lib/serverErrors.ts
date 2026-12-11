/**
 * The server's error hook (L2, load and safety audit, Dec 2026). Dependency-free, so code shared with the phone
 * (dbError.ts) can note a server failure without importing anything server-only: the server entry (src/server.ts)
 * installs the reporter (src/lib/serverCrash.server.ts) once; on the phone, under bun and in the checks' harness
 * nothing is installed and a note does nothing.
 */
export type ServerErrorReporter = (error: unknown, where: string) => void;

let reporter: ServerErrorReporter | null = null;

export function setServerErrorReporter(next: ServerErrorReporter | null): void {
  reporter = next;
}

/** Notes one server failure; never throws, never waits. */
export function noteServerError(error: unknown, where: string): void {
  try {
    reporter?.(error, where);
  } catch {
    /* reporting never gets in the way */
  }
}

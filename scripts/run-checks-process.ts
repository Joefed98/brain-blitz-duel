/**
 * One check's process, run under a hard limit that really ends it (13 Dec 2026, Joe's request after
 * arcade-play-desktop-check@2/2 sat for 5,896 s on his laptop under a 1,500 s limit).
 *
 * What went wrong: run-checks killed only the check's own process (`child.kill("SIGKILL")`) and then waited for the
 * `close` event, which needs every stdio pipe to reach end-of-file. arcade-play-desktop-check.ts runs
 * arcade-play-check.ts through spawnSync, which starts a dev server and Chromium; killing the wrapper left those alive
 * (Playwright launches Chromium detached, in a group of its own), they kept the pipes open, `close` never came, and the
 * limit never ended the check.
 *
 * Now:
 *  - the check runs in its own process group (`detached`), and every process it starts inherits JOULZ_CHECK_RUN=<token>;
 *  - on timeout the group is killed and then every process anywhere whose environment carries the token (Chromium in its
 *    own group, anything that called setsid, anything the parent's death re-parented to init), until none is left;
 *  - the result is returned without waiting for the pipes, `GRACE_MS` after the kill at the latest;
 *  - a check that exits but leaves a process holding its pipes is given `exitGraceMs`, then swept, instead of waiting for
 *    the timeout and being reported as one; after any run, leftovers are swept (a dev server a check forgot to stop).
 * The token scan reads /proc (Linux, WSL2); elsewhere only the group kill applies.
 */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

export const TOKEN_ENV = "JOULZ_CHECK_RUN";
/** After the kill, how long to wait for the pipes before giving the result anyway. */
export const GRACE_MS = 5_000;
/** After the check's own process exits, how long a process still holding its pipes may live. */
export const EXIT_GRACE_MS = 10_000;

/** The pids (not this process) whose environment, as it was when they started, carries the token. */
export function tokenPids(token: string): number[] {
  let names: string[];
  try {
    names = readdirSync("/proc");
  } catch {
    return [];
  }
  const needle = `${TOKEN_ENV}=${token}`;
  const found: number[] = [];
  for (const name of names) {
    if (!/^\d+$/.test(name)) continue;
    const pid = Number(name);
    if (pid === process.pid) continue;
    try {
      if (readFileSync(`/proc/${name}/environ`, "latin1").split("\0").includes(needle)) found.push(pid);
    } catch {
      /* gone, or not ours to read */
    }
  }
  return found;
}

const pause = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Ends the check's group and every process that carries its token; returns how many token processes it killed. */
export function killRun(pid: number | undefined, token: string): number {
  if (pid) {
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      /* the group is already gone */
    }
  }
  let killed = 0;
  for (let round = 0; round < 20; round++) {
    const pids = tokenPids(token);
    if (pids.length === 0) break;
    for (const p of pids) {
      try {
        process.kill(p, "SIGKILL");
        killed++;
      } catch {
        /* gone already */
      }
    }
    pause(50); // anything they started in the meantime carries the token too: look again
  }
  return killed;
}

/** Runs in progress: a check no longer shares the runner's group, so an interrupted runner has to end them itself. */
const active = new Map<string, number | undefined>();
let guarded = false;
function guardRunner() {
  if (guarded) return;
  guarded = true;
  const endAll = () => {
    for (const [token, pid] of active) killRun(pid, token);
    active.clear();
  };
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
    process.on(sig, () => {
      endAll();
      process.exit(130);
    });
  process.on("exit", endAll);
}

export type RunResult = { code: number | null; output: string; timedOut: boolean; ms: number; swept: number };

export function runLimited(
  cmd: string,
  args: string[],
  opts: { timeoutMs: number; env?: NodeJS.ProcessEnv; cwd?: string; graceMs?: number; exitGraceMs?: number },
): Promise<RunResult> {
  const token = randomUUID();
  guardRunner();
  const graceMs = opts.graceMs ?? GRACE_MS;
  const exitGraceMs = opts.exitGraceMs ?? EXIT_GRACE_MS;
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...(opts.env ?? process.env), [TOKEN_ENV]: token },
      detached: true,
    });
    active.set(token, child.pid);
    let output = "";
    let timedOut = false;
    let settled = false;
    let swept = 0;
    let exitCode: number | null | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const finish = (code: number | null) => {
      if (settled) return;
      settled = true;
      active.delete(token);
      for (const t of timers) clearTimeout(t);
      swept += killRun(child.pid, token); // leftovers of a passing or failing run too
      child.stdout.destroy();
      child.stderr.destroy();
      resolve({ code, output, timedOut, ms: Date.now() - started, swept });
    };
    timers.push(
      setTimeout(() => {
        if (settled) return;
        timedOut = true;
        swept += killRun(child.pid, token);
        output += `\n[run-checks] killed after ${opts.timeoutMs}ms timeout (the check's process group and ${swept} other process(es) that carried its token)`;
        timers.push(setTimeout(() => finish(exitCode ?? null), graceMs));
      }, opts.timeoutMs),
    );
    child.on("exit", (code) => {
      exitCode = code;
      // The check itself is over. If something it started still holds the pipes, do not wait for the timeout.
      timers.push(
        setTimeout(() => {
          if (settled || timedOut) return;
          output += `\n[run-checks] the check exited (code ${code}) but a process it started kept its output open for ${exitGraceMs}ms; killed it`;
          finish(code);
        }, exitGraceMs),
      );
    });
    child.on("close", (code) => finish(timedOut ? (exitCode ?? code) : code));
    child.on("error", (e) => {
      output += `\n[run-checks] could not start: ${e.message}`;
      finish(1);
    });
  });
}

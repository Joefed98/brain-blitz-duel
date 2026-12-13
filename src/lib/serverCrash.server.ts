/**
 * Crash reporting on the server (L2, load and safety audit, Dec 2026). The phone's reporter (crashReporting.ts) sends
 * what breaks on a device; this sends what breaks on the Worker to the same Sentry project, with the same DSN
 * (betaValue("SENTRY_DSN"): betaConfig.ts, else the build's VITE_SENTRY_DSN). While the DSN is empty nothing here
 * sends anything.
 *
 * What it sends: a server request that ended in the error page (src/server.ts), an SSR error h3 swallowed, and every
 * database failure (dbError.ts, through the dependency-free hook in serverErrors.ts), each as one Sentry event with the
 * error's type, message (database values already left out by dbError) and stack, tagged side "server", where it
 * happened and the route as a pattern. Never: a user id, a token, a name, a request body, a header or a query.
 *
 * Never in the way: every step is wrapped, nothing is awaited by the request, the send is handed to Cloudflare's
 * waitUntil when there is one. At most MAX_PER_MINUTE reports a minute per Worker instance, each distinct error once
 * every REPEAT_MS, so an outage sends a handful, not thousands.
 */
import { getRequest } from "@tanstack/react-start/server";

import { betaValue } from "@/lib/beta/betaValues";
import { buildEvent, envelope, parseDsn, releaseName, routePattern } from "@/lib/crashReporting";
import { setServerErrorReporter } from "@/lib/serverErrors";

export const MAX_PER_MINUTE = 30;
export const REPEAT_MS = 10 * 60_000;

type WaitUntil = (task: Promise<unknown>) => void;

const recent = new Map<string, number>();
let windowStart = 0;
let inWindow = 0;
/** What was sent (checks read it through serverCrashLog). */
const sentLog: Record<string, unknown>[] = [];

export function serverCrashLog(): readonly Record<string, unknown>[] {
  return sentLog;
}

/** Test hook: forget the limits and the log. */
export function resetServerCrash(): void {
  recent.clear();
  sentLog.length = 0;
  windowStart = 0;
  inWindow = 0;
}

function requestBits(): { route: string; waitUntil: WaitUntil | null } {
  try {
    const request = getRequest() as (Request & { waitUntil?: WaitUntil }) | undefined;
    const route = request?.url ? routePattern(new URL(request.url).pathname) : "server";
    const waitUntil = typeof request?.waitUntil === "function" ? request.waitUntil.bind(request) : null;
    return { route, waitUntil };
  } catch {
    return { route: "server", waitUntil: null };
  }
}

function eventId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

/**
 * Sends one server error to Sentry, if the DSN is set and the limits allow. `request` and `waitUntil` are given by
 * the server entry (outside a server function's request context); elsewhere they are read from the request.
 */
export function reportServerError(
  error: unknown,
  where: string,
  given: { url?: string; waitUntil?: WaitUntil | null; fetcher?: typeof fetch | undefined; now?: number } = {},
): boolean {
  return send(error, where, given) !== null;
}

type Given = {
  url?: string;
  waitUntil?: WaitUntil | null;
  fetcher?: typeof fetch | undefined;
  now?: number;
  /** Groups events into one Sentry issue (a new fingerprint is a new issue, which Sentry's alert emails about). */
  fingerprint?: string;
  level?: "error" | "warning";
};

/**
 * Sends one notice from a scheduled job (L21 and L23, Dec 2026: open reports waiting, a scheduled job failing) and waits
 * for the send, since a Cron Trigger has no request to hand it to. `fingerprint` names the Sentry issue; a new one each
 * UK day makes Sentry's "new issue" alert email Joe once a day while the problem stands. False when nothing was sent
 * (no DSN, or the limits).
 */
export async function sendServerNotice(message: string, where: string, fingerprint: string, given: Given = {}): Promise<boolean> {
  const notice = new Error(message);
  notice.name = "Notice";
  const task = send(notice, where, { ...given, fingerprint, level: given.level ?? "warning" });
  if (!task) return false;
  await task;
  return true;
}

function send(error: unknown, where: string, given: Given): Promise<void> | null {
  try {
    const dsn = betaValue("SENTRY_DSN");
    const parsed = dsn ? parseDsn(dsn) : null;
    if (!parsed) return null;
    const now = given.now ?? Date.now();
    const message = error instanceof Error ? `${error.name}:${error.message}` : String(error);
    const key = `${where}|${given.fingerprint ?? ""}|${message}`.slice(0, 500);
    const last = recent.get(key);
    if (last !== undefined && now - last < REPEAT_MS) return null;
    if (now - windowStart >= 60_000) {
      windowStart = now;
      inWindow = 0;
    }
    if (inWindow >= MAX_PER_MINUTE) return null;
    inWindow++;
    recent.set(key, now);
    if (recent.size > 500) recent.delete(recent.keys().next().value as string);

    const bits = requestBits();
    const route = given.url ? routePattern(new URL(given.url).pathname) : bits.route;
    const event = buildEvent({
      error,
      mechanism: "onerror",
      context: { gameId: null, round: null },
      device: { ua: "", touchPoints: 0, screen: "", viewport: "", standalone: false },
      route,
      release: releaseName(),
      environment: "production",
      eventId: eventId(),
      now,
    });
    event["platform"] = "node";
    event["logger"] = "joulz-server";
    event["tags"] = { side: "server", where: where.slice(0, 80), route };
    if (given.fingerprint) event["fingerprint"] = [given.fingerprint.slice(0, 120)];
    if (given.level) event["level"] = given.level;
    sentLog.push(event);
    const task = (given.fetcher ?? fetch)(parsed.endpoint, {
      method: "POST",
      body: envelope(event, dsn, now),
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
    })
      .then(() => undefined)
      .catch(() => undefined);
    const waitUntil = given.waitUntil ?? bits.waitUntil;
    if (waitUntil) {
      try {
        waitUntil(task);
      } catch {
        /* the send still runs */
      }
    }
    return task;
  } catch {
    return null;
  }
}

/** Installs the reporter behind dbError's hook (called once by the server entry). */
export function installServerCrashReporting(): void {
  setServerErrorReporter((error, where) => void reportServerError(error, where));
}

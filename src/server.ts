import "./lib/error-capture";

import { betaValue } from "./lib/beta/betaValues";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { withSecurityHeaders } from "./lib/securityHeaders";
import { CSP_REPORT_PATH, cspReportOnlyHeaders } from "./lib/security/csp";
import { installServerCrashReporting, reportServerError } from "./lib/serverCrash.server";
import { HEALTH_PATH, handleHealth } from "./lib/health.server";
import { LIVE_FIELD_ENABLED } from "./config/liveFieldConfig";
import { LIVE_CROWD_ENABLED, SHOW_CHANNEL_ENABLED } from "./config/liveRoomConfig";
import { TV_SHOW_ENABLED } from "./config/tvShowConfig";
import { serverTaskOf } from "./lib/serverTask";
import { answerServerTask } from "./lib/serverTaskAnswer";

// Server crash reporting (L2, Dec 2026): sends only while SENTRY_DSN is set (betaConfig.ts or the build's VITE_SENTRY_DSN).
installServerCrashReporting();

type Ctx = { waitUntil?: (task: Promise<unknown>) => void } | undefined;
const waitUntilOf = (ctx: unknown) => {
  const c = ctx as Ctx;
  return typeof c?.waitUntil === "function" ? c.waitUntil.bind(c) : null;
};

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response, request: Request, ctx: unknown): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  const swallowed = consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`);
  console.error(swallowed);
  reportServerError(swallowed, "ssr", { url: request.url, waitUntil: waitUntilOf(ctx) });
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Security headers (src/lib/securityHeaders.ts) on every response of a production build, with the content security
 * policy's report-only trial (src/lib/security/csp.ts) added after them.
 */
async function secured(response: Response, request: Request): Promise<Response> {
  if (!import.meta.env.PROD) return response;
  return withReportOnly(withSecurityHeaders(response, request.url), request);
}

/** The report-only policy and its reporting endpoint, on a response that has neither (never a body-less status). */
async function withReportOnly(response: Response, request: Request): Promise<Response> {
  if (response.status < 200 || response.status === 204 || response.status === 304) return response;
  if (response.headers.has("Content-Security-Policy-Report-Only")) return response;
  const extra = await cspReportOnlyHeaders(request.url, {
    supabaseUrl: process.env["SUPABASE_URL"] ?? import.meta.env["VITE_SUPABASE_URL"],
    sentryDsn: betaValue("SENTRY_DSN"),
  }).catch(() => ({}) as Record<string, string>);
  if (Object.keys(extra).length === 0) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(extra)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** POST /csp-report (the trial's reports): answered here, before the app. */
async function cspReport(request: Request): Promise<Response> {
  const { handleCspReport, CSP_REPORT_LIMIT } = await import("./lib/security/cspReport.server");
  const { addressKey, withinRateLimit } = await import("./lib/duel/rateLimit.server");
  return handleCspReport(request, {
    db: async () => (await import("./lib/data/db.server")).adminDb(),
    within: (client, key) => withinRateLimit(client, key, CSP_REPORT_LIMIT),
    addressKey,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // A Cron Trigger task handed over by its own nitro task (speed fix L1, src/lib/serverTask.ts): only the exact
      // Request object the task made, never anything from outside.
      const task = serverTaskOf(request);
      if (task) return await answerServerTask(task);
      if (new URL(request.url).pathname === CSP_REPORT_PATH) return secured(await cspReport(request), request);
      if (new URL(request.url).pathname === HEALTH_PATH) return secured(await handleHealth(request), request);
      // The live server's signed "this match is over" (docs/live/server-plan.md 2.7). Not there while live games are off.
      if (LIVE_FIELD_ENABLED && new URL(request.url).pathname === "/api/live/settle") {
        const { handleLiveSettle } = await import("./lib/live/field/settle.server");
        return secured(await handleLiveSettle(request), request);
      }
      if (LIVE_CROWD_ENABLED && new URL(request.url).pathname === "/api/live/crowd") {
        const { handleCrowdSettle } = await import("./lib/live/crowd/settle.server");
        return secured(await handleCrowdSettle(request), request);
      }
      if ((SHOW_CHANNEL_ENABLED || TV_SHOW_ENABLED) && new URL(request.url).pathname === "/api/live/show") {
        const { handleShowAsk } = await import("./lib/live/show/app.server");
        return secured(await handleShowAsk(request), request);
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return secured(await normalizeCatastrophicSsrResponse(response, request, ctx), request);
    } catch (error) {
      console.error(error);
      reportServerError(error, "request", { url: request.url, waitUntil: waitUntilOf(ctx) });
      return secured(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        request,
      );
    }
  },
};

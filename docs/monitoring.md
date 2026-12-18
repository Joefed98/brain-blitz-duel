# Knowing when Joulz breaks (L2, December 2026)

The load and safety audit found that nothing told Joe when the app broke. Three things now exist; two need Joe.

## 1. Crash reports (needs Joe's Sentry key)

Crash reporting is built and proved (crash-reporting-live-check), and stays off until a Sentry DSN is set. With it set:

- **phones** report uncaught errors, unhandled promise rejections and errors the app's error screens catch
  (`src/lib/crashReporting.ts`): device type, screen, route as a pattern, game and round. No names, chat, answers or ids;
- **the server** reports a request that ended in the error page, an SSR error, and every database failure
  (`src/lib/serverCrash.server.ts`, fed by `dbError`): where it happened and the route. Any value the database refused is
  left out. At most 30 a minute per Worker instance, each distinct error once every ten minutes.

To switch it on, do one of these (a DSN is a public client key, not a secret):

1. Sentry → create a project (platform "JavaScript", no SDK needed) → Settings → Client Keys (DSN) → copy it.
2. Either paste it into `SENTRY_DSN` in `src/config/betaConfig.ts` and merge, **or** build with
   `VITE_SENTRY_DSN=<the DSN>` in the build's environment (the deploy script would need that line added; the
   betaConfig route needs no script change).
3. In Sentry → Alerts, add "a new issue is created" → email (and phone push if you use the Sentry app).

The page's report-only content policy already allows the DSN's host once set.

## 2. An address for an uptime monitor

`GET https://joulz.uk/health` answers:

- `200 {"ok":true,"db":"ok","build":"<commit>"}` when the Worker answers and a one-row database read succeeds;
- `503 {"ok":false,"db":"down",…}` when the database can't be read (`"not_configured"` if the Worker has no keys).

The database answer is kept 30 s per Worker instance, so calling it often costs almost nothing. It says nothing else.

Set up (free plans are enough): UptimeRobot or Better Stack → new HTTP monitor → `https://joulz.uk/health`, every
1 to 5 minutes, alert when the status is not 200, notify by email and phone. Also worth adding: Cloudflare →
Notifications → "Workers: error rate", and Supabase → project → Alerts (CPU, disk).

## 3. What to try after switching on

- Open `https://joulz.uk/health` on the phone: it should read `"ok":true`.
- Sentry → Issues should stay quiet in normal play. To see one arrive, open the app, then in Safari's address bar on a
  computer run `javascript:setTimeout(()=>{throw new Error("test")})` on joulz.uk; an issue appears within a minute.

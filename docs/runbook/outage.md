# Runbook: an outage

**When to use it:** players can't play: rooms say "not found", the app won't load, everything is slow, or `/health`
fails.

## 1. Find which part is down (two minutes)

| `/health` answers | Means | Go to |
| --- | --- | --- |
| nothing, or a Cloudflare error page | the Worker or Cloudflare | A |
| `503` with `"db":"down"` | Supabase (database or its API) | B |
| `200`, but rooms don't move or chat is silent | Supabase Realtime only | C |
| `200`, but one screen errors for everyone | a bug in the last deploy | [rollback.md](rollback.md) |

## A. The Worker or Cloudflare

1. https://www.cloudflarestatus.com: a Cloudflare incident? Then wait; nothing to do but tell players.
2. Cloudflare → Workers & Pages → joulz → Deployments: is the live version the one you expect? A deploy just now? Then
   [rollback.md](rollback.md).
3. Cloudflare → joulz → Metrics: errors and CPU-time limits ("exceeded CPU") point at the code: roll back.

## B. Supabase

1. https://status.supabase.com: an incident in eu-west-2 (London)? Then wait.
2. Supabase → project → Reports: CPU or connections at the ceiling? Database → Query performance: one query taking most
   of the time? That's load: the rate limits (`docs/runbook/scheduled-jobs.md`, `rate_limit_hits`) and Cloudflare's
   rate-limit rule (below) are the levers; the database's compute size is in Settings → Compute and Disk.
3. A paused project (free plan after inactivity, or billing): Supabase → project → Restore.

**What players see and lose:** a room already playing freezes on its phase; answers are kept on the phone and retried
until the round closes, so a short outage loses nothing stored. New rooms and the Daily fail with "Can't reach the
server" (L12). Practice carries on for phones with offline packs; their runs are graded when the database is back.
Server analytics during the outage are dropped.

## C. Realtime only

Rooms carry on, slower (phones fall back to an 8 s poll). Chat from other players and live pings stop until it
reconnects. Nothing is lost; usually nothing to do but wait (status.supabase.com).

## Floods (lots of requests from one place)

Cloudflare → the zone joulz.uk → Security → WAF → **Rate limiting rules**: one rule on `/_serverFn/*`, for example 300
requests per 10 seconds per IP, action Block for 1 minute. The app's own per-network limits (`rateLimit.server.ts`,
IPv6 counted by its /64) cover the signed-in functions and the database reads that need no sign-in; this rule covers the
three that read nothing (`appVersionFn`, `serverTimeFn`, `ratedMultiSizesFn`) and anything before the app runs. Keep the
numbers generous: a school or a mobile carrier can put many players behind one address.

## Afterwards

Note in the captain's thread what broke, when, and what you did. If it was the code, the fix goes through a PR as usual.

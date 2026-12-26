# joulz-live: the live match server

Wave 0 PR 2 (`docs/wave-0/plan.md`). A Cloudflare Worker of its own, beside the app's (nitro writes the app's
`wrangler.json`; this folder has its own `wrangler.jsonc`). It holds one Durable Object per room game,
`LiveRoomObject`, named `<room id>:<game index>` and placed near London. Phones stream their inputs to it over a
WebSocket. PR 1's judge (`src/lib/live/match/`) plays every seat's game as the inputs arrive. When a round ends, the
object tells the main app, which stores the answers through today's grading.

It also holds one Durable Object per **live match**, `LiveFieldMatch` (24 Dec 2026): two players on one field, on two boards, or
taking turns. That is `docs/live/server-plan.md`, which also has the steps for the day the server goes up (section 11).

**Nothing here is live yet.** Nothing is deployed or created on Cloudflare. The app doesn't call it until
PR 3 (the app side) and PR 4 (the phone side).

## Files

| File | What it does |
|---|---|
| `src/index.ts` | The Worker. It serves `GET /live/health`, `GET /live/supported` and `GET /live/ws?room=<uuid>&gi=<n>`, which hands a WebSocket to that room game's object; and for live matches `GET /live/field/supported` and `GET /live/field/ws?room=<uuid>&gi=<n>&round=<n>`. Anything else is 404. |
| `src/object.ts` | The Durable Object. It handles the hibernating sockets, the SQLite rows, the one alarm and the signed call to the main app. |
| `src/host.ts` | Everything that decides anything, with no Cloudflare code, so checks run it in Bun. It holds:<ul><li>The journal: one row at most every 5 s, or once it reaches 1 MB.</li><li>"Acknowledged means stored": `ok.n` never counts an unstored event.</li><li>The settle, the outbox and the rate window.</li></ul> |
| `src/field.ts` | The live match's Durable Object: hibernating sockets, one alarm, and the signed call. Everything that decides anything is `src/lib/live/field/host.ts`. |
| `src/rooms.ts` | A whole room's match (`LiveCrowdMatch`) and the show channel to its TV (`LiveShow`). |
| `src/sockets.ts` | Who is at each socket: 10 seconds to show a ticket, 24 waiting at most, one a player, and 12 returns in ten seconds. |
| `src/store.ts` | The matches' SQLite rows: a small state row, and the inputs in pieces, so no row nears Cloudflare's 2 MB. |
| `src/sign.ts` | The HMAC-SHA-256 signature on the settle call (`x-live-signature`), from `src/lib/live/match/sign.ts`, which the app shares. |
| `src/env.d.ts` | The few Workers runtime types the code uses, so no types package is added. |

## Running it locally

```bash
cd workers/live && bunx wrangler@4.153.0 dev --var LIVE_HMAC_KEY:<at least 32 characters>
```

Wrangler is fetched by `bunx` at a pinned version (Joe, 13 Dec 2026), so `bun.lock` is unchanged. The checks are:

- `bun scripts/live-host-check.ts`: the host in Bun. It covers honest seats, crashes, a dead phone, a settled round, the rows written each game, the rate limit and signatures.
- `bun scripts/live-worker-check.ts`: the real Worker under `wrangler dev`. Two phones play over real WebSockets, through a replaced socket and a restart, to a signed settle call.
- `bun scripts/live-bundle-check.ts`: the import graph, the type-check, and wrangler's local dry-run bundle (about 164 KiB, 43 KiB gzipped).
- `bun scripts/live-field-worker-check.ts`: a live match under `wrangler dev`, through a restart, to its signed call.

## Settings

| Name | Kind | What |
|---|---|---|
| `LIVE_HMAC_KEY` | Secret (`wrangler secret put LIVE_HMAC_KEY`) | Signs and checks phone tickets (the main app makes them in PR 3) and signs the settle call. At least 32 characters, and the same value as the app's own `LIVE_HMAC_KEY` (PR 3). Without it, `/live/ws` answers 503. |
| `LIVE_FIELD` | Variable | `on` lets live matches in. `drain` plays those already dealt and tells the app to deal no more. Anything else refuses every one with 503. It is `off`. |
| `LIVE_CROWD` | Variable | The same for a whole room's match. It is `off`. |
| `LIVE_SHOW` | Variable | `on` opens the show channel. It is `off`. |
| `APP_SETTLE_URL` | Variable | Where a settled round is posted (PR 3's route, for example `https://joulz.uk/api/live/settle`). While it is empty, no live match opens, and Wave 0's settled rounds are kept in the object's outbox. |

## Before the first deploy (Joe, in the dashboard; PR 3 adds the deploy job)

1. **The paid plan.** Durable Objects with SQLite storage are on the Workers Free plan too, but the Free plan has daily limits that stop the object when reached. Joulz is already on Workers Paid ($5 a month; `docs/supabase-move/cloudflare-deploy.md`). Check it under **Workers & Pages → Plans**.
2. **The route.** After the first deploy of `joulz-live`, go to **Workers & Pages → joulz-live → Settings → Domains & Routes → Add → Route**. Pick the `joulz.uk` zone, enter `joulz.uk/live/*` and choose **Add route**. The app's own Worker keeps everything else; the more specific route wins.
3. **The $50 alert.** Go to **Manage Account → Billing → Billable Usage → Create budget alert**. Name it "Live match server", set the threshold to 50 (USD), add your email and choose **Save**. An alert only emails; it never stops anything.
4. **Optional, a hard stop.** Go to **Billing → Spend Management**, find the **Durable Objects** row and choose **Edit the spending limit**. Durable Object operations stop for the rest of the billing period once the limit is reached.

## What it doesn't do yet

- **No deploy.** The deploy job, its secrets and the app's binding come in PR 3.
- **No phone or app code.** PR 3 adds tickets, the settle route and the `live_runs` table; PR 4 adds the phone's stream.
- **No judge mode.** PR 6 adds it; until then the main app keeps the phone's own answer (shadow mode).
- **No spectating, Versus attacks, TV pads or the event feed.** The message format reserves room for them (plan section 1.8).

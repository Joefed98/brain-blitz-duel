# joulz-live: the live match server

Wave 0 PR 2 (`docs/wave-0/plan.md`). A Cloudflare Worker of its own, beside the app's (nitro writes the app's
`wrangler.json`; this folder has its own `wrangler.jsonc`). It holds one Durable Object per room game,
`LiveRoomObject`, named `<room id>:<game index>` and placed near London. Phones stream their inputs to it over a
WebSocket. PR 1's judge (`src/lib/live/match/`) plays every seat's game as the inputs arrive. When a round ends, the
object tells the main app, which stores the answers through today's grading.

It also holds one Durable Object per **live match**, `LiveFieldMatch` (24 Dec 2026): two players on one field, on two boards, or
taking turns. That is `docs/live/server-plan.md`, and going up is `docs/live/go-live.md`.

**Nothing here is live yet.** Nothing is deployed or created on Cloudflare. What there is and what is missing: `docs/live/state-dec30.md`.
Putting it up, trying it and taking it down: `docs/live/go-live.md`.

## Files

| File | What it does |
|---|---|
| `src/index.ts` | The Worker. It serves `GET /live/health`, `GET /live/supported` and `GET /live/ws?room=<uuid>&gi=<n>`, Wave 0's door, which stays closed; and for live matches `GET /live/field/supported` and `GET /live/field/ws?room=<uuid>&gi=<n>&round=<n>`. Anything else is 404. |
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
- `bun scripts/live-crowd-worker-check.ts` and `live-show-worker-check.ts`: a room of sixteen with a TV, and the show channel, the same way.
- `bun scripts/live-rehearse-check.ts`: every live game at once, with the app's own tickets, settle code and database at the other end.

## Settings

| Name | Kind | What |
|---|---|---|
| `LIVE_HMAC_KEY` | Secret | Signs and checks phone tickets (the main app makes them) and signs the settle call. At least 32 characters, and the same value as the app's own `LIVE_HMAC_KEY`. Without it every door answers 503. |
| `LIVE_FIELD` | Variable | `on` lets live matches in. `drain` plays those already dealt and tells the app to deal no more. Anything else refuses every one with 503. It is `off`. |
| `LIVE_CROWD` | Variable | The same for a whole room's match. It is `off`. |
| `LIVE_SHOW` | Variable | `on` opens the show channel. It is `off`. |
| `APP_SETTLE_URL` | Variable | Where a finished match is posted: `https://joulz.uk/api/live/settle`, or `https://test.joulz.uk/api/live/settle` for the test copy (a whole room's goes to `/api/live/crowd` on the same site). While it is empty, no match opens. **With this address Wave 0's door, `/live/ws`, is closed too**: the app has nothing that takes its calls. |

`wrangler.jsonc` always says off. `scripts/live-server.sh` sends the settings with the deploy, so a plain deploy can only turn it off.

**Two copies** are possible, each with its own storage and secret (the test copy was dropped on 1 January 2027 and isn't up): `joulz-live` for joulz.uk, reached by the route `joulz.uk/live/*`, and `joulz-live-test` for the
test copy, reached through its app (`docs/test-address.md`). `live-server.sh` takes the copy's name as its first word and refuses without it.

## What it doesn't do yet

- **Wave 0's judge has no app side**: no tickets for ordinary rounds, no stream from the phone, no `live_runs` table. Its door stays closed.
- **Only Rally has its screens**, so the app can deal no other live game, and deals Rally only in a build made for it, in the rooms of the hosts on the
  door's list (`docs/live/server-plan.md` sections 18 to 20).

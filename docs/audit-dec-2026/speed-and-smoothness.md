# Speed and smoothness audit (Dec 2026)

**Status: in progress.** Sections are added and pushed one at a time. Report only: nothing under `src/`,
`supabase/` or `.github/` was changed.

## How it was measured

- **Build.** A production build of main's head (754c5240), `NITRO_PRESET=node-server bunx vite build`, with
  `VITE_SUPABASE_URL=http://127.0.0.1:4494` and the server-fn harness's anon key baked in, so the phone's own
  Supabase calls stay on this machine.
- **Environment.** `scripts/audit-dec-2026/speed-env.ts`: the server-fn harness's local PostgreSQL (all 136
  migrations) and its PostgREST / GoTrue stand-in, the built server, and a proxy that gzips text as Cloudflare
  would and sends `/rest/v1` and `/auth/v1` to the stand-in. Nothing was created on joulz.uk.
- **Turnstile.** `challenges.cloudflare.com` is not reachable from this machine, so a stand-in answers a guest
  token after 700 ms (an assumption; the real invisible challenge was not measured).
- **Browser.** Headless Chromium (Playwright), 375×667 at pixel ratio 2, 390×844 at pixel ratio 3, and 1440×900.
  CPU slowed through CDP (4× ≈ a mid-range phone, 6× ≈ an old phone). Networks: DevTools' Fast 3G (≈1.44 Mbit/s,
  562 ms round trip) and a poor link (400 kbit/s, 1.5 s round trip; CDP cannot drop packets on HTTP, so no loss).
- **A limit of the local server.** It speaks HTTP/1.1 (six connections per host), and Cloudflare speaks HTTP/2. A
  page of 160–400 requests therefore queues on a slow local link in a way it would not live: on the local server,
  Home on Fast 3G at 4× first painted at 3.1 s but became usable only at 17.4 s, almost all of it queueing. Slow
  network figures in this report therefore come from **joulz.uk's public files over HTTP/2** (every call that could
  make data there refused: Supabase, server functions, the CSP report, the service worker, beacons), and CPU
  figures from the local build.
- **Scripts** (new, `scripts/audit-dec-2026/speed-*.ts`, none of them a check): `speed-env.ts`, `speed-lib.ts`,
  `speed-budget.ts` (route download sizes from the build's manifest), `speed-requests.ts`, `speed-first-open.ts`,
  `speed-make-room.ts` (a room on the local harness only), `speed-start.ts`, `speed-switch.ts`.

## Progress log (for a later session)

- Section 1: local CPU profiles measured (normal and 4× on a fast link); joulz.uk slow-network runs next.

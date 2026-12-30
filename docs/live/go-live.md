# Switching the live games server on

30 December 2026. For Joe, one step at a time. Each step says what is **right**. If you see anything else, stop there and send Claude a
picture. You can stop after any step and nothing is left half done. **Turning it off is at the end.**

**What this gives you.** The server is up, tested on the real internet, and ready for the first live game. **No player sees anything**: no live
game has its screens yet, so the app deals none, and every real round is scored exactly as today.

**Before you start:** the December update is deployed and settled, and this pull request is merged. The deploy page's Check A
(`docs/deploy-dec27.md`) says `/live/health` must answer `404`. After step 7 it answers `ok`, on purpose.

All commands go in your Ubuntu window, in the repo:

```bash
cd ~/joulz && git checkout main && git pull --ff-only
```

## Part 1: put it up, switched off (about 20 minutes)

**1. The plan.** Cloudflare → **Workers & Pages** → **Plans**.
**Right:** it says **Workers Paid** ($5 a month). Joulz should be on it already.

**2. The billing alert.** Cloudflare → **Manage Account** → **Billing** → **Billable Usage** → **Create budget alert**. Name it `Live server`,
set **50** dollars, add your email, save.
**Right:** the alert is in the list. It only emails you. It doesn't stop anything.

**3. How joulz.uk is connected.** **Workers & Pages** → **joulz** → **Settings** → **Domains & Routes**.
**Right:** `joulz.uk` is there as a **Custom domain**. If it says **Route**, stop: the live server couldn't reach the app.

**4. Put it up, off.** The first line signs you in to Cloudflare in the browser.

```bash
bunx wrangler@4.153.0 login
```

```bash
bash scripts/live-server.sh off
```

**Right:** it ends with `The live server isn't on the site`. It is on Cloudflare, with no address yet.

**5. The secret.** This makes one and keeps it in a file only you can read. Never paste it anywhere.

```bash
mkdir -p ~/.joulz && [ -e ~/.joulz/live.env ] || (umask 077; echo "LIVE_HMAC_KEY=$(openssl rand -hex 32)" > ~/.joulz/live.env)
```

Then give the same one to both, one after the other:

```bash
(cd ~ && cut -d= -f2 ~/.joulz/live.env | bunx wrangler@4.153.0 secret put LIVE_HMAC_KEY --name joulz-live)
```

```bash
(cd ~ && cut -d= -f2 ~/.joulz/live.env | bunx wrangler@4.153.0 secret put LIVE_HMAC_KEY --name joulz)
```

**Right:** each says it succeeded. Later deploys keep it.

**6. The route.** **Workers & Pages** → **joulz-live** → **Settings** → **Domains & Routes** → **Add** → **Route**. Zone `joulz.uk`, route
`joulz.uk/live/*`, then **Add route**.
**Right:** it is in the list. The app keeps every other address.

**7. Look.**

```bash
bash scripts/live-server.sh look
```

**Right:** `The live server is on the site`, and both kinds of match `off`. Open joulz.uk on your phone and play a game: all as before.

## Part 2: a trial beside today's scoring (a week)

**8. The app's half.** Send a Claude session this:

> Do step 8 of docs/live/go-live.md: turn on LIVE_FIELD_ENABLED and LIVE_CROWD_ENABLED and change the four check lines in
> docs/live/decisions-dec30.md. Nothing else. Draft PR.

This opens the app's address for finished matches. It deals nothing. Merge it, then deploy the app as usual (`docs/local-deploy.md`).
Then, in Supabase → SQL Editor:

```sql
SELECT to_regclass('public.live_attempts') AS attempts, to_regclass('public.live_quarantine') AS put_aside;
```

**Right:** two names. If either is empty, stop: the December migrations haven't run.

**9. Switch the server on.** Always after step 8, never before.

```bash
bash scripts/live-server.sh on
```

**Right:** both kinds of match say `ON`. It can take five minutes: `look` again if not.

**10. Rehearse.** Scripted players play all five two-player games, and Hundred Metres with 3, 8 and 16 players and a TV, on the real server, in
made-up rooms. Your laptop then replays each match with the app's own code, and grades each race as today's Hundred Metres does.

```bash
bun scripts/live-rehearse.ts
```

**Right:** after about four minutes, eight lines starting `ok` and then `All agreed`.

**11. Do that for a week**, twice a day at different times, with `--rounds=2`:

```bash
bun scripts/live-rehearse.ts --rounds=2
```

On two of the days, while it is playing, open a second window and put the server up again. The matches must carry on and still agree:

```bash
bash scripts/live-server.sh on
```

At the end of the week, in Supabase:

```sql
SELECT why, count(*) FROM public.live_quarantine GROUP BY why;
```

| Look at | Right |
|---|---|
| The last line of a rehearsal | At least 200 matches, `0 wrong` |
| The question above | One row, `no such room`: your rehearsals. The app put them aside and stored no results |
| **Billable Usage** in Cloudflare | Durable Objects at $0, or a few pence |
| Real rooms | Nothing changed for anybody |

**12. Two phones.** Two windows on the laptop. In the first:

```bash
LIVE_AT=https://joulz.uk bun scripts/live-rally-play.ts
```

In the second. It gives a temporary web address and needs no account:

```bash
bunx wrangler@4.153.0 tunnel quick-start http://localhost:4180
```

Open the `https://….trycloudflare.com` address on both phones. They get a plain test page, not a finished screen. The number at the top is
the delay in milliseconds. Tap to play again. Anyone with the address can join a test match, so close both windows when you finish.

| Try | Right |
|---|---|
| Both on Wi-Fi, a whole match | The same score on both. The rival's paddle looks smooth |
| One on Wi-Fi, one on mobile data | The same. Note the delay on each |
| In a match, turn Wi-Fi off on one phone | It carries on within a few seconds |
| Lock one phone for 5 seconds, then unlock | It comes back into the match |
| Lock one phone for 15 seconds | That player loses. The other wins |
| Close the page on one phone | The other wins after about 10 seconds |

Then the other games the same way: stop the first window with Ctrl+C and start `live-puck-rush-play.ts`, `live-blockzone-play.ts`,
`live-cueball-play.ts` or `live-curlchamp-play.ts` instead. Tell Claude the delays and anything that felt wrong.

**13. Finish.** If all of it was right, leave it on: it costs nothing while nobody plays. Then say yes to the first feature
(`docs/live/decisions-dec30.md`).

## Turning it off

**Gently**, when a live game is being played. Matches already dealt are finished and no more are dealt:

```bash
bash scripts/live-server.sh drain
```

Ten minutes later, all the way off:

```bash
bash scripts/live-server.sh off
```

**At once:** Cloudflare → **joulz-live** → **Settings** → **Domains & Routes** → **⋯** on `joulz.uk/live/*` → **Delete**. No phone can reach
it. A live round being played ends without a result within a few minutes. Everything else in the app carries on. To come back, do step 6.

**The app's half** can stay as it is. To take it out too, turn the server off first, then ask Claude to undo step 8's pull request.

**Don't:**

- **Don't delete the `joulz-live` Worker.** It may take matches that aren't handed in yet with it, for good.
- **Don't use Cloudflare's Rollback button on it.** Cloudflare refuses to go back past a change to its storage. `off` is the way back.
- **Don't set a spending limit for Durable Objects** unless you want every live match to stop for the rest of the month when it is reached.

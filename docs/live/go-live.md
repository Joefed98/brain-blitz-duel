# Switching the live games server on

30 December 2026. For Joe, one step at a time. **The test copy first, joulz.uk only after that has gone well.** Each step says what is
**right**. If you see anything else, stop and send Claude a picture. You can stop after any step. **Turning it off is at the end.**

Nothing here needs your laptop or a sign-in to Cloudflare from a command line. You do the few things only you can do, in a browser. A Claude session
in your **Joulz deploy** environment does the rest: you send it the message in the box. It rehearses first, and changes something only after you
type the word it asks for.

**What this gives you.** The live server, tried on the real internet and ready for the first live game. On the test copy a friendly
room of two plays Rally live. **On joulz.uk no player sees anything new**: live Rally has a switch of its own there, and it stays off.

---

# Part 1: the test copy, https://test.joulz.uk

joulz.uk is not touched in this part.

**1. Have the test copy.** Do `docs/test-address.md`, "Set it up, once". When it asks which branch, use `claude/live-consolidation-dec30`: it has
both the live server and the test copy's own files.
**Right:** test.joulz.uk opens on your phone after you type your code. Its live server is already on.

**2. The plan.** Cloudflare → **Workers & Pages** → **Plans**.
**Right:** it says **Workers Paid** ($5 a month for the whole account).

**3. The billing alert.** Cloudflare → **Manage Account** → **Billing** → **Billable Usage** → **Create budget alert**. Name it `Live server`, set
**50** dollars, add your email, save.
**Right:** the alert is in the list. It only emails you. It stops nothing.

**4. Scripted players first.** Start a new session in **Joulz deploy** and send:

> On the branch claude/live-consolidation-dec30, follow docs/live/go-live.md, "For the Claude session", box A: rehearse on the TEST copy, two rounds.
> Tell me in plain English how many matches there were and how many were wrong. Change nothing and never print a key.

**Right:** 16 matches, 0 wrong. That is every live game, and rooms of 3, 8 and 16 players with a TV.

**5. Two phones.** On both, open **test.joulz.uk/test-live** and choose the same game. They are plain test pages, not finished screens. The number
at the top is the delay in milliseconds.

| Try | Right |
|---|---|
| Both on Wi-Fi, a whole match | The same score on both. The rival's paddle looks smooth |
| One on Wi-Fi, one on mobile data | The same. Note the delay on each |
| In a match, turn Wi-Fi off on one phone | It carries on within a few seconds |
| Lock one phone for 5 seconds, then unlock | It comes back into the match |
| Lock one phone for 15 seconds | That player loses. The other wins |
| Close the page on one phone | The other wins after about 10 seconds |

Do all six with **Rally**, then one whole match each of Puck Rush, Blockzone versus, Cue Ball and Curl Champ.

**6. A room with a TV.** Make a room on test.joulz.uk with two phones. Open **test.joulz.uk/tv** on a TV or a computer (type your code there too),
and type the room's TV code. Play three rounds.
**Right:** the TV changes at the same moment as the phones, not a second or two later. Then turn the TV's Wi-Fi off and on: it catches up by itself.

**7. A real live Rally round.** On two phones, make a friendly room on test.joulz.uk, choose **Retro** games and 10 rounds, and start. Rally may or may not
come up: if it doesn't, make another room.
**Right:** Rally's instructions say "First to five points". Both press Ready, both see one 3-2-1 on the court, and each sees themselves at the bottom.
The two results agree, each point is worth 40, and the room's standings count it. "Watch the replay" plays it.

| Try, in a live round | Right |
|---|---|
| Lock one phone for 5 seconds | The other says they have gone quiet, then that they're back |
| Lock one phone for 15 seconds | The other wins |
| A third player in the room | Rally is ordinary, as today |

**Then tell Claude** the delays and anything that felt wrong: the rival's paddle, the ball, the sound of a hit.

**Gone well means:** 0 wrong in step 4, all of step 5 right on Wi-Fi and mobile data, and steps 6 and 7 right. Only then go on.

---

# Part 2: joulz.uk

Don't do this on the same day as another deploy.

**8. Merge.** Tell Claude to get this pull request ready, then merge it. Merging puts nothing live. Then have `main` deployed to joulz.uk as you do
now, and see that it has settled. The app must have this code before the steps below.

**9. What the Cloudflare token may do.** Cloudflare → your picture → **Profile** → **API Tokens** → **⋯** beside the token that **Joulz deploy** uses →
**Edit**. It needs these rows:

| Row | For |
|---|---|
| **Account** · Workers Scripts · **Edit** | Putting up both live servers and the app, their secrets and their storage |
| **Account** · Account Settings · **Read** | Finding your account |
| **Zone** · Workers Routes · **Edit** | Leading `joulz.uk/live/*` to the live server, and taking that away |
| **Zone** · Zone · **Read** | Finding `joulz.uk` in your account |

Under **Account Resources** choose only your account. Under **Zone Resources** choose **Specific zone**, `joulz.uk`. Leave any other row that is there:
the app's own deploy may use it. It needs nothing for billing, DNS or members.
**Right:** the last two rows say `joulz.uk` only. Save. Editing a token keeps its value, so **Joulz deploy** needs no change.

*Good to know:* **Workers Scripts, Edit** covers every Worker in the account, joulz.uk's too. That is why each script here is told which copy it is for.

**10. How joulz.uk is connected.** **Workers & Pages** → **joulz** → **Settings** → **Domains & Routes**.
**Right:** `joulz.uk` is there as a **Custom domain**. If it says **Route**, stop: the live server couldn't reach the app.

**11. Put it up, switched off.** In a new session in **Joulz deploy**:

> On main, follow docs/live/go-live.md, "For the Claude session", box B. Dry run first, tell me in plain English what each step would change on
> joulz.uk, and stop. When I say JOULZ.UK, do it. Never print a key.

**Right:** it ends with `The live server is on the site`, and both kinds of match `off`. Play a game on joulz.uk: all as before.

**12. The app's half.** Send any Claude session:

> Do step 12 of docs/live/go-live.md: turn on LIVE_FIELD_ENABLED and LIVE_CROWD_ENABLED and change the four check lines in
> docs/live/decisions-dec30.md, part B. Nothing else. Draft PR.

This opens the app's address for finished matches. It deals nothing: live Rally's own switch, `LIVE_RALLY_ENABLED`, stays off. Merge it, and have `main` deployed as usual.

**13. Switch it on.** Always after step 12, never before:

> On main, follow docs/live/go-live.md, "For the Claude session", box C. When I say JOULZ.UK, do it. Never print a key.

**Right:** both kinds of match say `ON`, and then 8 matches, 0 wrong.

**14. A trial beside today's scoring, for a week.** The scripted players use made-up rooms, so nobody's results are touched: the app replays each match
with its own code, then puts it aside. On **five** days, at different times, send:

> On main, follow docs/live/go-live.md, "For the Claude session", box D: five rounds on joulz.uk. Tell me the total and how many were wrong.

After the last one, in Supabase → SQL Editor:

```sql
SELECT why, count(*) FROM public.live_quarantine GROUP BY why;
```

| Look at | Right |
|---|---|
| The five reports | 40 matches each, `0 wrong`. One wrong match stops the trial until it is explained |
| The question above | One row, `no such room`, with 200 or more: your rehearsals |
| **Billable Usage** in Cloudflare | Durable Objects at $0, or a few pence |
| Real rooms | Nothing changed for anybody |

**15. Finish.** Leave it on: it costs nothing while nobody plays. The first thing players get is the TV that updates at once, then Rally, in friendly
rooms only (`docs/live/decisions-dec30.md`). Each is its own pull request, tried on the test copy first; Rally's is one switch, `LIVE_RALLY_ENABLED`.

---

# Turning it off

**At once, joulz.uk, from your phone.** Cloudflare → **Workers & Pages** → **joulz-live** → **Settings** → **Domains & Routes** → **⋯** on
`joulz.uk/live/*` → **Delete**. No phone can reach it. A live round being played ends without a result within a few minutes. Everything else in the app
carries on, and TVs go back to asking every 2 seconds.

**Gently, joulz.uk**, when live games are being played:

> On main, follow docs/live/go-live.md, "For the Claude session", box E. When I say JOULZ.UK, do it.

Matches already dealt are finished and no more are dealt. **An hour later** ask for box F, which turns it all the way off. An hour, because a room's
rounds are all dealt when it starts, so a live round may still be to come.

**The test copy:** ask for box G. Or close test.joulz.uk altogether (`docs/test-address.md`, "To close it").

**The app's half** can stay. To take it out too, turn the server off first, then ask Claude to undo step 12's pull request.

**Don't:**

- **Don't delete the `joulz-live` Worker.** Matches that aren't handed in yet may go with it, for good.
- **Don't use Cloudflare's Rollback button on it.** Cloudflare refuses to go back past a change to its storage. Off is the way back.
- **Don't set a spending limit for Durable Objects.** When it is reached, every live match stops for the rest of the month.

---

# For the Claude session

`scripts/live-server.sh` takes the copy as its first word, `test` or `joulz.uk`, says `POINTED AT: …` each time, and refuses without it. It asks for the
copy's name before it changes anything: type it only after Joe has said so. Keys come from the environment. Never print, write down or commit one.
If a step doesn't say what is right, stop and report. First install as `docs/test-address.md` "For the Claude session" does.

**A. Rehearse on the test copy** (about 8 minutes):

```bash
bun scripts/test-address/setup.ts live-key
```

```bash
bash scripts/live-server.sh test look
```

```bash
bun scripts/live-rehearse.ts --at=https://test.joulz.uk --rounds=2
```

If it says a live line doesn't open from this machine, that is the cloud session's own network (its rules don't promise WebSockets, though one
opened when tried on 30 December). Report it, and don't work around it: Joe goes on with the phones, and the trial waits for an answer.

**B. joulz.uk, up and off.** Each with `--dry-run` at the end first. Then, after Joe's word, in this order: the live server, its secret, its route.

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk off
```

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk secret
```

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk route
```

```bash
bash scripts/live-server.sh joulz.uk look
```

- `secret` makes one value from the database's own secret key and gives it to `joulz-live` and `joulz`. Any session makes the same one, so it is stored
  nowhere. It needs `SUPABASE_ACCESS_TOKEN` to be allowed to read the project's API keys. If the database's secret key is ever changed, drain, turn off,
  and run `secret` again.
- "Cloudflare said no" names the row the token is missing (step 9).

**C. joulz.uk, on.** Only when step 12 is deployed:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk on
```

If it still says off, `look` again after five minutes. Then box D with one round.

**D. Rehearse on joulz.uk** (`--rounds=5` is about 20 minutes: run it in the background). On two of the trial's days run box C's command again while it
plays: the matches must carry on and agree.

```bash
bash scripts/live-server.sh joulz.uk key
```

```bash
bun scripts/live-rehearse.ts --at=https://joulz.uk --rounds=5
```

**E. joulz.uk, drain:**

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk drain
```

**F. joulz.uk, off**, an hour after E. `… unroute` instead of `… off` takes the address away at once.

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk off
```

**G. The test copy, off** (the next `deploy-test.sh` turns it on again):

```bash
echo test | bash scripts/live-server.sh test off
```

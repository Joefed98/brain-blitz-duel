# Switching live Rally on, for your rooms only

1 January 2027. For Joe. It goes on joulz.uk itself. There is no test address, and your laptop isn't needed.

**What you get.** Two of your phones in a friendly room of two **that you host** play Rally live. Nobody else sees any change: in everybody else's
rooms Rally is the ordinary game, as today. Ranked, tournaments and challenges are never live.

**To turn it all off at once:** the last part of this page.

---

## Your five steps

Do step 1 once. Don't start step 3 on the same day as another deploy.

### 1. An email if Cloudflare's bill grows

1. On your phone or any computer, sign in at **dash.cloudflare.com**.
2. Tap **Manage Account**.
3. Tap **Billing**.
4. Tap **Billable Usage**.
5. Tap **Create budget alert**.
6. Name it `Live server`. Type **50** dollars. Add your email. Save.

**Right:** the alert is in the list. It only emails you. It stops nothing.

### 2. Say yes to the merge

Send any Claude session:

> Get pull request 1041 ready and merge it into main. Deploy nothing.

**Right:** it says merged. Nothing has changed on joulz.uk.

### 3. Put it up, shut

Start a new session in **Joulz deploy** and send:

> On main, follow docs/live/go-live.md, "For the Claude session", box A. Tell me in plain English what will change on joulz.uk, then stop. When I say
> JOULZ.UK, do it. Never print a key.

Read what it says. Answer **JOULZ.UK**.

**Right:** it ends with *"5 matches, 0 wrong"* and *"Live rounds: shut, for everybody"*. Live Rally is there and nobody can reach it, not even you.

**If it says "Cloudflare said no"**, the key is missing a permission. Do "If the key is refused", below, and then tell it to carry on.

### 4. Let your rooms in

1. On phone 1, open **joulz.uk**. Make sure you are **signed in**, not a guest.
2. Make a friendly room. Leave it open.
3. Send the same session the room's code: **My room is ABCD. Do box B.**

**Right:** it says the name you use in that room, and then *"Live rounds: OPEN, for rooms one account hosts and no others"*.

### 5. Play

1. On both phones, close joulz.uk and open it again.
2. On phone 1, make a **new** friendly room. Choose **Retro** games and **10 rounds**.
3. Join it on phone 2. Any account will do, or a guest.
4. Wait 10 seconds in the lobby, then start.

Rally may not come up in the 10 rounds. If it doesn't, make another room.

**Right:** Rally's instructions say **"First to five points"**. That is the live one.

---

## What to look for

Everything below was tried by scripted players on one computer. None of it can be proved without real phones, a real network and Cloudflare itself.

| Try, in a live Rally | Right | Only your phones can show it, because |
|---|---|---|
| Both on Wi-Fi, a whole match | The same score on both. You are at the bottom on both. Your own hits flash and sound at once | No phone has run it: its speed, sound and touch are unknown |
| One on Wi-Fi, one on mobile data | The ball never jumps. The rival's paddle is smooth | Real delay comes in lumps. The tests used made-up delays |
| Turn Wi-Fi off on one phone | It carries on within a few seconds | Changing network can't be tried on one computer |
| Lock one phone for 5 seconds | The other says they've gone quiet, then that they're back | Each phone freezes a locked page in its own way |
| Lock one phone for 15 seconds | The other wins | The same |
| Add a third player to the room | Rally is the ordinary one | |
| Connect a TV, if you have one | The court, as you both play. Never the last round | A TV's browser is slow |

**Also unproved until it's up:** that Cloudflare runs the live server as this computer did, what it does to a match when it moves the match to another
of its machines or when a deploy lands in the middle of one, and the cost. It should be pennies for two phones.

**Tell Claude:** anything that felt late, jumped or went silent, which phone, and whether it was on Wi-Fi or mobile data.

**Ask a friend to play an ordinary room** the same day. They should notice nothing.

---

## Turning it off

One switch. From the next room that starts, everything is as it was before. A live match being played is finished. A live round still to come in a room
already started ends by itself in about 20 seconds, and nobody scores it.

**From your phone:**

1. Sign in at **supabase.com/dashboard** and tap the Joulz project.
2. Tap **Table Editor**.
3. Tap **live_door**. It has one row.
4. Change **open** from `TRUE` to `FALSE`. Save.

**Or** send a session in **Joulz deploy**: *"On main, run box C of docs/live/go-live.md. JOULZ.UK."*

**Right:** your next friendly room has the ordinary Rally. To open it again, set `open` back to `TRUE`.

**Don't:**

- **Don't delete the `joulz-live` Worker** in Cloudflare. Matches not handed in yet may go with it.
- **Don't use Cloudflare's Rollback button on it.** Cloudflare refuses to go back past a change to its storage.
- **Don't set a spending limit for Durable Objects.** When it's reached, every live match stops for the rest of the month.

---

## If the key is refused

1. In Cloudflare, tap your picture, then **Profile**, then **API Tokens**.
2. Tap **⋯** beside the key that **Joulz deploy** uses, then **Edit**.
3. Add any of these four rows that isn't there. Leave the others alone.
4. Save. The key's value stays the same, so nothing else needs changing.

| Row | For |
|---|---|
| **Account** · Workers Scripts · **Edit** | The live server and the app |
| **Account** · Account Settings · **Read** | Finding your account |
| **Zone** · Workers Routes · **Edit** | Leading `joulz.uk/live/*` to the live server |
| **Zone** · Zone · **Read** | Finding `joulz.uk` |

Under **Zone Resources** choose **Specific zone**, `joulz.uk`.

---

## Later: for everybody

Not now, and not by this page's switch. First a week of rehearsals with none wrong (box D, five rounds on each of five days, 125 matches), then a pull
request that turns the switches on in the repo and changes the four check lines in `decisions-dec30.md`, part B, which you have to approve.

---

# For the Claude session

- `scripts/live-server.sh` takes the copy as its first word and refuses without it. Here that is always `joulz.uk`. It asks for the copy's name before it
  changes anything: answer only after Joe has said so.
- Keys come from the environment. Never print, write down or commit one. If a step doesn't say what is right, stop and report.
- **`JOULZ_LIVE_HOSTS=1` belongs to every deploy of joulz.uk from now on.** It puts live Rally into the build, for the rooms the database lets in. The
  repo's switches stay off. A deploy without it is safe: live Rally is simply gone until the next deploy with it. `look` says which it is.
- **Live races are asked for by name**, beside it: `JOULZ_LIVE_RACES=hover,orbit` or `all` (`docs/live/races.md`). Without it no race is in the
  build. The build prints `[live-races]` and the races it has, and the live server has to be one that carries them (`/live/crowd/supported` names them).
  To rehearse them, add `--only=races` (or `hover`, `apex-16`, …) to the rehearsal below.

**A. Up, and shut.** First say what will change, with `--dry-run` at the end of the three `live-server.sh` lines that change something. Then, after Joe's
word, in this order.

The app, with live Rally in it. Its migrations add the table `live_door`, shut and empty. Deploy it as `docs/local-deploy.md` says, with this in front:

```bash
JOULZ_LIVE_HOSTS=1 bash scripts/deploy-local.sh <the secrets file>
```

The build must print `[live-hosts] live rounds are in this build`, and the switches it turned on. Then the live server, off, its secret and its address:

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

`look` must say the live server is on the site, both kinds of match `off`, and `The app's half: in this build`. If `joulz.uk` turns out to be joined to the
app by a Route and not as a Custom domain (Workers & Pages → joulz → Settings → Domains & Routes), stop and report: the live server couldn't reach the app.

Then on. Nobody is dealt a live round while the door is shut:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk on
```

Rehearse once (box D, about 5 minutes), and last:

```bash
bash scripts/live-server.sh joulz.uk who
```

- `secret` makes one value from the database's own secret key and gives it to `joulz-live` and `joulz`. Any session makes the same one, so it is stored
  nowhere. It needs `SUPABASE_ACCESS_TOKEN` to be allowed to read the project's API keys. If the database's secret key is ever changed: box C, then box E,
  then `secret` and `on` again.
- Cloudflare takes a few minutes to change over. If `on` still says off, `look` again after five.

**B. Let Joe's rooms in.** With the code of a room he has open:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk host ABCD
```

It prints the host's name in that room. If that isn't Joe, stop. It refuses a guest. Then:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk open
```

**C. The off switch:**

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk stop
```

It changes one row in the database and deploys nothing. It works from any checkout.

**D. Rehearse** with scripted players in made-up rooms, so nobody's results are touched (`--rounds=5` is about 20 minutes: run it in the background):

```bash
bash scripts/live-server.sh joulz.uk key
```

```bash
bun scripts/live-rehearse.ts --at=https://joulz.uk --rounds=1 --only=rally,puck-rush,blockzone,cue-ball,curl-champ
```

Keep `--only`: the whole-room matches have nowhere to be handed in, because that half of the app is off. The app replays each match, then puts it aside in `live_quarantine` as `no such room`. If it says a live line doesn't open from this machine, that is the
cloud session's own network. Report it, and don't work around it: Joe's phones are then the first to try it.

**E. Take the live server itself off.** Not needed to turn live games off. An hour after box C:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk off
```

`… unroute` instead of `… off` takes its address away at once.

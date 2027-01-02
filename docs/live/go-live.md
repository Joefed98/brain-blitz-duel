# Switching the live games on, for your rooms only

2 January 2027. For Joe. It goes on joulz.uk itself. There is no test address, and your laptop isn't needed.

**What you get, in rooms that you host and nowhere else:**

- **Eleven games for two**, both of you in one match: Rally, Puck Rush, Cue Ball, Curl Champ, Blockzone, The Storm, The Divide, Circuit Duel, Common Ground, Trio and Word Thief.
- **Eight races** for the whole room, 2 to 16: Hover, Downhill, Vertigo, Swerve, Slipstream, Apex, Moon Climb and Orbit.
- **Common Ground and Trio at one table**, 3 to 16.
- **Fifteen party games on the TV**, 3 to 16, in a Party or a Mixed room. Bluff and Decoys are the two newest.
- **Connect a TV** with a code or a QR, **the TV show** round every room, and **watching** a friend's match.

Nobody else sees any change. Tournaments and challenges are never live. Live Ranked is ready too, and is a separate step for another day.

**To turn it all off at once:** [the last part of your pages](#turning-it-off).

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

**Wait until the Merge Captain says the batch is complete and has the live games (pull request 1041) in it.** Then send the Merge Captain:

> Is everything from pull request 1041 in the batch, and has the full suite passed? If yes to both, get pull request 1038 ready and merge it into main. Deploy nothing.

The batch is what goes to main, with everything above in it. Don't merge 1041 by itself: it holds an older copy of the batch. **Right:** it says merged.
Nothing has changed on joulz.uk.

### 3. Put it up, shut

Start a new session in **Joulz deploy** and send:

> On main, follow docs/live/go-live.md, "For the Claude session", box A. Tell me in plain English what will change on joulz.uk, then stop. When I say
> JOULZ.UK, do it. Never print a key.

Read what it says. Answer **JOULZ.UK**.

**Right:** it ends with *"0 wrong"* and *"Live rounds: shut, for everybody"*. It is all there and nobody can reach it, not even you.

**If it says "Cloudflare said no"**, the key is missing a permission. Do "If the key is refused", below, and then tell it to carry on.

### 4. Let your rooms in

1. On phone 1, open **joulz.uk**. Make sure you are **signed in**, not a guest.
2. Make a friendly room. Leave it open.
3. Send the same session the room's code: **My room is ABCD. Do box B.**

**Right:** it says the name you use in that room, and then *"Live rounds: OPEN, for rooms one account hosts and no others"*.

### 5. Play

Close joulz.uk on every phone and open it again first. Always make the room on **phone 1**, and wait 10 seconds in the lobby before you start. Anybody can
join, with any account or as a guest.

**First: two phones.** Create a room, choose **Classic**, 10 rounds, and **one** kind of game:

| Choose | Live games it can bring, and what their instructions say |
|---|---|
| **Sports** | Puck Rush "First to five goals." · Cue Ball "Pot any four of yours, then the black." · Curl Champ "Have the stones nearest the middle." · Downhill · Slipstream · Apex |
| **Retro** | Rally "First to five points." · Blockzone "Clear rows together to send rows to your rival." · Hover |
| **Action** | Vertigo · Swerve · Moon Climb · Orbit |
| **Word** | Word Thief "First to 24 points, or the most in 90 seconds." |
| **Attention** | Common Ground "First to 20 points, or the most in 60 seconds." |
| **Pattern** | Trio "First to 10 points, or the most in 90 seconds." |
| Any of these, with the **Joulz final round** on | The Storm, The Divide or Circuit Duel. They only ever come **last** |

A race says "First over the line", "First down the mountain" or the like. Games are drawn by chance, so one may not come up. Make another room if it doesn't.

**Then: a TV.** On the TV's browser, open **joulz.uk/tv?new=1**. In the room on phone 1, tap **⋯**, then **Connect a TV**, and point the phone at the code. **Right:** the
TV shows your room, and the show runs round every round.

**Then: three phones or more, and the TV.** A third phone can be a friend's, or a browser on a computer. Make a new room, choose **Party**, connect the TV, and start. **Right:** every round
is played on the TV, and the phones are the controllers. **Mixed** does it every second round.

---

## What to look for

Everything below was tried by scripted players on one computer. None of it can be proved without real phones, a real TV, a real network and Cloudflare itself.

| Try | Right | Only you can show it, because |
|---|---|---|
| Two phones on Wi-Fi, a whole match | The same score on both. Your own hits flash and sound at once | No phone has run it: its speed, sound and touch are unknown |
| One on Wi-Fi, one on mobile data | Nothing jumps. The rival is smooth | Real delay comes in lumps. The tests used made-up delays |
| Turn Wi-Fi off on one phone | It carries on within a few seconds | Changing network can't be tried on one computer |
| Lock one phone for 5 seconds, then for 15 | 5: they've gone quiet, then they're back. 15: the other one wins. In a race, theirs runs on with its hands off | Each phone freezes a locked page in its own way |
| A third player in a Classic room | The games for two are the ordinary ones. Races, Common Ground and Trio are live for all three | |
| The TV, in every kind of round | It is smooth, it never shows a score early, and the last round stays dark until the winner | A TV's browser is slow |
| A party game | Your figure moves as your thumb does, about a quarter of a second later | The TV adds its own delay, and nobody has felt it |
| Turn the TV off in a party round, and on again | The round goes on without it, and it comes back to where the room is. In Decoys you can't see yourself until it does | |

**Game by game:**

| Game | Look for |
|---|---|
| **Puck Rush** | Your stick stays under your thumb. The puck leaves it at once when you strike. Theirs doesn't jump |
| **Cue Ball** | You see their cue move while they aim. Every ball stops in the same place on both phones |
| **Curl Champ** | Their aim is a red ring. The frost is in the same place for both of your stones |
| **Blockzone** | Clear two rows together: the other phone's walls light within a moment, and the rows land about three seconds later |
| **The Storm** | Take gold before lightning reaches it: the other phone is warned, then strikes come in your colour |
| **The Divide, Circuit Duel** | You see their line or their turns as they make them. When you both go for one place, both phones agree who had it |
| **Common Ground, Trio, Word Thief** | When you both go for one thing, one phone has it and the other says it was just missed |
| **The races** | The others are see-through and smooth, and nobody can touch you. Your place and the gaps match on every phone |
| **The party games** | A stranger on the sofa understands each one from its one line |
| **Bluff** | Your dice are on your phone and nowhere else: not on the TV, not on anybody's phone, until the cups come off |
| **Decoys** | You find yourself by watching the TV while you steer. Nobody's phone says which Captain they are. Needs the TV in sight |

**Also unproved until it's up:** that Cloudflare runs the live server as this computer did, what it does to a match when it moves it to another of its machines or a
deploy lands in the middle of one, and the cost. It should be pennies for a few phones.

**Tell Claude:** anything that felt late, jumped or went silent, which game and which phone, and whether it was on Wi-Fi or mobile data.

**Ask a friend to host an ordinary room** the same day. They should notice nothing.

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

**Right:** your next room has the ordinary games and the ordinary TV, and asks for no kind of room. To open it again, set `open` back to `TRUE`.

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

## Later

**Live Ranked**, for you and one friend: Rally only, and it does count for your ratings. Ask a session in **Joulz deploy**: *"Do box F of docs/live/go-live.md."*
It needs a deploy of its own, so leave it until friendly rooms have gone well.

**For everybody:** not now, and not by this page's switch. First a week of rehearsals with none wrong (box D, five rounds on each of five days), then a pull
request that turns the switches on in the repo and changes the four check lines in `decisions-dec30.md`, part B, which you have to approve.

---

# For the Claude session

- `scripts/live-server.sh` takes the copy as its first word and refuses without it. Here that is always `joulz.uk`. It asks for the copy's name before it
  changes anything: answer only after Joe has said so.
- Keys come from the environment. Never print, write down or commit one. If a step doesn't say what is right, stop and report.
- **`JOULZ_LIVE_HOSTS=1` belongs to every deploy of joulz.uk from now on.** It puts everything on this page into the build (`vite.config.ts`, `FOR_HOSTS`): the
  games for two, the races, the tables, the party games, the kinds of room, Connect a TV, watching and the TV show, for the rooms the database lets in. The repo's
  switches stay off. Ranked isn't in it (box F). A deploy without it is safe: the live games are simply gone until the next deploy with it. `look` says which it is.

**A. Up, and shut.** First say what will change, with `--dry-run` at the end of the three `live-server.sh` lines that change something. Then, after Joe's
word, in this order.

The app, with the live games in it. Its migrations add `live_door` and the room features' rows, all shut. Deploy it as `docs/local-deploy.md` says, with this in front:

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

Then on, with the TV's channel. Nobody is dealt a live round while the door is shut:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk on show
```

Rehearse once (box D, both lines, one after the other), and last:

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

And the kinds of room, Connect a TV and watching, for the same rooms:

```bash
echo joulz.uk | bash scripts/room-features.sh open all
```

**C. The off switch:**

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk stop
```

It changes one row in the database and deploys nothing. It works from any checkout. It shuts everything on this page, the room features and the TV show too.

**D. Rehearse** with scripted players in made-up rooms, so nobody's results are touched (`--rounds=5` is about 25 minutes: run it in the background):

```bash
bash scripts/live-server.sh joulz.uk key
```

```bash
bun scripts/live-rehearse.ts --at=https://joulz.uk --rounds=1 --only=rally,puck-rush,blockzone,cue-ball,curl-champ,storm,divide,circuit,common,trio,thief
```

```bash
bun scripts/live-rehearse.ts --at=https://joulz.uk --rounds=1 --only=trio-room-8,races
```

The app replays each match, then puts it aside in `live_quarantine` as `no such room`. If it says a live line doesn't open from this machine, that is the
cloud session's own network. Report it, and don't work around it: Joe's phones are then the first to try it.

**E. Take the live server itself off.** Not needed to turn live games off. An hour after box C:

```bash
echo joulz.uk | bash scripts/live-server.sh joulz.uk off
```

`… unroute` instead of `… off` takes its address away at once.

**F. Live Ranked**, only when Joe asks for it, and with his friend's username. The whole of it is in `docs/rated/live-ranked.md`. Deploy with
`JOULZ_LIVE_RANKED=1` beside `JOULZ_LIVE_HOSTS=1`, then:

```bash
bun scripts/live-ranked.ts let <username>
```

once for each of the two, and

```bash
bun scripts/live-ranked.ts open
```

Its own off switch is `bun scripts/live-ranked.ts stop`. Box C stops it too, but leaves a ranked match being played with a live round nobody scores, so stop Ranked first.

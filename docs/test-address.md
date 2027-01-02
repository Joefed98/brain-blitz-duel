# The test address: https://test.joulz.uk

**Dropped by Joe on 1 January 2027: it isn't being set up, and nothing depends on it.** Live games go on joulz.uk itself (`docs/live/go-live.md`). The page and
its scripts are kept in case a private copy is ever wanted.

30 December 2026. A private second copy of Joulz. Any branch can be put on it, so you can play a batch on your phone before it goes to
joulz.uk. It has its own Workers and its own database: nothing done there reaches joulz.uk's players, rooms, ratings or stored rounds.

## What it is, and what it costs

| Piece | Name | Extra a month |
|---|---|---|
| The app | Cloudflare Worker `joulz-test`, at test.joulz.uk | $0. Workers Paid ($5) is for the whole Cloudflare account, and you have it |
| The live server, switched **on** | Cloudflare Worker `joulz-live-test`. No address of its own: test.joulz.uk/live/ leads to it | $0 for a few phones |
| The database | Supabase project `joulz-test`, in a free organisation | $0. As an extra project in a paid organisation it would be $10 |
| The lock | A code you choose, typed once on each phone | $0 |

The free database holds 500 MB, and may go to sleep after a quiet week (the deploy says so, and one button wakes it).

**Different from joulz.uk on purpose:** Ranked is open to everybody, guests too, and the live server's switches are on. Meteor's
intro has a Flat / Drum switch, to play both boards (`docs/arcade-standard/snake.md`). Everything else is as the
branch has it. Notifications don't arrive.

**Live games:** a friendly room of two plays **Rally live** here, on the real live server, when both phones and the server can; otherwise it's an
ordinary Rally. No other live game has its finished screens yet, and Ranked deals none. The plain two-player pages at **test.joulz.uk/test-live** have
Rally, Puck Rush, Blockzone versus, Cue Ball and Curl Champ. All of it needs a branch with `claude/live-consolidation-dec30` in it.

## Set it up, once (about 20 minutes)

Never paste a key, a token or a password into a chat. They go only in the boxes named here.

### Part 1: the database

1. On your computer, open **supabase.com/dashboard** and sign in.
2. Click the organisation's name at the top left, then **New organization**.
3. Name it `Joulz test`. Choose the **Free** plan. Click **Create organization**.
4. Click **New project**.
5. Name it `joulz-test`. The name must have `test` in it.
6. Under the database password, click **Generate a password**. You don't need to keep it.
7. For the region, choose **London** (West Europe).
8. Leave everything else as it is. Click **Create new project**, and wait until it says it is ready.
9. Open **Project Settings** (the cog), then **General**. Find **Project ID**: 20 small letters. Leave this tab open.

### Part 2: a key that opens only that database

1. In a new tab, open **supabase.com/dashboard/account/tokens**.
2. Click **Generate new token**.
3. Name it `Joulz test deploy`.
4. Where it asks what the token can reach, choose **only** the project `joulz-test`. Never tick `joulz`.
5. For its permissions, allow **everything** it offers for that project, reading and writing.
6. Create it, and leave the page open. It is shown only once. The next part puts it in its place.

If you pick the wrong project by mistake, nothing bad happens: the deploy tries the key on the live database first, and refuses it if it opens.

### Part 3: choose the code for the door

Think of three or four words, at least 12 letters in all. Anybody with this code can open the test address. Don't use a password you use elsewhere.

### Part 4: put them in "Joulz deploy"

1. Open Claude Code, and open the menu of cloud environments (the environment's name, by the box where you start a session).
2. Beside **Joulz deploy**, open **Edit** (the cog).
3. Find **Environment variables**. The live ones are there already. Don't change them.
4. On a new line, type `TEST_SUPABASE_PROJECT_REF=` and, straight after it, paste the Project ID from part 1.
5. On a new line, type `TEST_SUPABASE_ACCESS_TOKEN=` and paste the token from part 2.
6. On a new line, type `TEST_DOOR_CODE=` and type your code from part 3.
7. Check there are no quotes round them and no spaces at the ends. Save.

### Part 5: the first deploy

1. Start a **new** session in **Joulz deploy**. One that is already open can't see the new lines.
2. Send it the message under "Each time" below.
3. It ends with "the test address isn't right yet". **The first time, that is expected:** the copy is up, and has no address yet.

### Part 6: give it its address

1. Open **dash.cloudflare.com**, then **Workers & Pages**.
2. Click **joulz-test**. Check the name: not `joulz`.
3. Click **Settings**, then find **Domains & Routes**.
4. Click **Add**, then **Custom domain**.
5. Type `test.joulz.uk`. Click **Add domain**.
6. Wait about five minutes.
7. In the session, say: `The address is added. Look again.`

This adds one new name beside joulz.uk. It changes nothing about joulz.uk itself.

### Part 7: your phones

1. On each phone, open **test.joulz.uk** and type your code. It is remembered for a year.
2. To keep it apart from the real one, add it to your home screen: its icon is called **Joulz test**. It may ask for the code once more.

## Each time

Start a new session in **Joulz deploy** and send this, with the branch's name in it:

> Put the branch claude/batch-dec30 on the test address, following docs/test-address.md. Rehearse first, tell me in plain English what it would
> do, and stop. When I say TEST, deploy it. Never touch joulz.uk, and never print a key.

**Right:** the last line is `The TEST address, https://test.joulz.uk, now runs …. joulz.uk was not touched.`

The branch must have the test address's own files in it. Until they are on `main`, that means `claude/test-address-dec30` merged into it.

## Playing on two phones

| To play | Do this |
|---|---|
| A room | As on joulz.uk: one phone makes the room, the other types its code or opens its link |
| Ranked | Open Ranked on both phones and look for a match on both at the same time. Only your phones are there, so they find each other |
| A live game | Open **test.joulz.uk/test-live** on both, choose the same game on both. The first waits for the second. Tap to play again |

Play as a guest. The test database sends at most two sign-in emails an hour, and only to your own Supabase address.

## If something is wrong

| You see | Do this |
|---|---|
| "press Restore" | Open the `joulz-test` project in Supabase, press **Restore**, wait, and deploy again |
| "can reach the live database" | The token is too wide. Make another as in part 2 and put it in place of the old one |
| "This page is closed" on the phone | There is no code on the test copy. Check part 4, then deploy again |
| Somebody has the code | Change `TEST_DOOR_CODE` in part 4 and deploy again. Every phone must then type the new one |
| It stays on the code page | Type it again: capitals and spaces count |

**To close it:** Cloudflare → **joulz-test** → **Settings** → **Domains & Routes** → **⋯** beside `test.joulz.uk` → **Delete**. joulz.uk carries on.

## For the Claude session

```bash
npm install -g bun@1.4.2 --prefix ~/.bun142
```

```bash
export PATH=~/.bun142/bin:$PATH && git fetch origin <branch> && git checkout --detach FETCH_HEAD
```

```bash
bash scripts/deploy-test.sh --rehearse
```

Then stop, and report. Only after Joe writes TEST:

```bash
echo TEST | bash scripts/deploy-test.sh
```

- **It refuses, before changing anything, unless** joulz.uk itself says it uses another database, the test token is turned away by that database,
  and the test project has `test` in its name. The Workers' names and the address are written in the script and can't be given to it.
- **Never** set `JOULZ_TEST_BUILD` by hand or in the environment: it makes a build for the test address. Only `deploy-test.sh` sets it.
- **To look again** without deploying: `bun scripts/test-address/setup.ts look`.
- **The live server's rehearsal** with scripted players and a room of 16: `bun scripts/test-address/setup.ts live-key`, then
  `bun scripts/live-rehearse.ts --at=https://test.joulz.uk`. To switch the test live server alone: `bash scripts/live-server.sh test …`
  (`docs/live/go-live.md`). Its first word is always the copy: never `joulz.uk` here.
- **The database keeps** the migrations of every branch that was put on it. The deploy names the ones the current branch doesn't have. If a branch
  changes a migration that is there already, it is not run again: tell Joe, who can delete the project and make a new one (parts 1, 2 and 4).

How it is made:

| Piece | Where |
|---|---|
| Its address, its Workers' names and the switches it turns on | `scripts/test-address/config.ts` |
| The build: `APP_URL` and the switches changed on their way in, the files in the repo never | `scripts/test-address/plugin.ts` |
| The door, and the two-phone pages | `workers/test-door/`, put in front of a build by `scripts/test-address/door.ts` |
| The guard, keys, migrations, sign-in settings and the last look | `scripts/test-address/setup.ts` |
| The deploy | `scripts/deploy-test.sh` |
| The check | `scripts/test-address-check.ts` |

`/live/*` and `/api/live/*` are open without the code. The first refuses anybody without a ticket the app signed, the second any call the live
server didn't sign.

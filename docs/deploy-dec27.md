# Deploying the big December batch (27 Dec 2026)

For Joe. Work from the top down. Everything you need is on this page.

**In short**

- The batch is [pull request 813](https://github.com/joefed98/brain-blitz-duel/pull/813). Its final code is commit `f98f11298`. The only commit after that is this page.
- What changed since the full suite ran (`6cc679d0f`): Tenfall's tiles can't break on a very narrow board, the "Dealing six rounds" message takes the taps so they don't reach the lobby behind it, a soft shade makes its words easier to read, and one check line. No rule or score changed.
- Live now is build `591e720f81`. **That is the version to go back to.**
- It carries **41 database migrations**.
- 119 games are playable after it: the 107 from before, which all differ from live, and 12 new ones in Practice only. Slider and Flash are retired.
- The beta is now for **18 and over**, everywhere. If a friend is younger, talk to them first.
- Merging puts nothing live. Only the deploy command does.
- Old and new versions don't mix. The steps marked **Check** keep them apart. Don't skip one.

**Contents:** [Part 1: the commands](#part-1-the-commands-in-order) · [Part 2: the migrations](#part-2-the-migrations-in-order) · [Part 3: the switches](#part-3-the-switches) · [Part 4: if something fails](#part-4-if-something-fails-part-way) · [Part 5: going back](#part-5-going-back-to-the-last-version) · [Part 6: the phone checklist](#part-6-the-phone-checklist)

---

# Part 1: the commands, in order

Use the **Ubuntu** window, not PowerShell. Paste one box at a time. If you open a new window part way, paste `cd ~/joulz` first.

## Before you start

- Keep the laptop plugged in and awake. Windows: Settings → System → Power → Screen and sleep → Never.
- Make sure Lovable is not editing. It stays closed until you have finished.
- Don't let anything else be merged into the batch. New code means the checks and the build check have to be done again.

## Step 1: the full suite (done, nothing to run)

The full suite ran in the cloud on 28 December, in place of your laptop.

- **Commit:** `6cc679d0f`.
- **Result:** 436 checks. 390 passed first time and 4 more passed when run again. 42 did not pass.
- **Report:** [docs/full-suite-dec28.md](https://github.com/joefed98/brain-blitz-duel/blob/claude/full-suite-cloud-dec28/docs/full-suite-dec28.md) on the branch `claude/full-suite-cloud-dec28`.

18 of those 42 had new causes, and so did a Tenfall fault inside a 19th. All of that is fixed. The merge captain ran the affected checks again, each by itself:

| Check | Run again on | Result |
| --- | --- | --- |
| `theme-check` parts 21, 50, 92, 93, 94, 95 | `f98f11298` | pass |
| `design-lint`, `room-moments`, the type check | `f98f11298` | pass |
| `theme-check` parts 7, 8, 44, 45, 46, 47, 48, 49, 51 | `d2c3c9509` | pass |
| `no-wrap` parts 32, 33, 85, 89, 103, 104 | `d2c3c9509` | pass |
| `arcade-play` part 4 | `d2c3c9509` | Tenfall passes. Minefield fails, as it does on `main` today |
| `tendrop`, `tendrop-agreed`, `tendrop-depth`, `replay`, `standard-legacy` | `d2c3c9509` | pass |

`d2c3c9509` is one commit before the final code. The only difference is the soft shade behind "Dealing six rounds".

**Expected to fail: 24 parts of 16 checks.** All 24 failed in the cloud run, and each has a known reason, in pull request 813 or in the report.

- **The test machine's memory:** `account-flow`, `chat-report`
- **Speed, on a machine with no graphics chip:** `arcade-lowend` (Tilt)
- **Fit on the screen:** `answer-board-size`, `arcade-play` (part 3 Fission, part 4 Minefield), `arena-world` (parts 1, 2, 4, 6 and 7), `bottom-clearance` (part 8, Swapword), `fission-repeat`, `no-wrap` (parts 9, 60, 61 and 64)
- **Old pictures or old words:** `beat-hold-browser`, `celebrations`, `pattern-redesign-gravity-browser` (Topsy-Turvy's old 3D board), `reveal-beat` (Box Six)
- **Games:** `number-demos` (part 2, Kakuro), `pattern-overhaul-iceslide-levels` (Skid)
- **Comes and goes:** `countdown-preview` (part 1)

**Failed once, then passed alone:** `arcade-play-desktop` (part 2, Vertigo), `arcade-fill` (part 3, Slipstream), `strip-fit` (parts 1 and 2).

**Failed in earlier runs, passed in the cloud run:** `app-shell`, `three-switch`, `three-tilt-browser`, `arcade-device-bottom`, `no-clock-ui`, `offline-practice`, `card-art-fit`.

**The fast checks** are not part of the suite. Claude ran all 1,061 on this batch, most of them a few commits before the final code. Nine are expected to fail: `captain-joulz` (the cape), `cards-levels-order` (Summit), `deal-identity` (part 4), `depth-topup` (part 1), `logic-1-steps`, `practice-challenges`, `room-settings`, `round-engine-parity` and `score-row-other`. `ranked-fairness` failed once in six runs.

**Check by playing after the deploy:** how smoothly **Vertigo**, **Racing** (called Apex in the app), **Stampede** and **Tilt** draw. No test machine could settle that. The list is in Part 6.

## Step 2: merge

On GitHub, open [pull request 813](https://github.com/joefed98/brain-blitz-duel/pull/813).

1. Look at the last two commits. The newest is this page. The one before it is `f98f11298`. If there is any other, stop and ask Claude.
2. Press **Ready for review**.
3. GitHub shows its own checks in red. They fail within seconds because Actions is locked for billing. The cloud suite, the captain's runs and Claude's fast checks stand in for them.
4. Tick **Merge without waiting for requirements to be met**. The words may differ a little. You are offered it because the repository is yours.
5. Open the arrow beside the green button. Choose **Create a merge commit**. Never "Squash" and never "Rebase".
6. Press it, then confirm.

Get the merged `main`.

```bash
cd ~/joulz && git checkout main && git pull --ff-only
```

Prove that `main` is the final code plus this page, and nothing else.

```bash
git diff --stat f98f11298 HEAD
```

- **Right:** one file, `docs/deploy-dec27.md`, and the line `1 file changed`.
- If it lists any other file, stop and ask Claude.

## Step 3: rehearse

This does everything except the two live steps. It takes about 3 to 5 minutes.

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env --rehearse
```

Look for three things.

- `Would apply 41:` and then the names, in the order in Part 2. If the number isn't 41, stop and ask Claude.
- No line that says `Refused`.
- `Total Upload` under `65536 KiB`. It was about 37,600 here. Ignore the gzip figure and the line that says `10 MB gzip`: that was Cloudflare's old limit, and today only the full size counts.
- The end: `Rehearsal passed for … Nothing was applied to the database and nothing was deployed.`

## Step 4: the build check

Your laptop sometimes misreads a file. A bad read can go into a build with no error. This builds the app twice, from two new copies, and compares them. A misread would have to happen twice in exactly the same way to get past it.

It changes nothing live. It took 3 to 4 minutes here. Allow 10 on the laptop, and 6 GB of free space.

**Make the compare command.** This only writes a small file.

```bash
rm -rf ~/joulz-check && git -C ~/joulz worktree prune && mkdir -p ~/joulz-check && cat > ~/joulz-check/compare.mjs <<'END'
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
const ASSET = /"\/[^"]+":\{[^{}]*\}/g;
function clean(path, bytes) {
  if (path === "nitro.json") return bytes.toString("utf8").replace(/"date": "[^"]*"/, "");
  if (path !== "server/index.mjs") return bytes;
  const text = bytes.toString("utf8").replace(/mtime:`[^`]*`/g, "");
  return text.replace(ASSET, "") + (text.match(ASSET) ?? []).sort().join("\n");
}
function read(dir) {
  const files = new Map();
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = join(e.parentPath, e.name), path = relative(dir, full);
    files.set(path, createHash("sha256").update(clean(path, readFileSync(full))).digest("hex"));
  }
  if (files.size < 1000) throw new Error(`only ${files.size} files in ${dir}`);
  return files;
}
const list = [];
try {
  const [a, b] = process.argv.slice(2).map(read);
  for (const f of new Set([...a.keys(), ...b.keys()])) if (a.get(f) !== b.get(f)) list.push(f);
} catch (e) { list.push(String(e)); }
writeFileSync(join(homedir(), "joulz-check/different.txt"), list.join("\n") + "\n");
console.log(list.length ? "different" : "same");
END
```

**Build twice.** Wait for `ready to compare`.

```bash
(
cd ~/joulz || exit
echo "$(git rev-parse --short=10 HEAD)-$(node -p 'Date.now().toString(36)')" > ~/joulz-check/stamp
value() { sed -n "s/^$1=//p" ~/.joulz/deploy.env | tr -d '\r'; }
export DUELZ_BUILD_ID="$(cat ~/joulz-check/stamp)"
export VITE_SUPABASE_URL="$(value SUPABASE_URL)" VITE_SUPABASE_PUBLISHABLE_KEY="$(value SUPABASE_PUBLISHABLE_KEY)" VITE_SUPABASE_PROJECT_ID="$(value SUPABASE_PROJECT_REF)"
for n in 1 2; do
  git worktree add -q --force --detach ~/joulz-check/code HEAD && cd ~/joulz-check/code &&
  sed -i -E 's#https://europe-west[0-9]+-npm\.pkg\.dev/lovable-core-prod/[^/]+/#https://registry.npmjs.org/#g' bun.lock &&
  BUN_INSTALL_CACHE_DIR=~/joulz-check/packages bun install --frozen-lockfile > ~/joulz-check/log-$n.txt 2>&1 && git checkout -q bun.lock &&
  bun run build >> ~/joulz-check/log-$n.txt 2>&1 && mv .output ~/joulz-check/build-$n && echo "build $n finished" || echo "build $n did not finish"
  cd ~/joulz && git worktree remove --force ~/joulz-check/code; rm -rf ~/joulz-check/packages
done
git worktree add -q --force --detach ~/joulz-check/code HEAD && echo "ready to compare"
)
```

**Compare them.**

```bash
node ~/joulz-check/compare.mjs ~/joulz-check/build-1 ~/joulz-check/build-2
```

| It prints | Do this |
| --- | --- |
| `same` | Go to step 5. |
| `different` | **Stop. Don't build again.** See [If the laptop can't build](#if-the-laptop-cant-build). |

A build that did not finish also gives `different`.

**What it leaves out.** Two good builds always differ in three small things. Everything else is compared, byte for byte.

- The time of the build, written in `nitro.json`. That file is not sent to Cloudflare.
- The time each file was copied, written in the server's list of files (`server/index.mjs`).
- The order of that list. It changes from one build to the next. Each line in it is still compared.

## Step 5: three checks just before you deploy

Do these in one go, right before step 6. The three questions to the database only look. They change nothing. For the database ones: Supabase → the London project → SQL Editor → paste → Run.

### Check A: the live games server is not on the public site

This is the separate Worker called `joulz-live`. It should never have been deployed. If it were on the public site, one of its doors would be open even with every live switch off.

1. Cloudflare → **Workers & Pages**. **Right:** there is no `joulz-live` in the list. Go to 3.
2. If it is there: open it → **Settings** → **Domains & Routes**. **Right:** no route and no domain, and `workers.dev` and Preview URLs are off.
3. Cloudflare → the **joulz.uk** domain → **Workers Routes**. **Right:** no row names `joulz-live`, and no row starts with `joulz.uk/live`.

Then ask the site itself:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://joulz.uk/live/health
```

**Right:** `404`. That was the answer on 27 December.

**Wrong** (a route is there, or it prints `200`): don't deploy yet. Remove that one route: **⋯** on its row → Delete. Turn `workers.dev` off if it is on. Leave the Worker itself alone, and leave every route that points to `joulz`. Wait a minute and ask the site again. If it still isn't `404`, stop and send Claude a picture of the page.

### Check B: the retired games list, before the migrations

Two migrations stop if a game they don't expect is on the retired list. This looks first. It changes nothing.

```sql
SELECT cardinality(retired) AS retired_games,
       star_total,
       ARRAY(SELECT unnest(retired) EXCEPT SELECT unnest(ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall'])) AS unexpected
  FROM public.game_retirement;
```

**Right:** one row: `22`, `327`, and `unexpected` empty (`{}` or `[]`).

| Wrong answer | Do this |
| --- | --- |
| `unexpected` has a name in it | **Don't deploy.** The migrations would stop part way. Send Claude the row. Don't edit the list. |
| `unexpected` is empty, but a number is different | Safe to go on. The migrations write the right list. Send Claude the row afterwards. |
| `unexpected` is only `wordslide`, with `24`, and `321` or `357` | Right too, but only on a second try, after a deploy that stopped part way. `wordslide` is Slider. Go on. |
| No row, or an error | **Don't deploy.** Send Claude what it says. |

### Check C: nobody is playing

A phone in the middle of a game when the version changes can lose that game. An old phone in a new Ranked match may never see Ready. Tell your friends first. You can send them this:

> Joulz is updating. Please finish your game, stop any Ranked search and close the app. I'll say when it's back. Then open it, refresh once, and only then play.

Then look:

```sql
SELECT (SELECT count(*) FROM public.duels WHERE status IN ('waiting', 'countdown', 'in_progress') AND disbanded_at IS NULL AND coalesce(phase_started_at, created_at) > now() - interval '30 minutes') AS rooms,
       (SELECT count(*) FROM public.mm_queue WHERE match_id IS NULL) AS ranked_searches,
       (SELECT count(*) FROM public.mm_matches WHERE kind = 'live' AND status IN ('playing', 'settling')) AS ranked_matches;
```

**Right:** `0`, `0`, `0`.

| Wrong answer | Do this |
| --- | --- |
| `rooms` is not 0 | Wait for the game to end and look again. An empty room drops off after 30 minutes. |
| `ranked_searches` is not 0 | Someone is searching, or closed the app during a search. Ask them to press Cancel. If nobody is searching, it is a leftover. Go on, but be strict about step 8: the update makes a leftover look fresh for ten seconds. |
| `ranked_matches` is not 0 | Someone may be in a match. Wait. If everyone says they have stopped and it hasn't changed in 30 minutes, it is a stuck one. Go on. |

**From now until step 8, nobody plays Ranked. That includes you.** Ranked has no off switch that works without a deploy, so this is a promise between the few of you who have it.

## Step 6: deploy

The deploy makes a build of its own. So it runs in the build check's folder, and you compare that build too before anything goes live.

```bash
(cd ~/joulz-check/code && DUELZ_BUILD_ID="$(cat ~/joulz-check/stamp)" bash scripts/deploy-local.sh ~/.joulz/deploy.env)
```

It lists the migrations again and stops at `Type DEPLOY to continue:`. **Leave it there.** Nothing has changed yet. Open a second Ubuntu window and paste this:

```bash
node ~/joulz-check/compare.mjs ~/joulz-check/build-1 ~/joulz-check/code/.output
```

- `same`: go back to the first window, type `DEPLOY` in capitals and press Enter.
- `different`: go back to the first window and press Enter without typing. It stops with nothing changed. Don't build again. See [If the laptop can't build](#if-the-laptop-cant-build).

**It worked if you see all of these:**

- `Applied 41:` and the names
- `Total Upload`, `Worker Startup Time` and `Current Version ID`
- four `schedule:` lines: `*/5 * * * *`, `41 * * * *`, `23 * * * *`, `37 4 * * *`
- `The Worker still has its secrets`
- `Deployed …` as the last line

**Write down the time.** You need it in step 8.

## Step 7: check that only the new version answers

```bash
curl -s https://joulz.uk/health
```

- It should say `"ok":true` and `"db":"ok"`.
- `build` should be the new commit, not `591e720f81`.

Now ask twenty times, over about a minute. An old copy of the server can still answer now and then.

```bash
for i in $(seq 1 20); do curl -s https://joulz.uk/health | grep -o '"build":"[^"]*"'; sleep 3; done | sort | uniq -c
```

**Right:** one line, with `20` and the new commit.

**Wrong** (`591e720f81` is there too): wait five minutes and run it again. If it is still there after 15 minutes, look at Cloudflare → Workers & Pages → **joulz** → **Deployments**. The newest version should be on 100%. If it isn't, send Claude a picture. Nobody plays until this is right.

Now do **the first five minutes** in Part 6 on your own phones, all but the Ranked line. Refresh each phone first.

## Step 8: ten minutes later, open the doors

Wait until **ten minutes** after the last time you saw the old commit. If you never saw it, count from the time you wrote down.

### Check D: the retired games list, after the old server has stopped

An old copy of the server can write its old list back as it stops. That would bring Flash and Slider back into the star total. First open **You** on your phone, so the new server looks at the stars. Then:

```sql
SELECT cardinality(retired) AS retired_games,
       star_total,
       retired @> w.list AND retired <@ w.list AS list_is_right
  FROM public.game_retirement,
       (SELECT ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall', 'wordslide'] AS list) AS w;
```

**Right:** `24`, `357`, `true`.

**Wrong** (most likely `22`, `327`, `false`): the old list was written back. No stars are lost, but totals and some badges would count wrongly. Paste this to put it right:

```sql
SELECT public.game_retirement_sync(ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall', 'wordslide'], 357);
```

It answers `true`. Wait ten minutes and run check D again.

- Right this time: done.
- Wrong again: an old server is still running somewhere. Send Claude both rows and the time. Friends can still play, but don't trust star totals yet.

### Let your friends back in

1. Send them: "It's back. Open Joulz, refresh once, then play."
2. A phone that never agreed to the terms is asked once, now in Practice too. They say 18 or over.
3. **Refresh** means: close the app fully and open it again. In a browser, reload the page.
4. To be sure of a phone: **You → Settings → About → Build**. It should start with the new commit. If a second line called **Server** shows, that phone is still on the old version. Close it and open it again.
5. **Someone can't refresh?** They don't join a room or a Ranked match until they can. An old phone plays the old rules, and its score won't match what the server gives.

### Open Ranked

Ranked is safe once step 7 was right, ten minutes have passed, and both phones show the new build.

Now do the **Ranked** line of the first five minutes, with two tester accounts. Press search on both within a few seconds, or one of you gets a recorded run. **Right:** you find each other, both see Ready, and both see the same board.

**Wrong** (you are matched with someone who isn't there, or one phone sticks on the title with no Ready): both press Leave. Check the build on both phones. Try once more. If it happens again, everyone stays out of Ranked, and you send Claude the time and both names. The rest of the app can stay up.

## Step 9: save the new intro demos

Do this only after the deploy, and only when you are happy to stay on the new version. The old version may not be able to use the new demos.

First a dry run. It saves nothing.

```bash
bash scripts/save-demos-local.sh ~/joulz-demos.env staged
```

It should end with `All scripts passed (dry run)`. Then save. Type `SAVE` when it asks.

```bash
bash scripts/save-demos-local.sh ~/joulz-demos.env --save staged
```

It should end with `All scripts passed (save)`.

Now you can delete the build check's folder.

```bash
cd ~/joulz && git worktree remove --force ~/joulz-check/code; rm -rf ~/joulz-check
```

- Keep the word `staged`. Without it, every older demo is saved again too.
- This replaces each game's stored demo. The one before is not kept.
- Until you do this, some games show a still picture in their intro in place of a moving demo. That is all.
- Of the 12 new games, only **One Bolt** and **Hit Me** have a demo to save. The other ten keep a still picture until theirs are recorded. Nothing you do here changes that.
- `Forbidden` means the `INTRO_DEMO_KEY` in `~/joulz-demos.env` is wrong.
- `recorded on …, but the game deals …` means that one demo is out of date. The others still save. Send Claude the name.

---

# Part 2: the migrations, in order

**None of them changes a stored round, result, rating or coin.** They add to the database, or change its rules. They delete nothing players have.

**Can one be undone?** There is no undo button for any of them. They stay, even if you go back to the old version. The old version is meant to work with them in place. The last column says what taking one back would need:

- **Leave it.** Harmless if unused. To take it out, Claude writes a new migration.
- **Switch.** You can turn what it does off and on yourself (Part 3).
- **Small fix.** Not a switch, but a very short new migration puts the old setting back. Ask Claude.
- **By itself.** The old version puts it back if you go back to it.

| # | File | What it does | Undo |
| --- | --- | --- | --- |
| 1 | `20261224100000_rated_settle_lease` | Frees a Ranked match that got stuck while finishing, and a player stuck searching. | Leave it |
| 2 | `20261224100100_async_room_repair` | Lets a Daily or Score Attack room that was only half saved be finished. | Leave it |
| 3 | `20261224100200_play_again_with_winner` | "Play again" keeps the right winner. | Leave it |
| 4 | `20261224100300_tournament_paid` | Marks when a tournament's prizes are paid, so a payout cut short is finished later. | Leave it |
| 5 | `20261224100400_owed_rewards` | A list of rewards that failed to arrive. Each is paid later, once. | Leave it |
| 6 | `20261224100500_pass_claim_together` | A pass reward and its claim are saved together. | Leave it |
| 7 | `20261224120000_room_scoring_default_placings` | New rooms score by position. Rooms already made keep their scoring. | Small fix |
| 8 | `20261224150000_flash_retired` | Retires Flash. The most stars you can have goes to 324. | By itself |
| 9 | `20261224170000_party_last_round` | Gets party rooms ready. Does nothing while they are off. | Leave it |
| 10 | `20261225100000_practice_play_once` | A practice run sent twice counts once. | Leave it |
| 11 | `20261225110000_badge_rule_words` | New wording on six badges. The old wording is written over. | Small fix |
| 12 | `20261225120000_event_feed` | The "Happening now" line on Home, and the table that holds its switch. | Switch |
| 13 | `20261225200000_rated_career` | Lets the Ranked career page read your history. | Leave it |
| 14 | `20261225210000_event_ticker_switch` | The switch for the strip of room news in games. | Switch |
| 15 | `20261226100000_analytics_no_clock` | Counts how often "No clock" is played. | Leave it |
| 16 | `20261226115900_slider_retired` | Retires Slider. The most stars goes to 321, until number 41. | By itself |
| 17 | `20261226120000_tournament_final_once` | A tournament gets one final result, and refunds are marked. | Leave it |
| 18 | `20261226120100_pass_activity_kinds` | Score Attack no longer also counts as a friend challenge for the pass. | Leave it |
| 19 | `20261226120200_tournament_entry_freeze` | Nobody can enter a Cup, or be charged, once its field is set. | Leave it |
| 20 | `20261226120300_arena_owed` | Arena rewards are saved with the result. Only the first three duels between the same two players count. | Leave it |
| 21 | `20261226120400_rated_queue_and_rematch` | Ranked pairs only players who are still there. A rematch seats both or neither. | Leave it |
| 22 | `20261226120500_practice_receipts` | Keeps what a practice run is owed with that run. | Leave it |
| 23 | `20261226120600_test_rewards_and_refunds` | Clearing test coins never takes earned ones. Refunds are safer. | Leave it |
| 24 | `20261226120700_pass_claim_first` | A pass claim is saved before it pays. The premium track is per season. | Leave it |
| 25 | `20261226120800_removed_ids_and_pair_record` | A deleted player shows as one steady stand-in. | Leave it |
| 26 | `20261226120900_small_fields_and_bans` | Score Attack with too few players gives entries back. Banned players take no place or prize. | Leave it |
| 27 | `20261226121000_matches_left` | Finds Ranked matches both players left, so they can be ended. | Leave it |
| 28 | `20261226130000_live_attempts` | Tables for live games. Not used while live games are off. | Leave it |
| 29 | `20261226130100_event_feed_live` | Lets the news feed name a live game's score. Nothing to see while live games are off. | Leave it |
| 30 | `20261226130200_race_ghosts_last_round` | No race ghosts in a room's last round, so nobody's score leaks. | Leave it |
| 31 | `20261226200000_table_access_explicit` | Tightens which tables a phone may read. A player who has left a room stops reading it. **This is the one to watch** (see below). | Leave it |
| 32 | `20261226200100_asked_moves` | Remembers each "check my moves" question for two days, so it can't be used to fish for answers. | Leave it |
| 33 | `20261226200200_room_door` | The room lock, and an end time for TV codes. | Leave it |
| 34 | `20261226200300_room_chat_audience` | Someone who joins late doesn't see earlier typed messages. | Leave it |
| 35 | `20261227100000_round_play_record` | The server keeps its own record of when a Ranked round was played. | Leave it |
| 36 | `20261227110000_round_deal_at_countdown` | A Ranked board can't be read before the 3-2-1. | Leave it |
| 37 | `20261227120000_seen_puzzles` | Ranked avoids boards the players have met before. | Leave it |
| 38 | `20261227130000_cast_characters` | The Joulz cast. Each seat in a room remembers which character it plays as. Adds Switch. | Leave it |
| 39 | `20261227140000_cast_shop_and_pass` | Adds Luna, Surge and Bank to the Shop, and Relay and Veil to the pass. Two free pass rewards move down a level, with any claim already made. | Leave it |
| 40 | `20261228100000_hill_one_try` | King of the Hill: opening a week's puzzle or card deal uses your one try. | Leave it |
| 41 | `20261228110000_new_games_star_total` | Counts the 12 new games. The most stars goes to 357. | By itself |

**Why 31 is the one to watch.** It takes away access that phones had, across the whole database. Numbers 34 and 36 do the same for chat and for Ranked boards only. If one went wrong you would see it straight after the deploy: a room that won't load, empty chat, or an intro with no demo. Lines 6 and 7 of the first five minutes test it.

**What was tested.** All 196 migrations, these 41 included, were applied to an empty test database here, and they went through cleanly. They were **not** tried on the live one. The rehearsal in step 3 lists them against live. It doesn't run them there.

---

# Part 3: the switches

You don't have to touch any of these to deploy.

## On from this deploy

| What | What players see |
| --- | --- |
| First-time welcome | A brand new player gets a guided first game. |
| "Happening now" (`event_feed`) | A line on Home with real news from players. |
| The room news strip (`event_ticker`) | A thin strip under the header in some games in rooms. |
| "Joulz final round" | A room setting, on by default. The last round is a Joulz game. The host can turn it off. |

**The two news ones can be turned off without a deploy.** Supabase → the London project → SQL Editor → paste one → Run.

```sql
UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_feed';
```

```sql
UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_ticker';
```

Use `true` in place of `false` to turn it back on. Turning the welcome off needs a deploy.

## Staying off

Leave all of these alone. Each needs a code change and a deploy, so none can come on by accident.

| What | Name in the code |
| --- | --- |
| Live games against each other | `LIVE_FIELD_ENABLED`, `LIVE_PUCK_RUSH_ENABLED`, `BLOCKZONE_LIVE_ENABLED` |
| Live crowd and show channel | `LIVE_CROWD_ENABLED`, `SHOW_CHANNEL_ENABLED` |
| Party rooms | `PARTY_ROOMS_ON` |
| Room formats | `ROOM_FORMATS_ON` |
| Scores for offline games | `OFFLINE_SCORES` |
| Ranked for everyone | `RATED_PLAY_FOR_EVERYONE` |
| Tournaments for everyone | `TOURNAMENTS_FOR_EVERYONE` |
| Shop tab for everyone | `SHOP_TAB_ENABLED` |
| Pass and Plus for everyone | `PASS_FOR_EVERYONE`, `PLUS_FOR_EVERYONE` |
| Notifications for everyone | `PUSH_FOR_EVERYONE` |
| Google and Apple sign-in | `GOOGLE_SIGN_IN_ENABLED`, `APPLE_SIGN_IN_ENABLED` |
| The bell on Home | `HOME_BELL` |

- **Don't deploy the live games Worker** (the `workers/live` folder). It has never been deployed, and nothing uses it yet. Check A in step 5 makes sure.
- Ranked, tournaments, the shop, the pass and Plus still show for **tester accounts only**. Use your own account (#0001) to try them. A friend without a tester account won't see them. That is right.

---

# Part 4: if something fails part way

The script stops at the first problem and prints `FAILED:` with a reason. Find where it stopped.

## It stopped before "Apply database migrations"

**Nothing has changed anywhere.** Fix it and run the same command again.

| It says | Do this |
| --- | --- |
| `check out main first` or `main is not origin/main` | `cd ~/joulz && git checkout main && git pull --ff-only`. Then start again at step 3. |
| `the working tree has changes` | Run `git status` and send Claude the list. Don't delete anything. |
| `bun 1.4.2 is needed` | `curl -fsSL https://bun.sh/install \| bash -s "bun-v1.4.2"`, then open a new Ubuntu window |
| `the secrets file is readable by others` | `chmod 600 ~/.joulz/deploy.env` |
| `the build` | It already retries a crash by itself once. Don't run it again. See "If the laptop can't build", below. |
| `the live migration dry run`, with 401 | The Supabase token has run out. Make a new one: Supabase → your picture → Account preferences → Access Tokens. Put it in `~/.joulz/deploy.env` as `SUPABASE_ACCESS_TOKEN`. |
| `could not list the Worker's secrets` | The Cloudflare token has run out. Make a new one: Cloudflare → My Profile → API Tokens → Create Token → Edit Cloudflare Workers. Put it in the file as `CLOUDFLARE_API_TOKEN`. |

## If the laptop can't build

This is for a build check that says `different`, or a build that fails.

- **Stop there.** Don't build again and don't deploy.
- **Go back to your adviser.** Together you set up a separate Claude Code environment for the deploy. The steps for that are not on this page yet.
- **GitHub's deploy button is locked, and it is not to be unlocked for this.** Leave the Actions bill as it is.

If this is your first try, players are still on the old version and nothing has changed. If a try before this one put migrations in, everyone also stays out of Ranked until the new version is live.

## A migration failed

It says `Failed:` with one file name, then `the Worker was NOT deployed`.

- That file left nothing behind. It is all or nothing.
- The files before it are in, and stay in.
- The files after it were not tried.
- **Everyone stays out of Ranked** until the new version is live. The old server doesn't keep a search alive in the changed database.
- **Players are still on the old version, and it should keep working.** Open https://joulz.uk and play one Practice round to be sure.

What to do:

1. Copy the file name and the message to Claude.
2. Don't edit the database by hand. Don't delete anything from its list of migrations.
3. Claude fixes that file in a pull request. You merge it.
4. Update `main`, then start again at step 3, build check included. It skips what is already in and carries on from the failed one.

**If it says the request timed out or got no answer**, the file may have gone in anyway. Run the rehearsal and see how many it `Would apply`. That number is what is really left.

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env --rehearse
```

## The migrations went in, but the deploy failed

It says `wrangler deploy (the migrations above were applied; the Worker is unchanged)`.

- Players are still on the old version, now on the newer database. Rooms and Practice should keep working for a while. **Everyone stays out of Ranked.**
- Check D will say `24` and `357`, then may go back to `22` and `327`. That is the old server doing its job. Leave it until the new version is live.
- Run the same deploy command again, and compare its build again. This time it says `Nothing pending.` and goes on to the deploy.
- If it mentions `10000` or `403`, the Cloudflare token is the problem. Make a new one as in the table above.

## It says a secret "is gone after the deploy"

The new version is live but missing a key. **Go back at once** (Part 5), then tell Claude which name it printed.

## It deployed, but the site is broken

Go back first (Part 5). Find out why afterwards.

---

# Part 5: going back to the last version

This takes about a minute. It changes the app, not the database.

**In the browser**

1. Cloudflare → Workers & Pages → **joulz** → **Deployments**.
2. Find the version before the newest. Its note starts with `591e720f81`.
3. Press **⋯** → **Rollback**, then confirm.

**Check it**

```bash
curl -s https://joulz.uk/health
```

`build` should say `591e720f81`.

**What happens next**

- The 41 migrations stay. Don't try to take them out.
- Flash and Slider come back by themselves. Check D goes back to `22` and `327`. For the old version that is right, so don't run the fix.
- **Everyone stays out of Ranked** until the new version is back.
- **Everyone refreshes again** before they play.
- Accounts, coins, ratings and results stay as they are.
- The 12 new games and the new characters disappear until the new version is back. A character someone bought or earned is still theirs.
- **Testers: don't claim pass rewards on the old version.** Two of them have moved, so one could pay twice.
- The beta goes back to letting 13 to 17s make an account.
- A phone picks the old version up the next time it changes screen. It may show "That one's on us" once. Refresh fixes it.
- **Start new rooms.** A room, a Daily or a friend challenge made while the new version was up may play or score wrongly on the old one. The Daily puts itself right at the next midnight.
- If you had already saved the new demos, some intros may show a still picture. Nothing else is touched.

**Then leave the deploy command alone.** `main` still holds the batch, so running it would put the new version straight back. When Claude has fixed `main`, start again at step 3, and do every check again.

**Restoring the database is the last resort.** It goes back to the last daily backup, and everything players did since is lost. Talk it through first.

---

# Part 6: the phone checklist

Nothing below was tried on a phone when this page was written. Shortest list first.

**Three things that will save you time**

- **Refresh every phone first.** You → Settings → About → Build should start with the new commit.
- **Make a new room.** A room opened before the deploy keeps the old rules.
- **Today's Daily may still be the old one.** If anyone opened it before the deploy, it stays as it was. Tomorrow's is dealt on the new rules.

If something is wrong, write down the game, the level, the score and what you did. A screenshot helps.

## The first five minutes: ten things

1. **Open the app.** It opens on navy and lands on Home. The new icon is a gold bolt on blue. An installed app may need adding again to show it.
2. **Tap Home, Games, Compete, Shop and You.** Each opens cleanly. Nothing is cut off at the top or bottom.
3. **Practice → Ascend → Normal.** You get 3-2-1, GO, a full round, a score and a result.
4. **Practice → Blockzone → Normal.** The same, for an arcade game. Listen for sound.
5. **Practice → any puzzle → No clock.** It plays with no timer.
6. **Make a room and join it from a second phone.** Send a chat message each way. Both phones see both.
7. **Play that room to the end.** Three rounds is enough. Both phones get the same games, the scores agree, and the final screen shows.
8. **Open the Daily and finish it.** The result shows and can be shared.
9. **Find a Ranked match** with two tester accounts. **Not before step 8.** You see the search, "Match found", then the round.
10. **Open a private browser window at joulz.uk.** You get the first-time welcome: Puzzle or Arcade, an easy first game, your name, then "What next?". It says 18 or over, and has "Join a room" and Skip.

**If 1, 3, 4, 6 or 7 fails, go back (Part 5).** The others can wait for a fix.

## Check by playing after the deploy: drawing speed

No test machine could settle these four. Play each once on your phone and once on a computer, with Battery saver off.

- [ ] **Vertigo** (Action). Watch the fastest stretch.
- [ ] **Racing**, called **Apex** in the app (Sports). Watch the corners with other cars near you.
- [ ] **Stampede** (Action). Watch the biggest crowds.
- [ ] **Tilt** (Strategy). Watch if the shadows or effects drop away while you play.

**Right:** it moves smoothly all the way. **Wrong:** it stutters or lags behind your finger. Send Claude the game, the level, and which phone or computer.

## The 22 games on the newest rules

Try these first. Their How to play pages are new too, and should match what you see. Play each on Normal unless it says otherwise. One time means Normal. Four times mean Easy, Normal, Hard, Expert.

**Puzzles**

- [ ] **Ascend** (45 s). Only the lit rows slide, and only by one place. You see the slide coming. Gold stays still.
- [ ] **Three Cups** (74 s). Eight short heats, and seven right finishes it. Later heats swap two pairs at once.
- [ ] **Ballpark** (70 s). Place a number, then name a mark from four choices. A right name stays on the line to help you.
- [ ] **Integer Pyramid** (70 s). Two linked pyramids, both full size. Hold a shared stone and it shows in both.
- [ ] **Lookout** (90 s). A hidden message sits under the board as blanks. Each word you find lights some letters.
- [ ] **Blueprint** (75/90/105/110 s). The build counts the moment it matches. Flick down to take a cube off. Fewer cubes pays more.
- [ ] **Heave** (75/90/100/110 s). Tap to walk, swipe to push. Undo takes back the last push and the walk before it.
- [ ] **Pipeline** (75/75/90/110 s). The water starts by itself at 35 s. The valve glows for the last five seconds before that.
- [ ] **Turntable** (60 s). Hold an arrow to see the turn first. Let go to turn, or slide off to cancel.
- [ ] **Codebreaker** (60/75/90/110 s). Two rows are filled in and marked for you, free. You then get 5, 6, 7 or 8 tries.
- [ ] **Trail** (60/75/90/110 s). A 5 by 5 board on Easy and Normal, 6 by 6 above. Turning back costs 4 points, once.

**Arcade**

- [ ] **Roofbound** (60 s). Touch gold and the next gate turns, with a second gold to take.
- [ ] **Swerve** (60 s). The gun fires by itself. The one button is the blue Lance. It pays more for more rocks in one beam.
- [ ] **The Reactor** (60 s). A calm first eight seconds. The gold stripe pays double. Going over the red line cuts power for 3 s.
- [ ] **The Storm** (90 s). Three storms of 30 s. Everyone who is out comes back at 0:30 and 1:00.
- [ ] **Breaker** (90 s). When few bricks are left and it goes quiet, hold the bat still to catch the ball, then aim it.
- [ ] **Spacewalk** (75 s). A strip shows when each bay opens. Each opens twice. The bridge is safe while its bay is open.
- [ ] **Curl Champ** (about 80 s). Four stones. The clock only runs on your turn.
- [ ] **Downhill** (75 s). 30 gates on Normal. The strip of flags on top shows every one you miss.
- [ ] **Home Run** (about 80 s). Three innings of nine pitches. Swing at a bad ball and hit it fair, and you are out.
- [ ] **Rainbow Bridge** (75 s). Six levels, down from ten.
- [ ] **Mahjong Solitaire** (75 s). 24 pairs and two bridges. Tap a tile under a bridge to see its gold pair.

**Three answers Claude needs from you**

1. Home Run: is being out for hitting a bad ball fair?
2. Mahjong Solitaire: is 75 seconds enough?
3. Rainbow Bridge: is 75 seconds enough above Easy?

## The 12 new games (Practice only)

Find each one in Practice. None should turn up in a room, the Daily or Ranked. Most have stand-in sounds or none yet, ten show a still picture in place of a demo, and their challenges pay no coins.

Open each once with a signal. Its pictures and sounds are only kept for offline after that.

- [ ] **Past Lives** (Action, 75 s). Run about collecting power cells. Each finished life runs again beside you as a ghost. Try a tidy first life, then a messy one, and feel the difference.
- [ ] **Return to Sender** (Action, 75 s). Hold to open a gravity well and swing a missile round. Lift to throw it. Try to sink a ship with its own missile.
- [ ] **One Bolt** (Action, 75 s). Hold and drag to bend the lightning through every robot in one go. Let go to strike straight. Only a strike breaks a glass dome.
- [ ] **Stampede** (Action, 75 s). Drag to steer your squad, hold to bunch up, lift to spread out. Try splitting them between two gates.
- [ ] **Hit Me** (Cards & Board, 75 s). Flick cards to four guns. Exactly 21 fires by itself. Go over and the gun jams for 5 s. Tap a gun to fire early.
- [ ] **One Match** (Logic). Five boards of bombs, one match each. Find the bomb that sets off all the rest. The match burns for 17 s.
- [ ] **Tight Fit** (Pattern). Swipe to turn the crystal until its outline fits the hole in the wall. Hold to charge. Tap left or right to spin it.
- [ ] **Swallow the Sun** (Retro, 75 s). Eat worlds smaller than you. Skim past a bigger one to peel it down. Touch the sun too early and it is over.
- [ ] **Flail** (Retro, 75 s). No guns, only a spiked ball on a chain. Circle to build speed. Your own ball can hurt you from Normal up.
- [ ] **Who Blows First** (Number). Each bomb's number changes once a second. Cut the one that will blow next, as late as you dare.
- [ ] **Fragile** (Speed, 60 s). Flick glass globes to keep them up until they glow gold, then through the ring. The more you keep up, the faster they fill.
- [ ] **Bring It Down** (Strategy, 75 s). Swipe a tower to topple it into the next. Swipe a rocking one with its lean to send it further. Miss the green homes.

For each: does it look like the mockup you liked, and would you play it again? The names still need your adviser.

## The other 85 games

These changed too. One line each, by group.

**Word**

- [ ] **Nucleus.** Shows what a word is worth before you press Enter. Reaching the target ends the round.
- [ ] **Interlock.** Some crossings are hollow. Each fills when a word runs both ways through it.
- [ ] **Forage.** Reach the target to bank your time, then play on for more of the board.
- [ ] **Roundabout.** Tap a slot to see its pattern and what crosses it. A word that isn't real costs 2.
- [ ] **Strikeout.** All five words show at once. One shared letter goes each round.
- [ ] **Swapword.** Gold tiles are the ones that move. The swaps you have left are shown.
- [ ] **Word Thief.** A refused word locks Enter for a moment and costs no points. Words you can grow are outlined.

**Number**

- [ ] **Counterweight.** Every scale uses one shared tray. A balanced group locks itself. There is no Confirm button.
- [ ] **Exact.** Shows one shortest sum when the round is over.
- [ ] **Checkout.** One board. A wedge closes once you finish on it. Undo gives the dart back.
- [ ] **Kakuro.** Some digits are in short supply, and the count is shown.

**Speed**

- [ ] **Don't Break the Chain.** A mistake restarts only the board on screen. It costs 5.
- [ ] **Bonk.** The next hat colour counts down before it changes.
- [ ] **Tenfall.** One stream of tiles for 90 s. The next three show. Press to see the move first.
- [ ] **Pull!** Singles, pairs and threes, with the next group shown. The clays are bigger. No gold ones.
- [ ] **Snap.** Four levels now. It is also in Cards & Board.
- [ ] **Hundred Metres.** Hitting a hurdle is one mistake. The photo finish shows the dip.
- [ ] **True Colours.** Practice only. A wrong card just loses that card. 18 right out of 20 finishes.

**Attention**

- [ ] **Double Take.** Scenes move on by themselves. A wrong tap costs 5.
- [ ] **Labyrinth.** Gates show their seconds. Hard has two keys, Expert has four.
- [ ] **Bomb Defusal.** Some cuts change the panel. A failed try costs 5 and a three-second wait.
- [ ] **Matchmaker.** All the pairs show first, then you play. More pairs on harder levels.
- [ ] **Common Ground.** The pictures are scattered. 22 pairs on Normal.
- [ ] **Landing Lights.** Planes come in further apart. Expert has two busy spells. No landings scores 0.

**Pattern**

- [ ] **Gridlock.** From Normal, two or three marked cars must all be out.
- [ ] **Tessellate.** Pieces have studs and sockets. A clash shows before you drop. No Undo.
- [ ] **Chroma Lines.** Breaking a finished line costs 4. Hold for a moment to cut one.
- [ ] **Skid.** Thin ice makes you choose a way round. A fall mends the ice. Portals have shapes.
- [ ] **Lightbender.** Tap a piece of glass to swap which side the beam goes.
- [ ] **Topsy-Turvy.** Some cups are switches that turn the walls or the tray.
- [ ] **Trio.** A wrong claim locks you out for a second and tells you why.
- [ ] **Untangle.** A drop that isn't allowed costs nothing. You can tap a bead, then tap where it goes.

**Logic**

- [ ] **Box Six.** New cage shapes.
- [ ] **Hanoi.** Practice only. Undo and Reset are free.
- [ ] **Polypotions.** A bottle with a collar takes only one pour (two on Easy).
- [ ] **Safe Cracker.** Sealed clue slips open with keys. It needs a signal, even in Practice.
- [ ] **Mosaic.** 64 pictures. The name shows at the end.
- [ ] **Colour Flood.** Two fronts, each with its own colours. No Undo.
- [ ] **Minefield.** 20 points for hitting no mines. Each one costs 5.
- [ ] **Tents and Trees.** Every tent must be able to reach a gate.
- [ ] **Shikaku.** Harder levels need more thinking ahead.
- [ ] **Lamplighter.** Corner lamps on brackets turn when you tap them.
- [ ] **Ball Tracker.** Change your plan freely before Go. The first marble that went wrong is named.
- [ ] **Loopline.** Some edges are tagged in pairs.
- [ ] **Regions.** Some squares are linked.
- [ ] **Island Link.** Some reefs need an exact number of planks.
- [ ] **Crowns.** A clash costs 5. A setting makes the borders stronger.
- [ ] **Round Trip.** A Finish button. You can still change the loop until you press it. Tolls are shown.

**Retro**

- [ ] **Hover.** A race over a set course with one stored boost. A bump slows you. You are never out.
- [ ] **Pinball.** Pull the plunger down to launch. A taller table with eight lit targets.
- [ ] **Blockzone.** Blocks fall in groups and can chain. Hold is back.
- [ ] **Touchdown.** Five pads on one tank of fuel. A crash puts you back on the way in.
- [ ] **Rally.** Gold on a pink light sets up a finish. Your next return can take it.
- [ ] **Tempo.** Two new tracks. Tap blue for the easier part or gold for the harder one.
- [ ] **Meteor.** You can cross your own bright tail. A loop round stars takes them.
- [ ] **Wavefront.** Leader ships help the rest until you destroy them. Hold and let go for a heavy blast.
- [ ] **Fission.** Where you hit an atom steers its two halves. Marked pairs can join and vanish.
- [ ] **Gold Rush.** Flick to dig. Deeper caves. Only what you bring back counts. There is TNT.

**Action**

- [ ] **High Rise.** Some floors come in pairs. The tower ends at 40.
- [ ] **Vertigo.** A race to the gate. Drag to steer, tap to hop, flick up to boost. You can tilt too.
- [ ] **Moon Climb.** A race to the top. Hold to crouch, then leap. Nobody is out.
- [ ] **Iron Wall.** A river valley in 3D. Hits on tracks, turret and hull do different things.
- [ ] **Orbit.** A 3D race to the sun past 40 planets, with checkpoints.
- [ ] **Grappler.** A jungle race on vines. A fall puts you back on the last vine.
- [ ] **Night Shift.** A bank job. Lifting the gold bar sets off the lights.

**Strategy**

- [ ] **Gemstone.** The gems coming next show above the board.
- [ ] **Outpost.** Two roads to guard, and six ways to upgrade.
- [ ] **Coral Pop.** Cut the coral at its roots. You can swap your bubble.
- [ ] **Tilt.** Hard and Expert add plates that open gates.

**Sports**

- [ ] **Swish.** Tap to call your shot, then flick to throw.
- [ ] **Flightpath.** No hoops. Holding too long makes the aim sway more. Each set ends with a recap.
- [ ] **Top Bins.** Flick through the ball. A top corner pays 10 more.
- [ ] **Apex.** One push-to-pass boost for the race.
- [ ] **Crazy Golf.** 24 a hole, and 16 for beating the target.
- [ ] **Cue Ball.** A 3D table. Every pot counts, and leaving the white in a good place pays.
- [ ] **Ringer.** Practice only. The rings are worth new amounts.
- [ ] **Puck Rush.** Goals are most of the score. Rebounds are ringed.
- [ ] **Slipstream.** The energy bar shows how far a sprint will take you.

**Cards & Board**

- [ ] **Free Cell.** Every move, Undo and Reset costs one. Press a card to see the cells it needs.
- [ ] **Summit.** You can park one card for later.
- [ ] **Five Hands.** Pick one of two cards each time. Five rows and a column.
- [ ] **Rummy Rush.** Scored on turns taken. Not in Ranked.

**Joulz** (a new arcade group)

- [ ] **Charge & Bank.** A closing ring, and warnings that may be real or false.
- [ ] **Circuit Duel.** Most of the score is new wire. Streaks and sparks add to it.
- [ ] **The Divide.** A capture needs three clear cells. Each claim is worth 34.

**On a computer**

- [ ] **Apex and Cue Ball, with Battery saver on.** Apex shows the whole picture, sharp. Cue Ball's table stands upright.
- [ ] **Touchdown and Gold Rush.** The little pictures of keys are sharp.

**Known already, no need to report**

- A 3D game may freeze for a moment just after GO in a room.
- A phone that is stuck for more than about 1.5 seconds as a round opens may show the board before GO.

## Rooms

- [ ] **The lobby.** Players sit in a ring, with the code in the middle.
- [ ] **Start.** "Prepare to Duel", then a title for each round.
- [ ] **Scoring.** New rooms score by position. Total is still an option in the settings. A round score of 0 earns no points.
- [ ] **Someone leaves.** They keep the points they had.
- [ ] **Someone joins late.** They see no earlier typed chat.
- [ ] **Remove a player.** The room locks. The host gets an Unlock button. "Lock room" is in the host menu too.
- [ ] **Lose the signal for a few seconds.** A "Connection lost" panel shows, then you are back in the round.
- [ ] **The news strip.** It appears under the header in some games and never covers the board.
- [ ] **Last round.** With an arcade group ticked, it is a Joulz game. Then "Scores are in" and the final.
- [ ] **TV.** Open the room on a TV with its code. Remove a player and the code stops working. It also stops after an hour with nobody there.

## Ranked (tester accounts only)

- [ ] **Search.** The radar turns, with a quiet looping sound. It stops on "Match found".
- [ ] **The board** stays hidden until the 3-2-1.
- [ ] **The result.** Its own sound for a win, a loss and a draw. Moving up a rank has its own moment.
- [ ] **New rank art.** The shields and cups are new. They fit their spaces on both phones.
- [ ] **Search with nobody else there.** After a minute at most it stops, or gives you a recorded run. It never searches for ever.
- [ ] **Rematch.** Both players go in, or neither does.
- [ ] **One phone loses its signal for over 20 seconds.** It reads "Your connection was gone too long. It counts as a loss." Pressing Leave still says you left.
- [ ] **Both leave.** The match ends with no result.
- [ ] **Your career page and match report** open and match what you played.
- [ ] **Never dealt:** Rummy Rush, Hanoi, Ringer, True Colours.
- [ ] **Playing the same person.** From the fourth match in a day, it earns no more Joules.

## Daily

- [ ] **The new result card.** Share it, and open the link it prints. The arcade card opens the arcade Daily.
- [ ] **No signal.** It says it couldn't load and offers "Try again".
- [ ] **Tomorrow.** Open it again after midnight. That one is on the new rules. Slider and Flash don't appear.
- [ ] **King of the Hill, puzzle or card week.** It says "One try: opening it uses it". Open it, leave after the board shows, and open it again. It should say you've used this week's try. The answer stays hidden until the week closes.
- [ ] **King of the Hill, arcade week.** You can still play it as often as you like.

## New characters

- [ ] **You → Squad.** Six characters beside Captain Joulz, with light moving on the armour.
- [ ] **Switch.** He is yours if you have finished the 5 placement matches. Open **You** once and he should be there.
- [ ] **Play as one.** Pick him, then play Grappler or Moon Climb. Same size and pose as the Captain, in his own colours.
- [ ] **In a room.** Both phones show the same character for each player. A change made mid-game waits for the next game.
- [ ] **Past Lives** keeps the gold Captain for everyone. That is right.

## New players and accounts

- [ ] **18 or over.** Try to make an account with a date of birth under 18, on a spare phone or in a private window. It is refused.
- [ ] **Settings → Your privacy.** The page opens. It is a draft for your adviser, and says so at the top.
- [ ] **Play as a guest, sign in, then sign out.** The guest is back, with their name and progress.
- [ ] **A room's lobby** says "Anyone with the link can join", with a Lock.
- [ ] **Leave a Practice game half way.** Home says "Not finished yet" with a way back in.

## Shop (tester accounts only)

- [ ] **Items show large and lit.** Look closely at the newest: Charge, Lava, Maple Dusk and Frost.
- [ ] **New art.** Coins, Cell Joules and stars have a new look. So do the pass marks, the badges and the race crew avatars.
- [ ] **Characters shelf.** Luna and Surge at 1,600 coins, Bank at 2,800.
- [ ] **The pass.** Relay is the free reward at level 30 and Veil at level 60.
- [ ] **Buy something.** Your coins change at once here, on Home and on You.
- [ ] **Put it on.** It shows on your card, in the lobby and in the results.
- [ ] **A bought name colour** shows wherever your name does.

## Offline

First, on Wi-Fi and with battery saver off: finish one Practice round, then leave the app open on Home for two minutes. It saves about 66 MB. Then turn on airplane mode.

- [ ] **Open the app.** It opens, and Practice works.
- [ ] **Play an arcade game and a puzzle.** The puzzle may say "Score pending".
- [ ] **Safe Cracker** says it needs a signal. So do a few other puzzles. That is right.
- [ ] **Turn airplane mode off,** signed in. The runs are sent within a minute or so, and only once. Coins and stars don't double.
- [ ] **Settings → Clear this phone.** Do this last, on a spare phone. It signs you out, and unsent games are lost.

## Sound

- [ ] **A game you know well.** Many sounds that were silent now play. None should be harsh or doubled.
- [ ] **New music in 13 games.** The Storm, The Reactor, Charge & Bank, Circuit Duel, The Divide, Touchdown, Outpost, Downhill, Slipstream, Swerve, Puck Rush, Vertigo and Gold Rush.
- [ ] **Swerve.** The gun is quieter, since it never stops firing.
- [ ] **Lightbender.** Each gem makes one sound.
- [ ] **Pipeline.** The valve sounds once.
- [ ] **Tempo.** The notes land on the beat. Try it with Bluetooth headphones too.
- [ ] **The silent switch and the sound setting.** Both still work.

Some sounds are still missing on purpose. A silent moment is only worth reporting if that moment had a sound before.

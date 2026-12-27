# Deploying the big December batch (27 Dec 2026)

For Joe. Work from the top down. Everything you need is on this page.

**In short**

- The batch is [pull request 813](https://github.com/joefed98/brain-blitz-duel/pull/813). When this page was written its newest commit was `1ab3f9983`.
- Live now is build `591e720f81`. **That is the version to go back to.**
- It carries **37 database migrations**. The pull request's text says fourteen. That text is old. Thirty-seven is right.
- 107 games are playable after it. All 107 differ from live. Slider and Flash are retired.
- Merging puts nothing live. Only the deploy command does.

**Contents:** [Part 1: the commands](#part-1-the-commands-in-order) · [Part 2: the 37 migrations](#part-2-the-37-migrations-in-order) · [Part 3: the switches](#part-3-the-switches) · [Part 4: if something fails](#part-4-if-something-fails-part-way) · [Part 5: going back](#part-5-going-back-to-the-last-version) · [Part 6: the phone checklist](#part-6-the-phone-checklist)

---

# Part 1: the commands, in order

Use the **Ubuntu** window, not PowerShell. Paste one box at a time.

## Before you start

- Keep the laptop plugged in and awake. Windows: Settings → System → Power → Screen and sleep → Never.
- Make sure Lovable is not editing. It stays closed until you have finished.
- Don't let anything else be merged into the batch once the suite starts. One new commit means a new suite run.
- That includes this page's own pull request. Merge it before the suite starts, or leave it until after the deploy.
- [Pull request 1012](https://github.com/joefed98/brain-blitz-duel/pull/1012) (new help words and tiles for the 22 games) is **not** in the batch. If you want it in this deploy, it goes in before the suite.

## Step 1: the full suite

Get the batch. You use the batch's own copy of the suite, because it can carry on after a crash and the one on `main` can't.

```bash
cd ~/joulz
```

```bash
git fetch origin && git checkout --detach origin/claude/gameplay-batch-dec22
```

See what will run. This takes about 20 seconds and runs nothing.

```bash
bash scripts/full-suite-local.sh 813 --dry-run
```

Run it.

```bash
bash scripts/full-suite-local.sh 813
```

- It takes hours. Leave the window open.
- If it stops with a line that starts with `sudo`, paste that line, then give the same command again.
- If the window closes or the laptop restarts, give the same command again. It carries on where it stopped.

**When it ends, read the last line.**

| Last line | What to do |
| --- | --- |
| `FULL SUITE PASSED at …` | Write down the commit. Get the fast checks' result (below), then go to step 2. |
| `FAILED: …` | Copy the whole table to Claude. **Don't merge until each line has an answer.** |

To print the newest saved table again:

```bash
cat "$(ls -t ~/.joulz/full-suite/*.txt | head -1)"
```

**Some lines may well fail.** These were failing, or waiting for your word, when the batch's reports were written. Some have been fixed since. A name on this list is not a surprise. It still needs your yes before you go on.

- Rooms and app: `room-extras`, `app-shell`, `celebrations`, `countdown-preview`, `moments-intro`, `beat-hold-browser`, `goal-line`
- Fit on the screen: `no-wrap` (the final round's result), `arcade-device-bottom`, `bottom-clearance`, `answer-board-size`, `puzzle-frame`, `desktop-fairness` (Cue Ball)
- Games: `fission-repeat`, `pattern-redesign-gravity-browser`, `pattern-overhaul-iceslide-levels` (Skid), `arena-world`
- Speed and size: `arcade-lowend` (Tilt), `arcade-fill` (Slipstream), `offline-check` (the offline pack is 64.3 MB against a 64 MB limit), `chat-report` (memory)

A failing name that is **not** on this list is news. Stop and send it to Claude.

**The suite leaves out the fast checks.** It runs the browser checks only. The fast ones, such as scoring, replays and security, normally run on GitHub, which is locked. Before you merge, ask Claude for their result on the same commit. These fast ones were failing or unsettled in the reports: `room-settings`, `practice-challenges`, `round-engine-parity`, `reduced-motion-end`, `deal-identity` (part 4), `sports-demos` (Curl Champ), `attention-redesign-ladder` (Labyrinth), `server-functions`, `security-hardening`.

## Step 2: merge

On GitHub, open [pull request 813](https://github.com/joefed98/brain-blitz-duel/pull/813).

1. Check the newest commit is the one the suite ran on.
2. Press **Ready for review**.
3. GitHub shows its own checks in red. They fail within seconds because Actions is locked for billing. Your laptop's suite and Claude's fast checks stand in for them.
4. Tick **Merge without waiting for requirements to be met**. The words may differ a little. You are offered it because the repository is yours.
5. Open the arrow beside the green button. Choose **Create a merge commit**. Never "Squash" and never "Rebase".
6. Press it, then confirm.

Get the merged `main`.

```bash
cd ~/joulz && git checkout main && git pull --ff-only
```

Prove that `main` is exactly what the suite tested.

```bash
git rev-parse --short=10 HEAD^2 && git diff --stat HEAD^2 HEAD
```

- It should print **one line only**: the commit the suite ran on.
- If it prints a list of files, or another commit, stop and ask Claude.

## Step 3: rehearse

This does everything except the two live steps. It takes about 3 to 5 minutes.

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env --rehearse
```

Look for three things.

- `Would apply 37:` and then the names, in the order in Part 2. If the number isn't 37, stop and ask Claude.
- No line that says `Refused`.
- The end: `Rehearsal passed for … Nothing was applied to the database and nothing was deployed.`

## Step 4: deploy

Pick a moment when **no rooms are open** and nobody is in a Ranked match. A phone in the middle of a game when the version changes can lose that game.

To see if anyone is playing: Supabase → the London project → SQL Editor → paste this → Run. It only looks. `0` means go.

```sql
SELECT count(*) FROM public.duels WHERE status IN ('waiting', 'countdown', 'in_progress') AND disbanded_at IS NULL AND coalesce(phase_started_at, created_at) > now() - interval '30 minutes';
```

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env
```

It lists the migrations again and stops at `Type DEPLOY to continue:`. Type `DEPLOY` in capitals and press Enter. Anything else stops it with nothing changed.

**It worked if you see all of these:**

- `Applied 37:` and the names
- `Total Upload`, `Worker Startup Time` and `Current Version ID`
- four `schedule:` lines: `*/5 * * * *`, `41 * * * *`, `23 * * * *`, `37 4 * * *`
- `The Worker still has its secrets`
- `Deployed …` as the last line

## Step 5: check that it is live

```bash
curl -s https://joulz.uk/health
```

- It should say `"ok":true` and `"db":"ok"`.
- `build` should be the new commit, not `591e720f81`.

Now do **the first five minutes** in Part 6 before anything else.

## Step 6: save the new intro demos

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

- Keep the word `staged`. Without it, every older demo is saved again too.
- This replaces each game's stored demo. The one before is not kept.
- Until you do this, some games show a still picture in their intro in place of a moving demo. That is all.
- `Forbidden` means the `INTRO_DEMO_KEY` in `~/joulz-demos.env` is wrong.
- `recorded on …, but the game deals …` means that one demo is out of date. The others still save. Send Claude the name.

---

# Part 2: the 37 migrations, in order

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
| 16 | `20261226115900_slider_retired` | Retires Slider. The most stars goes to 321. | By itself |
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

**Why 31 is the one to watch.** It takes away access that phones had, across the whole database. Numbers 34 and 36 do the same for chat and for Ranked boards only. If one went wrong you would see it straight after the deploy: a room that won't load, empty chat, or an intro with no demo. Steps 6 and 7 of the first five minutes test it.

**What was tested.** All 192 migrations, these 37 included, were applied to an empty test database here, and they went through cleanly. They were **not** tried on the live one. The rehearsal in step 3 lists them against live. It doesn't run them there.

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
| Live games against each other | `LIVE_FIELD_ENABLED`, `LIVE_PUCK_RUSH_ENABLED` |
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

- **Don't deploy the live games Worker** (the `workers/live` folder). It has never been deployed, and nothing uses it yet.
- Ranked, tournaments, the shop, the pass and Plus still show for **tester accounts only**. Use your own account (#0001) to try them. A friend without a tester account won't see them. That is right.

---

# Part 4: if something fails part way

The script stops at the first problem and prints `FAILED:` with a reason. Find where it stopped.

## It stopped before "Apply database migrations"

**Nothing has changed anywhere.** Fix it and run the same command again.

| It says | Do this |
| --- | --- |
| `check out main first` or `main is not origin/main` | `git checkout main && git pull --ff-only` |
| `the working tree has changes` | Run `git status` and send Claude the list. Don't delete anything. |
| `bun 1.4.2 is needed` | `curl -fsSL https://bun.sh/install \| bash -s "bun-v1.4.2"`, then open a new Ubuntu window |
| `the secrets file is readable by others` | `chmod 600 ~/.joulz/deploy.env` |
| `the build` | It already retries a crash by itself once. Run it once more. If it fails again, send Claude the lines above it. |
| `the live migration dry run`, with 401 | The Supabase token has run out. Make a new one: Supabase → your picture → Account preferences → Access Tokens. Put it in `~/.joulz/deploy.env` as `SUPABASE_ACCESS_TOKEN`. |
| `could not list the Worker's secrets` | The Cloudflare token has run out. Make a new one: Cloudflare → My Profile → API Tokens → Create Token → Edit Cloudflare Workers. Put it in the file as `CLOUDFLARE_API_TOKEN`. |

## A migration failed

It says `Failed:` with one file name, then `the Worker was NOT deployed`.

- That file left nothing behind. It is all or nothing.
- The files before it are in, and stay in.
- The files after it were not tried.
- **Players are still on the old version, and it should keep working.** Open https://joulz.uk and play one round to be sure.

What to do:

1. Copy the file name and the message to Claude.
2. Don't edit the database by hand. Don't delete anything from its list of migrations.
3. Claude fixes that file in a pull request. You merge it.
4. Update `main`, rehearse, then run the deploy again. It skips what is already in and carries on from the failed one.

**If it says the request timed out or got no answer**, the file may have gone in anyway. Run the rehearsal and see how many it `Would apply`. That number is what is really left.

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env --rehearse
```

## The migrations went in, but the deploy failed

It says `wrangler deploy (the migrations above were applied; the Worker is unchanged)`.

- Players are still on the old version, now on the newer database. That is safe for a while.
- Run the same deploy command again. This time it says `Nothing pending.` and goes on to the deploy.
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

- The 37 migrations stay. Don't try to take them out.
- Flash and Slider come back by themselves.
- Accounts, coins, ratings and results stay as they are.
- A phone picks the old version up the next time it changes screen. It may show "That one's on us" once. Refresh fixes it.
- **Start new rooms.** A room, a Daily or a friend challenge made while the new version was up may play or score wrongly on the old one. The Daily puts itself right at the next midnight.
- If you had already saved the new demos, some intros may show a still picture. Nothing else is touched.

**Then leave the deploy command alone.** `main` still holds the batch, so running it would put the new version straight back. When Claude has fixed `main`, start again at step 3.

**Restoring the database is the last resort.** It goes back to the last daily backup, and everything players did since is lost. Talk it through first.

---

# Part 6: the phone checklist

Nothing below was tried on a phone when this page was written. Shortest list first.

**Three things that will save you time**

- **Make a new room.** A room opened before the deploy keeps the old rules.
- **Today's Daily may still be the old one.** If anyone opened it before the deploy, it stays as it was. Tomorrow's is dealt on the new rules.
- **Some help words are out of date** for the 22 newest games, until pull request 1012 goes in. For example, Swerve still tells you to hold a red button to fire. Trust this page.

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
9. **Find a Ranked match** with two tester accounts. You see the search, "Match found", then the round.
10. **Open a private browser window at joulz.uk.** You get the first-time welcome: Puzzle or Arcade, an easy first game, your name, then "What next?".

**If 1, 3, 4, 6 or 7 fails, go back (Part 5).** The others can wait for a fix.

## The 22 games on the newest rules

Try these first. Play each on Normal unless it says otherwise. One time means Normal. Four times mean Easy, Normal, Hard, Expert.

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
- [ ] **Rematch.** Both players go in, or neither does.
- [ ] **Both leave.** The match ends with no result.
- [ ] **Your career page and match report** open and match what you played.
- [ ] **Never dealt:** Rummy Rush, Hanoi, Ringer, True Colours.
- [ ] **Playing the same person.** From the fourth match in a day, it earns no more Joules.

## Daily

- [ ] **The new result card.** Share it, and open the link it prints. The arcade card opens the arcade Daily.
- [ ] **No signal.** It says it couldn't load and offers "Try again".
- [ ] **Tomorrow.** Open it again after midnight. That one is on the new rules. Slider and Flash don't appear.
- [ ] **King of the Hill.** The answer stays hidden until the week closes.

## Shop (tester accounts only)

- [ ] **Items show large and lit.** Look closely at the newest: Charge, Lava, Maple Dusk and Frost.
- [ ] **Buy something.** Your coins change at once here, on Home and on You.
- [ ] **Put it on.** It shows on your card, in the lobby and in the results.
- [ ] **A bought name colour** shows wherever your name does.

## Offline

First, on Wi-Fi and with battery saver off: finish one Practice round, then leave the app open on Home for two minutes. It saves about 64 MB. Then turn on airplane mode.

- [ ] **Open the app.** It opens, and Practice works.
- [ ] **Play an arcade game and a puzzle.** The puzzle may say "Score pending".
- [ ] **Safe Cracker** says it needs a signal. So do a few other puzzles. That is right.
- [ ] **Turn airplane mode off,** signed in. The runs are sent once. Coins and stars don't double.
- [ ] **Settings → Clear this phone.** Do this last, on a spare phone. It signs you out, and unsent games are lost.

## Sound

- [ ] **A game you know well.** Many sounds that were silent now play. None should be harsh or doubled.
- [ ] **Swerve.** The gun is quieter, since it never stops firing.
- [ ] **Lightbender.** Each gem makes one sound.
- [ ] **Pipeline.** The valve sounds once.
- [ ] **Tempo.** The notes land on the beat. Try it with Bluetooth headphones too.
- [ ] **The silent switch and the sound setting.** Both still work.

Some sounds are still missing on purpose. A silent moment is only worth reporting if that moment had a sound before.

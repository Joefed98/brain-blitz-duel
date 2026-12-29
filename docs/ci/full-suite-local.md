# Running the full browser suite on your own PC (draft, 30 Nov 2026)

> **Status (1 Dec 2026, updated at each step; newest first)**
>
> * **Step 5: timeout scale (option B), approved by Joe, 1 Dec 2026.** `scripts/run-checks.ts`: the default per-check limit
>   is now `DEFAULT_TIMEOUT_MS * (Number(process.env.JOULZ_TIMEOUT_SCALE) || 1)` (300 s x scale); checks with their own
>   entry in `TIMEOUT_OVERRIDES` keep it. `full-suite-local` sets `JOULZ_TIMEOUT_SCALE=2` on a machine with under 12 GB
>   usable and prints it on a `Timeouts:` line of the header; it sets nothing elsewhere, so **CI and bigger machines are
>   unchanged** (unset = 1). Checked: default 300000 ms, 600000 ms with the scale at 2, 300000 ms for a bad value.
>   Proved here on `fe2b160a`: `--only play6`, 6 GB memory cgroup, CPU at 80 % of one core (where `screen-bottom-check`
>   was killed at 300 s before): **all three pass**: `bottom-clearance-check@1/8` 8 min 31 s, `screen-bottom-check` 5 min
>   05 s (over 300 s, now allowed 600 s), `touch-highlight-check` 3 min 20 s; shard 16 min 56 s; header shows the
>   `Timeouts:` line. Laptop re-run of `--only play6` on `72899920` (warm-up, no timeout scale) is with Joe.
> * **Step 4: proved on a slow machine here; the laptop re-run is the last test.** `--only play6`, 6 GB memory cgroup and the
>   CPU limited to 80 % of one core, the same commit, the only difference the warm-up. **Warm-up off** (what `f4ff7927`
>   did): `bottom-clearance-check@1/8` **FAIL**, 448.7 s, `wordsmith: waitFor: Timeout 90000ms exceeded`, 10 of 11 games
>   measured. **Warm-up on**: `bottom-clearance-check@1/8` **pass**, 477.2 s (the guard's warm-up took 199.2 s, logged in
>   `guard.log`); the same check also passed at 60 % CPU twice (649 s and 658 s, warm-up 270 s). (A first attempt to
>   reproduce on `f4ff7927` used today's guard, because the runner and guard are always read from the clone you start
>   the script in, not from the commit under test; the warm-up switch is what isolates it.) Nothing else changed in
>   play6: `touch-highlight-check` pass at every setting. **A second risk, not fixed (a proposal, see "Proposals for Joe"):
>   `screen-bottom-check` hit run-checks' 300 s limit in all four slow runs here, and took 258.5 s on the laptop.**
>   Joe: please re-run `bash scripts/full-suite-local.sh <this PR's head> --only play6` and send the same report.
> * **Step 3: fix written.** The guard now warms each fresh dev server before it lets
>   the check in: it opens `/practice?game=wordsmith` in a headless Chromium of its own, on vite's private port, and holds
>   the check's connections until the Ready button shows, so the cold first deal is paid *before* the check's 90 s waits
>   start (same work, done first; no check line changes). It says how long it took in `guard.log`
>   (`warm-up: wordsmith's first deal ready after N s`), and if it cannot (no browser, a failure) it lets the check in
>   cold and says so. `vite-guard-check` covers it (stand-in Playwright). Next: prove it with `--only play6` in a 6 GB
>   cgroup *and* a CPU limit slow enough to reproduce the laptop.
> * **Step 2: cause found and reproduced.** Not memory and not a stopped server: the **cold first deal**. A fresh dev server
>   compiles its whole generator graph on the first practice deal; `bottom-clearance-check` warms up only the Practice
>   *list*, so that compile lands in game 1's fixed 90 s wait. Timed on a guarded lean server, 6 GB: 4 cores, no limit:
>   list 34 s, first deal **42 s**, later games 2–3 s; with the CPU limited to 60 % of a core: list 103 s, first deal
>   **121 s** (over 90 s), later games 12 s. So game 1 times out, game 2 queues behind the same compile and times out
>   too, and games 3 on pass: the laptop's exact picture (`wordsmith`, `symscan`; 9 of 11 measured). The laptop took about
>   twice as long as the 6 GB test here for the other checks, which is all it takes. Fix next: warm the first deal before
>   the check begins (in the guard, so no check line changes).
> * **Step 1.** Joe's laptop run of `--only play6` on `f4ff7927` (5.8 GB Linux, 8 GB swap, heap limit 2816 MB, guard on)
>   **FAILED**: `screen-bottom-check` and `touch-highlight-check` passed (4 min 18 s and 2 min 30 s, about twice the
>   time of the 6 GB test here); `bottom-clearance-check@1/8` timed out (limit 20 min), and its one re-run alone failed
>   after 7 min 54 s with 9 of 11 games measured: `wordsmith` and `symscan` (the first two games) hit the check's own
>   90 s wait. **No dev server stopped** (the guard logged no restart, the lean config applied), so this is not the
>   out-of-memory death the draft fixed; it is the server being too slow, most likely its cold start on a slower machine.
>   Cause not yet proved; being reproduced with a CPU limit. The settings below are unproven on a machine this slow.


**Status: a draft.** It exists only while GitHub Actions is locked (billing). When Actions runs again, the **Full suite**
workflow (`.github/workflows/full-suite.yml`) is the only way again, and the `ready-to-merge` label starts it.

`scripts/full-suite-local.sh` runs the same browser checks as that workflow, on any commit or pull request, on your
own computer. It does not touch your working copy, push anything, merge anything or deploy anything, and it reads no
secret. When it finishes it prints one table and saves it, so you can paste it to the merge captain.

## When to run it

Run it for a pull request that changes **migrations**, or the logic of **accounts, ratings, payments or scoring**.
The fast checks (the **Checks** workflow) are not affected by the lock on your side: the captain knows how those are
run. The full browser suite is the slow one: 46 shards of headless Chromium.

## What you need (one time)

Your clone `~/joulz` inside **Ubuntu on WSL** (the Ubuntu window, not PowerShell), with `git`, `bun` and `node` installed:
you already have them. Nothing else is needed up front. The first run may stop once and ask you to paste **one** line
that starts with `sudo` (Linux packages: PostgreSQL's programs, a few libraries for the browser, and two small system
tools). It looks like this:

```bash
sudo apt-get update && sudo apt-get install -y postgresql libasound2t64 libnss3
```

Paste what the script prints (the package list differs a little from machine to machine), type your Linux password if it
asks (nothing shows while you type), then run the same command again. This is the only time the script needs `sudo`.
The browser itself (about 150 MB) downloads on that first run without `sudo`, and the installs after it are quick.

## Step by step

1. Open the **Ubuntu** window and go to your clone:

   ```bash
   cd ~/joulz
   ```

2. Get the latest version of the scripts (main must be the branch you are on, with no changes of your own):

   ```bash
   git checkout main && git pull --ff-only
   ```

3. Ask the captain which pull request or commit to run. A pull request number is simplest. First look at what would
   run (a dry run: nothing is installed, nothing runs, about 20 seconds):

   ```bash
   bash scripts/full-suite-local.sh 531 --dry-run
   ```

   Replace `531` by the pull request's number. A commit's id (`98a3e81a`) works in its place.

4. Run it for real:

   ```bash
   bash scripts/full-suite-local.sh 531
   ```

   Leave the Ubuntu window open and let the computer stay awake (Windows: Settings → System → Power → Screen and
   sleep → "Never" while it runs). It prints a line each time a shard starts and finishes, so you can see it moving.
   You can use the computer for other things, but a heavy game or video call will slow it down and can make a
   frame-rate check fail from load alone.

5. When it ends you see a table and a last line, and the same text is saved in
   `~/.joulz/full-suite/<the commit's id>.txt`. Copy the whole table (or that file) and paste it to the merge captain:

   ```bash
   cat ~/.joulz/full-suite/*.txt
   ```

   (That prints every saved result; the newest file is the one you just made, and `ls -t ~/.joulz/full-suite/*.txt | head -1`
   names it.)

## Reading the result

The last line is one of:

* `FULL SUITE PASSED at <commit>`: every browser check passed. Tell the captain.
* `FAILED: <list>`: each entry is the check, its shard and whether it failed or timed out. The captain decides what
  to do; the logs are in `~/.joulz/full-suite/<commit>/logs/` (one file per shard, named `play5.log` and so on).
* `SUBSET PASSED` / `SUBSET FAILED`: you used `--only`. A subset is never a full-suite result.

The table has one row per check: the shard it ran in, `pass` / `fail` / `timeout`, and how long it took. Under the
table, every shard's wall time.

### The standing re-run rule

Some checks occasionally time out only because the computer was busy. So, once all shards are done:

* a check that **timed out before it printed any assertion** gets **one** re-run, alone (nothing else running);
* an `arcade-self-replay-check` part that **timed out together with other checks, with no failing assertion**
  gets one re-run, alone, too.

* on a machine with **under 12 GB** (see "Small machines" below): a check that did **not pass** in a shard where a
  dev server **stopped and was restarted** gets **one** re-run, alone. The server was lost, not an assertion, and the
  table says so. *Approved by Joe, 1 Dec 2026.* A check that fails again on its re-run stays failed.

Nothing else is ever re-run: a check that failed, or that timed out after printing a `FAIL` line, stays failed. The
table says which checks were re-run and what the re-run gave ("timed out first (5.0 min), re-run alone: pass"). A check
that fails again on its re-run stays failed.

## Carrying on after a crash or a restart

*Added 24 Dec 2026.* Every shard that passes is written down at once, for the exact commit it ran on
(`~/.joulz/full-suite/<commit>/passed/<shard>.quick.json`). If the run stops (window closed, WSL out of memory, power cut),
**give the same command again**: the shards that already passed on that commit are not run again, the run goes on with the
one that was cut short, and the table shows the carried-over ones with the time they passed. A crash costs one shard, not
the night.

* It counts only for the **same commit**, the same depth (quick or `--full`) and exactly the same checks in the shard.
  One new commit on the branch and everything runs again: a pass is a pass for that commit only.
* Only a shard whose checks **all** passed is kept. A failed or timed-out one runs again, whole.
* `--fresh` runs every shard, whatever passed before.
* When nothing is left to run, the command prints the full table and `FULL SUITE PASSED at <commit>` in a few seconds.

## Known failures (pre-existing; not caused by the runner)

*24 Dec 2026: the list found on `096165ac` is in `docs/checks/suite-speed-dec24.md`.*

*Recorded 1 Dec 2026, for the merge captain's reading of Wednesday's run.* These two checks fail on the base commit
`e295fed3` itself, with and without the small-machine settings and with the same numbers each time, so a `FAILED:` line
naming only them (both in shard `play21`) is **pre-existing**, not something the run or the PR under test introduced.
They are on Joe's clean-up list. If either one passes, or a **different** check fails, that is news: report it.

| Check | What it reports on `e295fed3` |
| --- | --- |
| `battery-check.ts` | `FAIL parked: locked room arena (Waiting for other players): 1.8 rAF fps, 4.2 drawn fps … (at most 1.5 and 4)`. Every other line passes. |
| `first-impressions-screens-check.ts` | `FAIL offline, play (…): Captain Joulz's picture loaded` at 390×844, 414×896 (home-screen app), 375×667 and desktop 1440×900: 4 of 425 screen checks. |

A shard with only these two failing is not a reason to re-run it: the standing re-run rule never re-runs a plain failure.

## Proposals for Joe

*1 Dec 2026.* `scripts/run-checks.ts` is shared with CI, so changes to it are written out first.

1. **`screen-bottom-check.tsx` is close to the 300 s default on a slow machine.** It took 128 s here, **258.5 s on the laptop**
   and over 300 s (killed, "timeout") in four runs here with the CPU limited to 60–80 % of one core. A timeout is re-run
   once alone by the standing rule, which runs just as slowly, so on a slower night it would fail twice.
   **Done, option B, approved by Joe on 1 Dec 2026** ("Changed with Joe's approval, 1 Dec 2026" in the file): the default
   limit is `DEFAULT_TIMEOUT_MS * (Number(process.env.JOULZ_TIMEOUT_SCALE) || 1)`, and `full-suite-local` sets
   `JOULZ_TIMEOUT_SCALE=2` on machines with under 12 GB usable (printed in the header). Checks with their own limit in
   `TIMEOUT_OVERRIDES` are not scaled. CI never sets it.

## Options

| Option | What it does |
| --- | --- |
| `--dry-run` | Lists the shards and checks that would run. Installs and runs nothing. |
| `--fresh` | Runs every shard again, also the ones that already passed on this commit ("Carrying on after a crash"). |
| `--page-jobs N` | How many of the **page shards** (`play-theme-*`, `play-nowrap-*`, `play-page-*`: every check in them draws the bundled test page) run at once. They need no dev server and little memory, so the default is higher than `--jobs`: one per 2 cores and per 1.25 GB (after 1 GB kept free), at most 8. |
| `--jobs N` | How many shards run at once. The default is chosen from the computer's cores and memory (one per 2 cores and 4 GB). More is faster but may fail the frame-rate checks from load. |
| `--only play5,play6` | Runs only those shards (to re-try one that failed). The result then says SUBSET, never FULL SUITE. |
| `--full` | Full depth for the slow checks, as the workflow's manual "full" box (much slower). |
| `--keep` | Keeps the temporary worktrees afterwards, to look at a failure. |

## Choosing `--jobs` (how many shards at once)

You normally don't need to: with no `--jobs` the script chooses for you and prints the choice ("Safe default: 2
shard(s) at a time"). The rule it uses is **one shard per 2 cores and per 4 GB of memory, whichever gives fewer**
(at least 1, at most 8), because CI gives each shard a 2-core, 16 GB machine.

To work it out yourself, in the Ubuntu window:

```bash
nproc
free -g
```

`nproc` is the cores Linux can use. In the `free -g` output, the number on the `Mem:` line under `total` is the memory
Linux can use. **That is the number that counts, not your PC's RAM**: WSL by default gives Linux half the PC's memory.
(To give it more, create or edit `C:\Users\<you>\.wslconfig` with `[wsl2]` and `memory=24GB`, then run
`wsl --shutdown` in PowerShell and open Ubuntu again.)

| Linux sees | `--jobs` | Roughly |
| --- | --- | --- |
| 4 cores, 8 GB | 2 | about 7 hours for everything |
| 8 cores, 16 GB | 4 | about 3.5 hours |
| 12 cores, 32 GB | 6 | about 2 hours |
| 16 cores, 32 GB | 8 | about 1.5 hours (the most it will run) |

(The times are estimates from the measurements below, not runs.) Going above the safe default is allowed
(`--jobs 3` on a machine that chose 2) but it prints a note: the frame-rate checks (`arcade-play-check`,
`arcade-lowend-check`, `battery-check`) can then fail from load alone. If that is all that fails, run just that shard
again by itself, e.g. `--only play5 --jobs 1`. Going below it only makes the run slower and gentler: use `--jobs 1`
when you need the PC for something else.

## Small machines (under 12 GB): a 6 GB WSL

*Added 1 Dec 2026.* Which checks start a server of their own (found by reading every browser check and what it imports):

| Kind | Checks (shards) | Small-machine handling |
| --- | --- | --- |
| `npx vite dev` of the app itself: the real server, with the real TanStack Start plugins (the memory problem) | `bottom-clearance-check` (play6–play13), `arcade-play-check` (play1–play5; `arcade-play-desktop-check`, play24–play25, runs it), `arcade-device-bottom-check` (play1, 2, 7–10, 19, 20), `arcade-fill-check` (play11–13), `replay-play-check` and `arcade-lowend-check` (play5), `play-tab-shift-check` (play13), `app-shell-check` (play15), `room-e2e-check` (play18), and in play21 `nav-check`, `account-flow-check`, `chat-report-check`, `transitions-check`, `pattern-overhaul-iceslide-levels-check` | the guard: heap limit, lean config, restart and hold |
| vite inside the check's own process, `configFile: false` with only React and Tailwind and the network edge stubbed (a small graph) | `theme-check`, `no-wrap-check` (the 17 `play-theme-*` / `play-nowrap-*` shards), `screen-bottom-check`, `touch-highlight-check`, `arcade-room-practice-check`, `demo-intro-check`, `goal-line-check`, `arena-world-check`, `desktop-layout-check` and others (play3, 4, 6–8, 11, 14, 15, 17–19, 21–25) | none needed: no TanStack Start, none of the cache |
| `vite build`, then the built server | `standard-live-check` (play9), `offline-check` (play20) | none (a one-off build; the heap limit above applies to it) |
| no server | the rest (play12's `chat-notice-check`, `share-check`, `room-16-check` …) | not applicable |

**What went wrong on a 6 GB machine** (reproduced here with `bottom-clearance-check` part 1/8 in a 6 GB memory cgroup):
the dev server grew to **5.3 GB** within a minute of the check's first games and the Linux out-of-memory killer ended it.
The check then saw `Target crashed` (its page) and `ERR_CONNECTION_REFUSED` for every later game: "0 of 11 measured". The
check was fine; the server was gone. Two things made it that big:

1. **TanStack Start's import-protection plugin keeps a Babel syntax tree of every module it has ever transformed**, for as
   long as the server runs (its "transform cache", emptied only when a file changes). V8's sampling heap profiler, run
   on the server while this check drove it, showed 1.8 GB of the 2.7 GB of live memory was `@babel/parser` nodes, 1.7 GB
   of it from `import-protection-plugin/plugin.js` → `buildImportAnalysis`. The big generated banks and data files make
   it worse (a dozen files of 400 to 950 KB, each parsed once per environment). What the plugin does is refuse a client import of a
   server file; the production build (`bun run build`, the CI "build (production)" job) refuses it the same way, and no
   check here asserts it.
2. **The workflow's 8 GB heap limit.** Node does not collect hard until the heap nears its limit, so with 8 GB the server
   simply never tried: 4.4 GB of heap, 5.3 GB resident. On a 16 GB runner that is harmless; on 6 GB it is fatal.

Not the cause: **file watchers** (`fs.inotify.max_user_watches` is 128,412 here and the server's log has no `ENOSPC`; the
script's worktrees are on Linux's own disk, never `/mnt/c`) and a bug in any check.

**What the script does now** when the memory Linux can use (the PC's, or a container's or cgroup's, whichever is less) is
under 12 GB. It prints both on its `Machine:` and `Servers:` lines, and on a bigger machine nothing at all changes:

1. **A heap limit sized to the memory**: half of what one shard may use, never under 2.5 GB (3 GB on a 6 GB WSL; the
   workflow's 8 GB stays where there is the memory for it). Checks that set a bigger limit for their own server
   (`arcade-play-check`: 8 GB; `app-shell-check`, `nav-check` and others: 4 GB) are capped the same way.
2. **A guard in front of every dev server** (`scripts/full-suite-local/`: `npx` and `vite-guard.cjs`). The checks start
   their server with `npx vite dev --port N …`; on a small machine the script puts that folder first on `PATH`, so that
   one call starts the guard instead, and any other `npx` call is the real `npx`. The guard
   * starts vite **without the two import-protection plugins** (a generated wrapper config, `--config`, around the
     project's own `vite.config.ts`; no file in the repository changes). Measured the same way, the server then holds
     about 2 GB instead of 3 GB+ and the same check passes all 11 games; `JOULZ_VITE_LEAN=off` keeps the plugins;
   * **warms the server before the check comes in**: a fresh dev server compiles its whole generator graph on its first
     practice deal (40 s on a quick machine, over 2 minutes on a slow one), and `bottom-clearance-check` warms up only the
     Practice list, so on a slow machine that compile fell inside game 1's fixed 90 s wait and games 1 and 2 timed out
     (the laptop's failure). The guard opens `/practice?game=wordsmith` in a headless Chromium of its own, on vite's
     private port, and holds the check's connections until the Ready button shows. It logs how long that took;
   * owns the port N and passes every connection straight to vite on a private port;
   * if vite is stopped anyway (killed for memory, a heap error), starts it again on the same private port and **holds**
     new connections until it answers, so the check's next page load waits instead of being refused. Every stop is one
     line in `logs/<shard>/dev-server/guard.log`; after six restarts of one server the guard gives up (the check then fails
     as it always did).
   `scripts/vite-guard-check.ts` proves all of it with a stand-in vite (about 12 s, no browser).
3. **One re-run** of a check that did not pass in a shard whose dev server was restarted (the standing re-run rule,
   above), because the failure was a lost server, not an assertion.

The shard line says when a server was restarted ("a dev server was stopped … and restarted 1 time(s)") and the table
repeats it under the totals. If you see that line, tell the captain: it means 6 GB was not enough for something, and the
heap limit and the guard saved it.

**Settings** (environment variables for the one command; none are needed normally):

| Variable | What it does |
| --- | --- |
| `JOULZ_DEV_HEAP_MB=2816` | The dev servers' heap limit in MB (at least 1024). Lower it if a shard is still killed; raise it if a server reports "JavaScript heap out of memory" (`report.*.json` in `logs/<shard>/dev-server/`). |
| `JOULZ_VITE_GUARD=off` | No guard and no lean config (the heap limit still applies). `on` forces them on a big machine. The default, `auto`, is on under 12 GB. |
| `JOULZ_VITE_LEAN=off` | Keep the import-protection plugins, with the rest of the guard. |
| `JOULZ_TIMEOUT_SCALE=2` | Factor on run-checks' default 300 s limit per check (checks with their own limit keep it). Default: 2 under 12 GB, 1 otherwise. |
| `JOULZ_SHARE_SERVERS=off` | Every check starts its own server, as before 24 Dec 2026. |
| `JOULZ_VITE_RESTARTS=6` | Restarts the guard allows one server. |
| `JOULZ_VITE_WARM_GAME=off` | Game whose intro warms each server (default `wordsmith`); `off` = no warm-up. |
| `JOULZ_VITE_WARM_S=420` | The most seconds a warm-up may take; after that the check is let in cold. |

**Give Linux the memory you can spare.** The script is the same on a bigger WSL, which is faster and safer: in
`C:\Users\<you>\.wslconfig` put `[wsl2]`, `memory=8GB` and `swap=8GB`, then `wsl --shutdown` in PowerShell and open
Ubuntu again. Swap is a safety net (a server that spills into it gets slow, and the checks' own timeouts then apply), not
a plan. Only one shard runs at a time on a machine this size (`--jobs 1`, which the script chooses itself).

## What the checks of a shard share

*Added 24 Dec 2026; the measurements are in `docs/checks/suite-speed-dec24.md`.* A shard now runs under
`scripts/full-suite-local/share.ts`, which starts these at most once and hands them to the shard's checks:

| Shared | For | How it stays the same check |
| --- | --- | --- |
| **One dev server of the app** (`npx vite dev`) | the checks that start a plain one (`bottom-clearance-check`, `arcade-play-check` and so on) | The check's own command, port and stop work as before; its connections go to the shard's server. A check that starts its server with other settings (its own database, for one) always gets its own. |
| **One bundled copy of the test page** (`scripts/safe-area-harness.tsx`) | the checks on the list `SHARED_HARNESS` in `scripts/harness-bundle.ts`, each proved there first | The same source, stubs, development React and CSS (rule for rule, in the same order), built once per commit instead of being served as 2,000 separate files on every page load. |

Every check still launches **its own Chromium** and opens its own clean contexts, as it always did, so no page, storage or
cookie passes from one check to another. A production build inside a check (`standard-live-check`, `crash-reporting-live-check`)
runs with fewer threads and a 1.5 GB heap on a small machine (`JOULZ_BUILD_HEAP_MB` sets it): the same files, 3.3 GB instead of
4.5. A check that fails in a shard is never re-run on a shared server: the standing re-run uses the check's own. `JOULZ_SHARE_SERVERS=off` turns all sharing off. CI never uses it.

**To try a small machine on a bigger one**: run the script under any memory cgroup limit (a container started with
`--memory=6g --memory-swap=6g`, or `systemd-run --scope -p MemoryMax=6G -p MemorySwapMax=0` on a systemd Linux). The script
reads the limit and prints it on the `Machine:` line ("limited to 6.0 GB by its container"), sizes the heap and starts
the guard. That is how this was proved (6 GB, no swap, one shard at a time).

## Running several PRs as one batch

The suite runs **one commit**, so a batch of several PRs is run by giving it the one commit that contains them all.
Don't build that commit yourself and never push anything for it: the merge captain makes the combined commit and
tells you its id (or the branch it is on). Then:

```bash
bash scripts/full-suite-local.sh <the captain's commit id or branch name> --dry-run
bash scripts/full-suite-local.sh <the captain's commit id or branch name>
```

If your clone doesn't have that commit yet, the script fetches from GitHub to find it. Prefer the commit id to a
branch name: it is exactly one commit, where a branch name could match an old copy in your clone. The
result is saved under that commit's id (`~/.joulz/full-suite/<id>.txt`), and its first lines say which commit it
ran, so send the whole table back and the captain can match it to the batch. A pass on the combined commit is a pass
for exactly those PRs together; if one more PR is added, the commit changes and the suite must be run again on the new
one. If it fails, the table names the checks, and the captain decides which PR to pull out.

## If WSL refuses the private networks

On the "Private network for each shard" step the script tests that it can give each shard its own network. If it can't,
it prints `not available here: <the reason>`, runs **one shard at a time** and carries on. That is safe, only slow
(about 10 to 13 hours for everything, so use `--only` for the shards that matter, or start it overnight). To get the faster
parallel run, go through these in order, running the script again after each:

1. **`ip` or `unshare` missing**: the script's first sudo line (`sudo apt-get update && sudo apt-get install -y …`)
   includes `iproute2` / `util-linux` when they are missing; paste it and run again.
2. **"Operation not permitted" or "unshare failed" on Ubuntu 24.04**: Ubuntu blocks ordinary users from making private
   networks. Allow it until the next restart of Ubuntu:

   ```bash
   sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
   ```

   To keep it, put the line `kernel.apparmor_restrict_unprivileged_userns=0` in a new file
   `/etc/sysctl.d/60-userns.conf` (`sudo nano /etc/sysctl.d/60-userns.conf`), then `sudo sysctl --system`.
3. **WSL 1 instead of WSL 2**: private networks need WSL 2. In PowerShell, `wsl -l -v` shows a VERSION column; if your
   Ubuntu says 1, `wsl --set-version Ubuntu 2` (use the name shown) converts it. `wsl --update` also fixes an old WSL kernel.
4. **"Chromium reports no network inside the private network"**: the kernel can't make the virtual network cable
   (`veth`). `wsl --update` usually fixes it. Until then the script runs one at a time.

I could not try these on a WSL machine, so if one of them doesn't clear the message, send the captain the exact
`not available here:` line.

## How it works (for the curious)

* The commit is checked out into separate **git worktrees** under `~/.joulz/full-suite/work`, one per shard running at
  once, and removed afterwards. Your clone's files and branches are never changed (a pull request's head is fetched
  with `git fetch origin pull/<number>/head`).
* Dependencies install exactly as the workflow does (`bun install --frozen-lockfile` with the private Lovable cache
  addresses swapped for the public registry for the install only; `bun.lock` is restored and checked).
* Each shard runs `bun .github/ci/run-shard.ts <shard>`, the workflow's own command, with the workflow's settings
  (`CI=true`, the 8 GB Node heap, the dev-server capture, the CI frame-time baseline), so the timeouts and the FAIL
  detection are `scripts/run-checks.ts`'s own. The shard names come from the workflow's own list.
* Several checks listen on fixed ports, and some build into the same folders, which a CI machine never notices because
  each shard has a machine of its own. Here every shard running at once gets **its own worktree and its own private
  network** (a Linux network namespace with only a loopback), so nothing clashes. If a machine does not allow that, the
  script says so and runs one shard at a time instead.
* On a machine with under 12 GB the dev servers' heap limit is sized to the memory and a guard keeps each one alive
  ("Small machines" above). Even then no check, shard list or workflow file is changed by this script.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| `A one-time sudo step is needed` | Paste the one `sudo apt-get …` line it prints, then run the script again. |
| `could not fetch pull request` | The number is wrong, or this clone is not signed in to GitHub. Try the commit's id instead. |
| `the Chromium download failed` | Network trouble; run it again. |
| Only a frame-rate check (`arcade-play-check`, `arcade-lowend-check`, `battery-check`) failed, and other things were running | Run just that shard alone: `bash scripts/full-suite-local.sh 531 --only play5 --jobs 1`. |
| Several things timed out and the computer was slow | Run with fewer at once: `--jobs 1` (see "Choosing `--jobs`"). |
| `Target crashed`, then `ERR_CONNECTION_REFUSED` for every game of a check | The check's dev server was killed (memory). See "Small machines". Look in `~/.joulz/full-suite/<commit>/logs/<shard>/dev-server/` : `guard.log` says whether the guard restarted it, `vite-*.log` ends with its last memory samples. Then run with a lower heap: `JOULZ_DEV_HEAP_MB=2560 bash scripts/full-suite-local.sh <commit> --only play6`. |
| `not available here` under "Private network" | It runs one shard at a time (slow). See "If WSL refuses the private networks" above. |
| The run stopped (window closed, power cut) | Give the same command again: it goes on from the shard that was cut short ("Carrying on after a crash"). A leftover worktree is harmless (`git worktree prune` clears it). |

## How long it takes

*Updated 24 Dec 2026; the measurements and how the estimate was made are in `docs/checks/suite-speed-dec24.md`.*

About a third of the suite was timed before and after the shared servers, on 2 cores and 5 GB a shard:

| | Before | After |
| --- | --- | --- |
| A page shard (`play-theme-*`, `play-nowrap-*`; 17 of them) | 41 to 50 min, one at a time | 24 to 26 min, two at a time |
| `play21` | 115 min | 20 min, and four new shards of 15 to 19 min |
| Other shards | 9 to 23 min | 7 to 22 min |
| The whole suite, **estimated** | about 20 hours | **about 10 hours** on a laptop with 8 GB of memory and 4 cores |

On a machine with more memory more ordinary shards run side by side too ("Choosing `--jobs`"). These are estimates from the
shards measured, not a complete run.

# Running the full browser suite on your own PC (draft, 30 Nov 2026)

**Status: a draft.** It exists only while GitHub Actions is locked (billing). When Actions runs again, the **Full suite**
workflow (`.github/workflows/full-suite.yml`) is the only way again, and the `ready-to-merge` label starts it.

`scripts/full-suite-local.sh` runs the same browser checks as that workflow, on any commit or pull request, on your
own computer. It does not touch your working copy, push anything, merge anything or deploy anything, and it reads no
secret. When it finishes it prints one table and saves it, so you can paste it to the merge captain.

## When to run it

Run it for a pull request that changes **migrations**, or the logic of **accounts, ratings, payments or scoring**.
The fast checks (the **Checks** workflow) are not affected by the lock on your side: the captain knows how those are
run. The full browser suite is the slow one: 41 jobs of headless Chromium.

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

Nothing else is ever re-run: a check that failed, or that timed out after printing a `FAIL` line, stays failed. The
table says which checks were re-run and what the re-run gave ("timed out first (5.0 min), re-run alone: pass").

## Options

| Option | What it does |
| --- | --- |
| `--dry-run` | Lists the shards and checks that would run. Installs and runs nothing. |
| `--jobs N` | How many shards run at once. The default is chosen from the computer's cores and memory (one per 2 cores and 4 GB). More is faster but may fail the frame-rate checks from load. |
| `--only play5,play6` | Runs only those shards (to re-try one that failed). The result then says SUBSET, never FULL SUITE. |
| `--full` | Full depth for the slow checks, as the workflow's manual "full" box (much slower). |
| `--keep` | Keeps the temporary worktrees afterwards, to look at a failure. |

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
* No check, shard list or workflow file is changed by this script.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| `A one-time sudo step is needed` | Paste the one `sudo apt-get …` line it prints, then run the script again. |
| `could not fetch pull request` | The number is wrong, or this clone is not signed in to GitHub. Try the commit's id instead. |
| `the Chromium download failed` | Network trouble; run it again. |
| Only a frame-rate check (`arcade-play-check`, `arcade-lowend-check`, `battery-check`) failed, and other things were running | Run just that shard alone: `bash scripts/full-suite-local.sh 531 --only play5 --jobs 1`. |
| Several things timed out and the computer was slow | Run with fewer at once: `--jobs 1`. |
| `not available here` under "Private network" | The script runs one shard at a time (slow). On Ubuntu 24.04 you can allow it with `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` and run again. |
| The run stopped (window closed, power cut) | Run it again; a leftover worktree is harmless (`git worktree prune` clears it). |

## How long it takes

Measured on 30 Nov 2026 on a 4-core, 16 GB Linux machine, two shards at a time (the default there), on main 98a3e81a:

| Shard | Checks | Wall time |
| --- | --- | --- |
| `play6` | 3 | 8 min |
| `play17` | 5 | 9 min |
| `play-nowrap-1` (the 9 `play-nowrap-*` shards are alike) | 7 | 23 min |
| `play21` (the big catch-all) | 20 | 37 min |

All of these passed. The `play-theme-*` shards are about the size of the `play-nowrap-*` ones, and the other
shards are mostly 8 to 15 minutes. That adds up to roughly **11 hours of shard time for all 41 shards**: about
**5 to 6 hours at two at a time** on a 4-core machine, and roughly half that on an 8-core one (`--jobs 4`). So start it
in the evening, or run only the shards that matter with `--only` (a subset result is labelled as such). This is an
estimate from the shards measured above, not a complete run.

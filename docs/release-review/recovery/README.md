# Joulz recovery review · c6dff0c764afd488b29c560fc6bb427e1d60fe67

**Hold release. Preserve this diagnostic baseline.** [All 304 outcomes](inventory.tsv) · [Every non-pass and follow-up](register.md) · [Visual evidence](visual.md) · [Decision and rerun plan](decisions.md)

## Accounting

I matched each shard and exact check suffix to the quick-depth plan at the diagnostic commit. I used the shard result files as the entry ledger, checked the raw logs separately and compared all 210 lines of the resumed summary. The interrupted part has no final summary. The directory keys in both parts and the resumed report name this SHA. The archive cannot certify the bytes loaded by every process.

| Evidence | Planned rows represented | Pass | Fail | Timeout |
|---|---:|---:|---:|---:|
| First run, five completed shards | 94 | 55 | 38 | 1 |
| Resume, 36 completed shards before isolated retries | 210 | 138 | 72 | 0 |
| Resume after isolated retries | 210 | 139 | 71 | 0 |
| Combined final | 304 | 194 | 109 | 1 |

41/41 planned shard inventories exist, including the full replacement for play-nowrap-5. The former play16 work is split into named theme and no-wrap shards. 304 unique planned entries, no missing final rows, no duplicate final keys and no final “not run”. A failed import or aborted browser can still have a complete result row. The 110 non-passes span 39 check files. Only three specific checks had been predicted as risks. The laptop’s puzzle-frame result stopped earlier than predicted.

* The severed play-nowrap-5 log ends inside @59/96. @5,14,23,32 passed. @41 failed on two page crashes then passed on resume. @50 failed twice, with extra crashes on the first attempt. @59 has no initial verdict. Resume covered all eleven. Do not add the partial log to the final ledger.
* Five runner retries were recorded. play8 bottom-clearance @3/8 recovered. play8 arcade-device-bottom @7/8 and arcade-room-practice @3/3, play2 arcade-play @2/5 and arcade-device-bottom @2/8 stayed red. The room/practice retry progressed from a closed browser to measurable Fission failures. There were also internal page-load retries for Tessellate and Labyrinth.
* Across raw wrapper logs there are 315 completed attempts (198 pass, 116 fail, 1 timeout), plus the unclosed start. This reconciles to 304 + 6 earlier completions + 5 isolated repeats. The transitions timeout is in play21. No final retry phase for the interrupted run is visible. Its failed entries did not receive the same opportunity for automatic recovery.
* Archive SHA-256 is `2b2e10ea2eaa25bd76c3f17dbf991e84572254beb69aeacb734b25dcb426d72f`. No personal paths, raw laptop logs or database contents are needed in this packet.

## What the laptop evidence establishes

The guarded server restarted 12 times, three in play21, one in play2, six in play8 and two in play18. Eleven SIGSEGV and one SIGILL. Separately, the goal-line @1/3 Bun process segfaulted and bottom-clearance @4/8 records Chromium signal 4. There is no evidence here of an OOM kill. The resumed report sees 6 GB under WSL, 2816 MB server heap, default timeout doubled. A low-memory configuration can amplify stalls. It cannot explain deterministic CSS changes.

**Source integrity is the first gate.** All 18 syntax failures show the identical fragment `[20,21ckpar3]` in blockPartyBank.server.ts at 102:266. Git and the isolated copy both read `[20,21,27,33]`. This proves the diagnostic read diverged. It does not locate corruption in RAM, storage, Git, the temporary slot or Bun. Do not regenerate the bank. The crashes across different executables and prior host history justify a stable second host or a host integrity check before another expensive run.

## Failure groups

18 primary investigation groups account for the 110 rows. These are triage groups, not a claim that exactly 18 independent bugs exist. One contract affects several families and one entry can report multiple defects. Classification is provisional where evidence is incomplete.

* **54 retirement** — 52 directly evidenced plus two probable launches. The 28 no-wrap and 24 theme partitions contain 58 retired-route timeouts (15 Eagle Eye, 15 Tally, 13 Cryptogrid, 10 Operator, 5 Brimful) plus two unrelated page crashes in the same rows. None reports measured wrapping, contrast or target-size failure. Practice deliberately sends retired deep links to Games. The low-end list puts Ball Tracker immediately after the successful Tilt passes. Desktop geometry includes Cryptogrid after Box Six. Neither failed locator names its game, so trace before changing.
* **22 infrastructure or execution failures** — 18 divergent reads and four process/page losses. Standard-live reports 13 closed-context errors in practice. This does not demonstrate 13 game failures. Repeat the check intact, including the 19 room rounds.
* **17 likely outdated expectations and 6 measuring defects** — the arcade, geometry, HUD, goal and celebration contracts in the register. Several include real visual risks. Classification does not approve a new standard.
* **11 unexplained or mixed** — nine unassigned and two with measured live discrepancies. Flood moves, Double Take loses answer height and Flow loses cell radius. The latter two occur together in one entry. Hold them as production risks even though some component files match their approved branches.

No newly introduced gameplay or scoring regression is established. There are reproducible visible failures against existing standards. Flood’s motion is a real observed defect, with the exact trigger under investigation. Keep the Fission edge, Meteor and Blockzone seams, Roofbound reduced motion and answer dimensions open until adjudicated. Neither changing thresholds nor changing fixtures wholesale is justified.

The repeated a.json and e.json in all 46 result directories are two byte-identical sets of five unrelated results copied across directories. None is a new browser attempt. I excluded these 460 stale row copies. The source of those files is not established by the archive.

**Plan overlap.** play17 schedules goal-line-check.ts three times with different @k/3 suffixes. The pinned implementation only parses --shots and loops the same four games and three widths every time. Parts 2 and 3 therefore duplicate the six missing goal-line results exactly. Part 1 segfaulted. An independent full goal-line check reproduced the same six failures. Retain all three rows in the official total. Do not treat the duplicated measurements as independent evidence or silently remove the scheduled entries.

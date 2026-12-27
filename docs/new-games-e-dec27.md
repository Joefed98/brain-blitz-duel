# Two new games (27 Dec 2026): Who Blows First and Stampede

Joe picked both from the idea rounds. Pitches: `docs/design/new-games-dec26/` on PR 986; mockups on PRs 1003 and 1005.
**Status: in the big batch as Practice only (Joe, 27 Dec 2026): no room, Ranked match, Daily or tournament deals either.** Built sheets beside the mockups, every difference listed:
`docs/design/build-sheets-dec-2026/blowfirst/` and `.../stampede/`. The names need Joe's adviser before launch.

| | Who Blows First | Stampede |
| --- | --- | --- |
| Id and stamp | `blowfirst`, `blowRev: 1` | `stampede`, `stampedeRev: 1` |
| Where it sits | Number | Arcade, Action |
| Rules and scoring | `src/lib/duel/blowFirst.ts`, `src/lib/duel/standard/blowFirstRules.ts` | `src/lib/arcade/stampede.ts`, [arcade standard](arcade-standard/stampede.md) |
| Levels | `src/lib/duel/blowFirstLevels.ts` | `src/lib/arcade/stampedeLevels.ts` |
| Proof | `scripts/blowfirst-check.ts` (300 deals a level at 200) | `scripts/stampede-check.ts` (120 deals a level at 200) |
| Model players | `scripts/blowfirst-players.ts` | `scripts/stampede-players.ts` |

## What the build changed from the pitches

**Who Blows First**
- Scored on the puzzle finish rule: 150 for clearing the rack, up to 50 for nerve, less 5 a slip. The mockup's box split 200 as 80, 90 and 30.
- A wrong cut puts out a lamp, as a blast does. Without that, tapping every socket cleared the rack for 150 at every level.
- The clock is 88 beats.
- **Calls** (after Codex's review, PR 1015): two bombs are ringed and the first tap names the one that blows first. 20 of Nerve's 50.
- The bomb that goes first is as often on the left as on the right.
- The mockup's cables are gone (a cooling spine in their place), so nothing in it reads as Bomb Defusal's wires.

**Stampede**
- Failing a wall ends the run, and one man in five of a squad that clears it runs on, so a big squad never coasts.
- Some rows have three gates.
- Most rows have a gate with a limit, and every gate shows how many are heading for it (after Codex's review, PR 1015).
- Men picked up on the road are a scored part. A gate pays by how close the men left past the next saw or mob are to the best.
- Nothing pays on a stretch nobody steered.

## Codex's review of the sketches (PR 1015), checked against this build

| Fault | True of the build? | Now |
| --- | --- | --- |
| Who Blows First: the earlier bomb always on the left | Yes, in the opening pair | Either side, by the seed |
| Who Blows First: cutting only at the limit scores 200 | Yes, 200 at every level | Never finishes: median 20, 12, 10, 13 |
| Stampede: touching nothing scores 125 | No, it was already 0 | 0 |
| Stampede: one tap, then nothing | Yes, up to 126 | 5 at most |
| Stampede: any split gives the same answer | In part: a man or two to one gate was always right | Limits: that habit scores 135 to 148 with perfect hands |
| Stampede: gates pay whatever happens next | Yes | Paid on who is left past the saw or mob after them |

## Their own settings (Joe, 27 Dec 2026)

Who Blows First is an olive ammunition crate in hazard yellow; Stampede is a sunlit canyon in sand and terracotta. Look only.

## Left for after Joe's view

- The staged intro demos (the intro shows its still picture for now).
- Every sound is a silent slot until recorded (`docs/sound-cues/blowfirst.md`, `stampede.md`).
- The new practice challenges pay no coins: coin amounts are Joe's.

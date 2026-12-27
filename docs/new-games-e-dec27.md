# Two new games (27 Dec 2026): Who Blows First and Stampede

Joe picked both from the idea rounds. Pitches: `docs/design/new-games-dec26/` on PR 986; mockups on PRs 1003 and 1005.
**Status: built, not signed off.** Built sheets beside the mockups, every difference listed:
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
- The mockup's cables are gone (a cooling spine in their place), so nothing in it reads as Bomb Defusal's wires.

**Stampede**
- Failing a wall ends the run, and one man in five of a squad that clears it runs on, so a big squad never coasts.
- Some rows have three gates.
- Easy and Normal show the count each gate would leave; Hard and Expert don't.
- Men picked up on the road are a scored part, and the pay for a gate is by how close the split was to its best.

## Left for after Joe's view

- The staged intro demos (the intro shows its still picture for now).
- Every sound is a silent slot until recorded (`docs/sound-cues/blowfirst.md`, `stampede.md`).
- The new practice challenges pay no coins: coin amounts are Joe's.

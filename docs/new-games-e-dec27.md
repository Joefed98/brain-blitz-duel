# Two new games (27 Dec 2026): Who Blows First and Stampede

Joe picked both from the idea rounds. Pitches: `docs/design/new-games-dec26/` on PR 986; mockups on PRs 1003 and 1005.
**Status: in the big batch as Practice only (Joe, 27 Dec 2026): no room, Ranked match, Daily or tournament deals either.** Built sheets beside the mockups, every difference listed:
`docs/design/build-sheets-dec-2026/blowfirst/` and `.../stampede/`. The names need Joe's adviser before launch.

| | Who Blows First | Stampede |
| --- | --- | --- |
| Id and stamp | `blowfirst`, `blowRev: 2` (1 until 30 Dec 2026) | `stampede`, `stampedeRev: 2` (1 until 30 Dec 2026) |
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

## Rev 2 (30 Dec 2026)

**Who Blows First, one rule: a late grace.** A bomb whose number has run out blows 100 ms after the beat, not on it. Until then a tap still
cuts it on its last beat for the full 3, and a call that closes on a beat can still be named for as long. The player saw the last
number, so a tap a few hundredths late was a fair cut called a blast. While it hangs it keeps its last number and burns white, and it
never makes another bomb the wrong one to cut. The server walks the same rule from the log alone. The bombs, calls, beat, pay and
points are revision 1's, dealt from the same seeds; the clock's very last beat has no grace.

Revision 1 (or no stamp) blows on the beat, as before: `scripts/fixtures/blowfirst-rev1.json` holds 56 logs graded by the tree before
the change. `scripts/blowfirst-polish-check.ts` proves 300 deals a level at 200 through the server at revision 2.

**Drawn differently, on both revisions:** the bombs sit back so the numbers and the plates (a quarter wider, a third taller type) read
first; both rails of the crate flare on each beat and drain to the next; a call lands on its two bombs and the rest of the rack
falls back; a right name throws a gold ring; last-beat cuts in a row are counted; a lamp lost flares red as it dies, with the
words “1 lamp out”; a burnt socket keeps the number and the step that blew it (“8 −8”). Only Easy warms a bomb with two beats left,
because only Easy may show how near its end a bomb is: on the other levels every bomb is as quiet as the next. Climbing bombs are
orange, as the help says; red is for danger.

**Stampede:** [its own page](arcade-standard/stampede.md#rev-2-30-dec-2026).

## Their own settings (Joe, 27 Dec 2026)

Who Blows First is an olive ammunition crate in hazard yellow; Stampede is a sunlit canyon in sand and terracotta. Look only.

## Left for after Joe's view

- The staged intro demos (the intro shows its still picture for now).
- Every sound is a silent slot until recorded (`docs/sound-cues/blowfirst.md`, `stampede.md`).
- The new practice challenges pay no coins: coin amounts are Joe's.

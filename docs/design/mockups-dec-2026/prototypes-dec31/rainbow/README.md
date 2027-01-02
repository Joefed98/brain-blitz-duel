# Rainbow Bridge: the pluck (rough prototype, 31 December 2026)

A small playable page that tries the agreed idea in `docs/build-dec-2026/races-final-dec31.md`: a line is firm unless
the player makes it spring. It is a prototype only. Nothing in the app imports this folder, no app file or check was
changed, and its numbers are its own (plain decimals, not the app’s whole-number engine). **Nobody has played it on a
phone yet.** It has only been played by a script’s touches in a phone-sized Chromium window.

## The rules in it

- **Firm.** A landing keeps only the speed that runs along the bridge. No bounce, no flex, nothing hidden. The beads
  show the roll before Drop: the whole way on Easy, less on harder levels, and all of it after two misses.
- **Pluck.** After Drop, any touch pulls the bridge the coin will reach next. Distance is pull, sideways is lean (to 48°,
  less near a bridge’s end), letting go as the coin lands throws it. It costs no ink.
- **Longer bridges pull further.** None at 28 px, full at 200 px. Without this a dab of ink solved every drop.
- **Timing.** Full strength within 8, 6, 5 or 4 ticks of the landing (Easy to Expert; a tick is 1/60 s). Early fades to
  nothing over the next 12 ticks, late fades to 30% over 18.
- **The coin rattles in the spout** for 34 ticks after Drop, so there is time to get a thumb down.
- **Six drops, 75 s:** ramp, gap, pot above, moving pot, birds, two bridges. Every deal is worked out before it is shown:
  the gap, moving and bird drops have a pluck answer and a rolling one needing at least 1.35 times the ink; the pot
  above has no rolling answer; the last has no answer with one bridge.
- **Score as today, out of 200:** 20 a coin, up to 8 a drop for ink (full at the goal, none at twice it), up to 32 for
  speed once all six are in. Full speed needs 45, 44, 40 or 36 seconds left.

## The three holds tried

| Hold | How it works | Verdict |
| --- | --- | --- |
| **Anywhere** (kept) | Touch any empty part of the screen and pull. A cord joins the bridge to a dial round the thumb. | The thumb never has to cover the landing, and there is nothing to find or miss. |
| A ring | A ring hangs 92 px below the bridge. | Clear of the landing, but one more small thing to hit while the coin falls. |
| The bridge itself | Thumb on the line. | The most natural idea, but the thumb sits on the landing just when the timing matters. |

All three are on the start sheet (“Hold”). The choice is by reasoning and pictures, not by thumb: the made-up players
also favour “anywhere”, but only because they were told a hidden landing costs timing, so that is not proof.

## Made-up players

40 deals a level, the same for all three, from `sh tools/run-players.sh <folder>`. Their errors are guesses about
people (a beginner’s let-go is about 0.1 s out, a strong player’s 0.03 s), so read the gaps, not the exact scores.

| Level | Beginner | Average | Strong | All six in: beginner / average / strong |
| --- | --- | --- | --- | --- |
| Easy | 125 | 174 | 194 | 30% / 95% / 100% |
| Normal | 118 | 172 | 193 | 15% / 98% / 100% |
| Hard | 98 | 168 | 190 | 8% / 93% / 100% |
| Expert | 95 | 159 | 187 | 3% / 70% / 100% |

- **First drop:** every beginner who looked at the beads passed it, nearly always first go. A careless one, drawing any
  slope toward the pot without looking, passes first go 71% of the time and within three goes 98%, on every level.
- **Never plucking:** all strengths stop at drop 3 with 46 to 51 points.
- **The hard step is the last drop:** of the beginners who reach it, 13% to 33% pot it.

## Different from the brief or from today’s game

- Off centre: moving the thumb sideways slides the bend along the bridge, so the throw leans that way. The player does
  not have to pick the spot on the line first (a choice, not something tested against the other way).
- The pull is read 45 ms before the thumb lifts, so a thumb slipping as it leaves does not spoil the throw.
- Lines stay after a miss (today they clear), so the same bridge can be plucked again.
- No drawing while the coin is in the air: a touch then always means pull. Today’s live drawing would fight the pluck.
- “Two bridges” is dealt so that a firm roll and then one pluck answers it. A second pluck is allowed, never needed.
- The clock waits while a coin goes into the pot.

## Files

`sim.js` rules, `play.js` page, `deal.js` deals off the main thread, `art/` copies from the app; the sounds are read
from `public/sounds/`, so serve the page from the repo root. Tools, run
from this folder unless said: `tools/shots.mjs <outdir> [WxH] [level] [#grip-ring|#grip-bridge]` plays a round by touch and takes
pictures, `tools/fits.mjs <outdir>` tries four phone sizes and the switches, `tools/run-players.sh <folder>` runs the
players (about two minutes), `tools/bake.mjs` remakes `art/` (from the repo root).

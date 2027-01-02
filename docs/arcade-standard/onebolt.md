# One Bolt (`onebolt`, `boltRev` 1), Action

## boltRev 2 (the finger draws the line, 30 Dec 2026)

Rooms deal **`boltRev 2`** (`BOLT_REV_DRAW`). Joe on a phone: "it is hard to actually draw the lines." On boltRev 1 the thumb bent a bolt
that never stopped; now the finger draws a line in the hall and the bolt runs along it. Halls, charge, domes and score are boltRev 1's.

- **Draw:** a drag lays points in the hall (inputs carry the place, world px). The bolt follows, faster the further it is behind, and
  waits at the fingertip with its charge still running down. **Let go** and it finishes the line, then strikes on from the end.
- **Forgiving where a fingertip is blunt:** a point within 18 px of a bare robot's edge is laid through it; one on a post goes round
  it; one past a wall stops short; a strike that would only just miss (about 8 degrees) leans in.
- **A bounce cuts the line**, and the next touch starts one from the bolt.
- **Stuck:** a bolt that has bounced off a dome without striking gets a line of text saying how glass breaks (picture only).

**The proof.** 120 seeds a level, built by `bun scripts/onebolt2-deal.ts` with their winning logs in `scripts/fixtures/onebolt2-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals boltRev 1 as before.

Born on the standard, 27 Dec 2026. One bolt of lightning, a hall of robots, one stroke to wire them all. Pitch and mockup: PR 1005; its colours are
steel grey and electric yellow (Joe, 27 Dec 2026). **Practice only** (`docs/roster-moves-dec26.md`).
Sim `src/lib/arcade/onebolt.ts`, levels `oneboltLevels.ts`, art `onebolt.renderer.ts`, stage `src/puzzles/onebolt.tsx`.

## The run

- **75 seconds**, five halls on Easy and six on the others. The bolt never stops once it is launched.
- **Hold and drag anywhere** to bend the bolt (it turns at the level's rate, it never snaps). **Let go to strike**: dead straight and
  1.7 times as fast until you touch again, using charge half as fast again. Touching without dragging holds the heading.
- **Only a strike breaks a glass dome.** A steered bolt bounces off it. On Hard and Expert half of each dome is steel, which nothing
  breaks: the strike has to come in from the glass side. On Expert the steel turns.
- **Charge** drains all the time. Each robot wired gives half of it back and makes the bolt faster; each bounce costs 14 %. At nothing the
  bolt dies and the hall starts again, laid out the same, with a spare bolt. No spares left ends the run.
- Wire every robot in one stroke and the hall blows, in the order it was wired.
- **The first hall teaches the level.** A plain robot always stands on the launch line, so a straight launch wires it. Then a choice: a close
  turn one way or a long diagonal the other. The diagonal is open on Easy, has a dome on Normal, a dome with a post behind it on Hard (the
  thumb has to come back down) and two domes ending in a corner on Expert.
- No hall that clears itself after a straight launch is ever dealt.

## Score

| Part | Max | How |
|---|---|---|
| Robots (core) | 130 | an even share for each robot blown up, and for your best line in the hall you are on |
| First bolt | 40 | an even share for each hall cleared with its first bolt |
| Speed | 30 | every hall cleared, full inside par, to 0 at the buzzer |

## Levels: each asks for one more skill

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| New | steer, strike one dome | posts, patrols, two domes | half-steel domes: angle the strike | the steel turns: time it too |
| Robots a hall | 3 to 7 (25) | 4 to 10 (40) | 5 to 11 (46) | 5 to 13 (54) |
| Domes, posts at most | 1, 0 | 2, 2 | 3, 3 | 4, 4 |
| Aim line | 190 px | 110 px | none | none |
| Spare bolts | 5 | 4 | 5 | 5 |
| Par | 28 s | 34 s | 40 s | 47 s |

Normal, Hard and Expert fly the bolt at the same speed and turn: the levels add skills, not pace. The aim line is drawn only.

## The deal and the proof

120 seeds a level (`oneboltDeal.server.ts`, built by `bun scripts/dec27-deal.ts onebolt`), all 480 taken to exactly 200 through the
phone's encode and the server replay by a player that plans each hall ahead and never moves its thumb more often than every four
ticks, and keeps it up or down for at least eight ticks each time (`scripts/onebolt-lib.ts`). A patrol always stops at least 4 px short of anything it could reach.

**Scripted players** (medians, 16 deals; not people): each sees late, aims a little wide and steers in steps, the great one least.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Straight launches only | 5 | 3 | 2 | 2 |
| Masher | 5 | 3 | 5 | 2 |
| Beginner | 188 | 88 | 31 | 7 |
| Good | 199 | 193 | 124 | 111 |
| Great | 200 | 199 | 180 | 145 |

Checks: onebolt-check (this page), arcade-standard-check, arcade-self-replay-check (four entries at the end of its list).

# The signed Sports redesigns (gallery #715 round 3), built Dec 2026

Three Sports games rebuilt to Joe's signed round-3 mockups on branch `claude/affectionate-davinci-bqok2k`, one commit
each: Curl Champ (`curling`), Crazy Golf (`minigolf`), Cue Ball (`pool`). Each got one new stamp, a 3D view through
`src/lib/three` (off by default, like every 3D view: `?3d=<type>` in development, `THREE_ENGINE_GAMES` to switch on)
with the 2D renderer as the fallback and the same signed HUD in both, in-world win and loss finishes, and proofs that
older stamps replay exactly (a legacy fixture recorded on main bf811eed) and that **every dealt deal at every level
reaches 200 through the server replay**. The header and the reveal are PR #760's (not merged here).

Check lines this needed, all applied with Joe's approval (19 Dec 2026): [`check-lines.md`](check-lines.md), with the
exact OLD/NEW of every line, a section a game (Cue Ball poolRev 7 has its own).

| Game | Stamp | Parts (sum 200) | Signature | Build notes | Sheets | Rules in full |
| --- | --- | --- | --- | --- | --- | --- |
| Curl Champ | `curlRev 5` | Stones 150 + Takeouts 50 | the red team throws seeded reds between your stones (path shown 1 s first); sweeping is taps on the ice | [curling.md](curling.md) | `screenshots/sports-build-dec-2026/curling/` | `docs/arcade-standard/curling.md` "curlRev 5" |
| Crazy Golf | `golfRev 5` | Holes 120 + Par 40 + Under par 20 + Speed 20 | landing surfaces for chips (absorb, spring shortcut, deflect); par from strong play | [minigolf.md](minigolf.md) | `screenshots/sports-build-dec-2026/minigolf/` | `docs/arcade-standard/minigolf.md` "golfRev 5" |
| Cue Ball | `poolRev 7` (poolRev 6 with the gallery's bigger ball, 19 Dec 2026) | Your balls 140 + Black 10 + Pots in a row 30 + Position 20, less a foul (Easy 3, Normal 5, Hard 8, Expert 10) | position zones: a clean pot that leaves the cue ball in the zone set for your next ball | [pool.md](pool.md) | `screenshots/sports-build-dec-2026/pool/` | `docs/arcade-standard/pool.md` "poolRev 7" and "poolRev 6" |

## Keep / cut / change

**Curl Champ (curlRev 4 → 5).** Kept: Stones by closeness and the count rule, the power bar with its HOUSE zone, the
start slide, In / Out, the aim line (now short and dotted), the levels. Changed: Takeouts 20 → 50 and the thrown reds
count; sweeping → taps on the ice; the house inset top left (tap to aim); reds 1–2 placed, the rest thrown during the
end. Cut: Red ring (20) and Holding shot (10), side brushing.

**Crazy Golf (golfRev 4 → 5).** Kept: the chip, windmills, castles, tunnels, loops, water and sand, the levels, Under
par, Speed. Changed: par is the strong player's score (and the stroke limit par + over moves with it). Added: landing
surfaces and the spring shortcut. Cut: the redundant boulders, bunkers and swells (`V5_CUTS`).

**Cue Ball (poolRev 5 → 6 → 7).** poolRev 7 (19 Dec 2026, round 2: "the balls are bigger") is poolRev 6 with the
sim's ball at the gallery's size (8 → 8.73 px, 2234 units), re-proved on 59 of the 60 layouts. Kept: your set, the core (28 a ball, full at five), the black last, Pots in a row, spin,
the 90 s clock, the scratch's 5 s, Easy's black at five and long preview. Changed: fouls cost less (3 / 5 / 8 / 10, was
5 / 10 / 10 / 15); the aim line ends at the first ball in a ghost ball at Normal, Hard and Expert. Added: position zones
and the Position part. Cut: Speed (the fifth-pot clock), the NOW THE BLACK banner and the big banners over play.

## Proofs (new checks, each run 10 times with `repeat-check`)

| Game | Stamp check | 3D bounds check |
| --- | --- | --- |
| Curl Champ | `curling-v5-check` | `three-curling-check` (worst 0.42 px) |
| Crazy Golf | `crazy-golf-v5-check` | `three-minigolf-check` (worst 0.18 px) |
| Cue Ball | `pool-v6-check`, `pool-v7-check` | `three-pool-check` (balls drawn 15 % bigger than each revision's sim ball, worst 1.45 px past it) |

Each game also has a new last entry in `arcade-self-replay-check` (`curling/v5`, `minigolf/v5`, `pool/v6`), one run of
its new stamp appended to `scripts/fixtures/replay-runs.json`, and its arcade-standard entry moved to the new stamp.

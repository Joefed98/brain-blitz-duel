# Hit Me (`hitme`, `hitRev` 1), Cards & Board

Born on the standard, 27 Dec 2026. Blackjack against an air raid: four guns, one deck, every 21 fires. Pitch and mockup: PR 986
(`docs/design/new-games-dec26/`); its
colours are deep green felt and gold (Joe, 27 Dec 2026). **Practice only** (`docs/roster-moves-dec26.md`). Sim `src/lib/arcade/hitme.ts`, levels `hitmeLevels.ts`, art `hitme.renderer.ts`, stage
`src/puzzles/hitme.tsx`.

## The run

- **75 seconds at most**; every ship is down the table before then, so the round ends when the table is clear or the lives are gone.
- **Flick the card in hand to one of four guns.** Each gun holds a hand. **21 fires it by itself** and goes through every ship in its lane,
  shields too. **Over 21 jams the gun for 5 seconds** and the hand is lost. A jammed gun takes no card and the card is kept.
- **Tap a gun to fire early**: 12 to 16 is one hit, 17 to 19 two, 20 three, on the nearest ships. Eleven or less cannot fire.
- **21 with two cards fires all four guns**: its own lane as any 21, one hit up each of the others, which also takes a shield off.
- Ships take one (red), two (orange) or three hits (purple). One that lands costs a life; there are three.
- **Two whole packs of 52, one after the other**, so what has gone says what is left. The counter by the deck says how many are left in this
  one and whether another follows. After the last card nothing more is dealt: the loaded guns can still fire, and when none can, the ships
  left come down at once.
- Nothing is random but the deal, and the deal is the same for everyone.

## Score

| Part | Max | How |
|---|---|---|
| Ships (core) | 90 | an even share for each ship shot down |
| Twenty-ones | 90 | an even share for each ship a 21 shoots down, up to the level's goal (a two-card 21's other guns count) |
| Unhurt | 20 | the lives left once every ship is dealt with |

A 21 through five ships pays five times one through one, and a 21 up an empty lane earns nothing: the skill is having the hand ready where
the ships are.

## Levels: each asks for one more skill

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| New | build 21 or fire early | ships that take more hits, no warning | shields: only a 21 breaks one | ships that swing into the next lane |
| Ships | 24 | 34 | 36 | 38 |
| Cards seen ahead | 2, and a tray turns red when the card would jam it | 1 | 1 | 1 |
| Ships by a 21 for 90 | 19 | 26 | 28 | 29 |

## The deal and the proof

120 seeds a level (`hitmeDeal.server.ts`, built by `bun scripts/dec27-deal.ts hitme`), all 480 taken to exactly 200 through the phone's
encode and the server replay by a player that looks ahead and never moves more often than every 18 ticks (`scripts/hitme-lib.ts`).
No two ships ever overlap in a lane, swinging ones included.

**Scripted players** (medians, 16 deals; not people): they see only what a player sees, the great one counts the pack. The
first four rows are the lazy ways to play that Codex's review found (PR 1015); hitme-check plays them every time.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Fires everything at 12 (a move every 9 ticks) | 110 | 93 | 66 | 54 |
| Fires everything at 12 (a move every 20 ticks) | 114 | 120 | 103 | 63 |
| Fires everything at 12 (a move every 32 ticks) | 119 | 130 | 69 | 57 |
| Dumps cards into quiet lanes | 67 | 79 | 50 | 37 |
| Masher | 78 | 57 | 28 | 18 |
| Beginner | 150 | 106 | 60 | 64 |
| Good | 190 | 190 | 183 | 145 |
| Great | 195 | 200 | 190 | 190 |

Checks: hitme-check (this page), arcade-standard-check, arcade-self-replay-check (four entries at the end of its list).

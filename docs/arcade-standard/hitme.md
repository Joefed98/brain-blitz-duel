# Hit Me (`hitme`, `hitRev` 3), Cards & Board

## Rev 3 (twenty-ones that pay, 2 Jan 2027: what is dealt)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On hitRev 2 a good player shot every ship down and made enough twenty-ones for
almost the whole score, so a master had nothing left to earn. **`hitRev 3`** (`HIT_REV_COUNT`, `HITME_LEVELS_V3`) keeps the guns, the
cards, the shots and the controls of hitRev 2:

| Part | Max | How |
|---|---|---|
| Ships (core) | 70 | an even share for each ship shot down |
| Twenty-ones | 110 | an even share for each ship a 21 shoots down **after the level's first few**, up to its goal |
| Unhurt | 20 | the lives left once every ship is dealt with |

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Ships | 24 | 34 | 36 | 38 |
| Twenty-ones pay from / full at | 11 / 21 | 15 / 30 | 14 / 31 | 16 / 32 |
| Speed of a ship, and ticks between two | 62, 124 | 78, 86 | 98, 73 | 108, 68 |

- **The skill that pays** is counting: with two whole packs, what has gone says which gun to load and when to hold a card back.
- **The deal**: 120 new seeds a level (`hitmeDealV3.server.ts`, `bun scripts/hitme-rev3-deal.ts`), each with its winning log in
  `scripts/fixtures/hitme-rev3-witness.json.gz`, all 480 replayed to exactly 200 through the server's grade
  (`arcade-difficulty-check hitme --full`).
- The practice challenge "Card counter" asks for 30 ships by twenty-ones (26 before), Normal's goal.
- `arcadePreDifficulty` deals hitRev 2. Rounds on the stamps before replay and grade as before.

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

## Rev 2 (30 Dec 2026)

What the hand meant always happens. The deal, the ships, the pace, what each total fires and the score are rev 1's.

- **Flicks and taps wait their turn.** On rev 1 a card took 7 ticks to land and only one flick could wait: a second one replaced it, and
  a tap made in between fired the old hand or was refused. Now two cards wait, in order (the one in hand and the next, which every
  level shows); a third flick takes the second one's place. A tap waits only for a card on its way to its own gun, so another gun
  fires at once.
- **A jam about to end** (20 ticks or fewer) takes the flick when it clears. A flick at another gun meanwhile sends the card there instead.
- **A ship at the line waits** for a card or a shot already on its way to its lane, 8 px at most.
- **A tap within 20 ticks of a gun firing itself** is not marked as a mistake.
- **The gun fires as the thumb lands**, not as it lifts, and a slipping thumb no longer loses the shot (`src/puzzles/hitme.tsx`).

The picture, on both stamps: the cards to come are smaller, shaded and apart under "Next"; a lane burns up its edges, and its tray is ringed,
as a ship nears its gun; a 21 hangs its ships white for four ticks, kicks the table and says how many it took; a two-card 21 says
"Blackjack"; a bust says so with the total that did it, then counts the seconds. What the card in hand would make of a tray is
written by its total: always on Easy, only on the tray a card is being carried over on Normal and Hard, never on Expert.

Rev 1 rounds are read, replayed and scored as before: every function called without a rev is rev 1's, and sixteen runs kept from main
(`scripts/fixtures/hitme-rev1.json`) replay to the same score, parts and state.

**Proof:** the deal is unchanged. The prover (never quicker than a move every 18 ticks) takes all 480 dealt seeds to 200 on rev 2 through the
server replay; its logs are `scripts/fixtures/hitme-rev2-witness.json.gz` (`scripts/hitme-rev2-witness.ts`). Check: hitme-polish-check.

# Puzzle levels, before and after (2 January 2027)

Every live puzzle at every level, 40 real room deals each, graded by the server's own code. Three computer solvers play with
human-like speed and error: a beginner (about twice a good player's time, slipping about one move in five), a good player and
a master (about half a good player's time, hardly slipping). Nobody has played these on a phone: the numbers compare levels
with each other, not with one real person. The first measurement alone is in `puzzle-levels-jan-2027-before.md`.

The standard (Joe, 2 Jan 2027): each level a real step; Easy lets a newcomer finish; Normal is a fair test; Hard makes a good
player work; Expert stretches the best; the better player clearly scores more; a finish takes roughly the time the round allows.

| | Before | After |
|---|---:|---:|
| Wrong marks, 252 levels | 272 | 73 |
| Out of reach of the player the level is for | 91 | 16 |
| Two players scoring the same | 72 | 14 |
| No harder than the level below | 12 | 0 |
| The clock far longer than the finish | 47 | 33 |
| A par nobody or nearly everybody beats | 37 | 1 |
| Too soft at the top | 13 | 9 |

Of the 33 clock marks left, most are Expert levels where a master finishes in 36 to 49 % of the clock: the clock is there so a
good player can finish some of them.

## How it works: the level pace

`src/lib/duel/levelPace.data.ts` holds one row a game: each level's clock and the second by which speed points are full. The
last layer of a deal (`dealLevelPace`, `levelPace.ts`) stamps them with `paceRev` 1. The clocks follow one rule: Easy is long
enough for most beginners, Normal for nine good players in ten, Hard for about two in three, Expert for a master with a little
over, and never over 120 seconds. Full speed is a master's own middle time, so a master gains on a good player at every level.

Games played for a fixed time (Bonk, Tenfall, Pull!, Snap, True Colours, Common Ground, Three Cups, Hundred Metres) change their
settings in place of a clock. Fragile, Landing Lights, One Match, Tight Fit, Minefield and Colour Flood have their own stamps.

Where a clock alone could not make a level step, the boards changed: Heave, Topsy-Turvy, Turntable, Untangle, Box Six, Hanoi,
Tents and Trees, Shikaku, Lamplighter, Island Link, Trail, Loopline, Regions, Ball Tracker, Round Trip, Codebreaker, Exact,
Cross Sums, Word Thief, Forage, Nucleus, Interlock, Roundabout and Lookout. New boards come from banks proved one by one to have
a single answer (or an exact par), or from the game's own solver at the deal.

Pinned to `preLevelPace`, every game deals exactly what it dealt before (`level-pace-legacy-check`, `deal-identity-check`).

## Notes on the solvers

- The Pattern and Logic players think longer on Hard and Expert by the level's name alone. For Tents, Shikaku, Trail, Loopline,
  Regions and Island Link, whose boards changed, that extra time now follows the board's own depth (`atBoardDepth`,
  `scripts/difficulty/people.ts`), or a shallower board would have looked no quicker. The old boards are read as before.
- Three Cups, Snap and Bonk had no measured person, so their limits are estimates; before and after use the same ones.

## Before and after at a glance

Each cell: the clock, then beginner · good player · master as finish rate and mean score.

### Word

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Nucleus | before | 120 s: 0% 92 · 80% 184 · 100% 200 | 100 s: 0% 58 · 90% 188 · 98% 198 | 80 s: 0% 61 · 80% 178 · 92% 194 | 75 s: 0% 52 · 68% 168 · 92% 194 |
|  | after | 120 s: 92% 174 · 100% 191 · 100% 199 | 80 s: 0% 53 · 88% 175 · 98% 197 | 70 s: 0% 55 · 78% 167 · 92% 194 | 55 s: 0% 37 · 35% 133 · 92% 193 |
| Interlock | before | 120 s: 72% 147 · 100% 199 · 100% 200 | 100 s: 0% 53 · 100% 190 · 100% 200 | 90 s: 0% 36 · 48% 128 · 100% 200 | 70 s: 0% 25 · 0% 51 · 100% 194 |
|  | after | 120 s: 90% 166 · 100% 193 · 100% 199 | 90 s: 0% 50 · 100% 182 · 100% 199 | 105 s: 0% 44 · 78% 156 · 100% 199 | 110 s: 0% 34 · 35% 118 · 100% 199 |
| Forage | before | 120 s: 80% 166 · 100% 200 · 100% 200 | 100 s: 38% 133 · 100% 199 · 100% 200 | 80 s: 2% 87 · 100% 197 · 100% 200 | 75 s: 8% 87 · 100% 197 · 100% 200 |
|  | after | 120 s: 92% 173 · 100% 194 · 100% 199 | 85 s: 0% 76 · 100% 183 · 100% 200 | 85 s: 0% 53 · 75% 162 · 100% 199 | 85 s: 0% 46 · 48% 140 · 100% 199 |
| Lookout | before | 90 s: 100% 194 · 100% 199 · 100% 200 | 90 s: 90% 164 · 100% 197 · 100% 200 | 90 s: 2% 81 · 100% 182 · 100% 200 | 90 s: 0% 54 · 30% 126 · 100% 200 |
|  | after | 60 s: 100% 164 · 98% 188 · 100% 199 | 60 s: 30% 113 · 98% 181 · 100% 199 | 80 s: 0% 69 · 82% 166 · 100% 199 | 90 s: 0% 54 · 30% 125 · 100% 198 |
| Roundabout | before | 120 s: 98% 184 · 100% 199 · 100% 200 | 100 s: 0% 99 · 88% 179 · 100% 200 | 95 s: 0% 86 · 75% 165 · 100% 200 | 90 s: 0% 68 · 8% 121 · 100% 199 |
|  | after | 100 s: 90% 170 · 100% 191 · 100% 199 | 100 s: 0% 99 · 88% 173 · 100% 198 | 90 s: 0% 83 · 60% 153 · 100% 198 | 105 s: 0% 77 · 42% 142 · 100% 198 |
| Strikeout | before | 120 s: 90% 176 · 100% 198 · 100% 199 | 100 s: 18% 100 · 100% 192 · 100% 198 | 100 s: 0% 52 · 68% 153 · 95% 189 | 70 s: 0% 35 · 0% 76 · 88% 175 |
|  | after | 115 s: 88% 170 · 100% 193 · 100% 198 | 80 s: 0% 72 · 98% 181 · 100% 198 | 105 s: 0% 55 · 68% 154 · 95% 188 | 105 s: 0% 53 · 35% 127 · 98% 187 |
| Swapword | before | 120 s: 85% 168 · 100% 199 · 100% 200 | 120 s: 20% 108 · 100% 195 · 100% 200 | 110 s: 0% 39 · 20% 109 · 100% 199 | 110 s: 0% 28 · 0% 74 · 100% 194 |
|  | after | 115 s: 80% 160 · 100% 193 · 100% 199 | 85 s: 0% 65 · 98% 179 · 100% 199 | 120 s: 0% 43 · 28% 120 · 100% 198 | 120 s: 0% 30 · 0% 82 · 100% 197 |
| Word Thief | before | 90 s: 68% 157 · 95% 188 · 100% 198 | 90 s: 58% 146 · 92% 185 · 100% 197 | 80 s: 70% 157 · 88% 184 · 100% 199 | 75 s: 45% 138 · 82% 178 · 100% 198 |
|  | after | 105 s: 88% 169 · 98% 189 · 100% 198 | 90 s: 58% 144 · 92% 182 · 100% 195 | 60 s: 20% 107 · 82% 168 · 100% 194 | 60 s: 10% 91 · 50% 145 · 92% 182 |

### Number

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Counterweight | before | 90 s: 100% 199 · 100% 200 · 100% 200 | 90 s: 0% 61 · 100% 194 · 100% 200 | 120 s: 0% 5 · 100% 185 · 100% 199 | 120 s: 0% 1 · 32% 81 · 100% 199 |
|  | after | 60 s: 98% 175 · 100% 194 · 100% 200 | 80 s: 0% 57 · 98% 177 · 100% 199 | 95 s: 0% 0 · 68% 135 · 100% 198 | 120 s: 0% 1 · 32% 79 · 100% 198 |
| Exact | before | 75 s: 100% 196 · 100% 200 · 100% 200 | 75 s: 32% 106 · 100% 195 · 100% 200 | 100 s: 0% 71 · 2% 99 · 100% 191 | 120 s: 0% 35 · 0% 71 · 40% 139 |
|  | after | 50 s: 90% 174 · 100% 196 · 100% 199 | 55 s: 2% 62 · 98% 183 · 100% 199 | 100 s: 8% 97 · 65% 157 · 100% 195 | 120 s: 0% 35 · 38% 122 · 100% 196 |
| Integer Pyramid | before | 70 s: 58% 148 · 100% 200 · 100% 200 | 70 s: 0% 65 · 98% 180 · 100% 200 | 70 s: 0% 56 · 60% 151 · 100% 200 | 70 s: 0% 50 · 42% 140 · 100% 199 |
|  | after | 80 s: 92% 171 · 100% 192 · 100% 199 | 65 s: 0% 59 · 88% 167 · 100% 198 | 70 s: 0% 56 · 60% 149 · 100% 198 | 70 s: 0% 50 · 42% 139 · 100% 198 |
| Checkout | before | 90 s: 78% 161 · 100% 199 · 100% 200 | 90 s: 0% 60 · 88% 180 · 100% 200 | 90 s: 0% 27 · 18% 91 · 98% 197 | 90 s: 0% 19 · 0% 56 · 100% 196 |
|  | after | 95 s: 85% 160 · 100% 194 · 100% 199 | 90 s: 0% 60 · 88% 169 · 100% 199 | 120 s: 0% 34 · 65% 143 · 100% 198 | 120 s: 0% 26 · 12% 90 · 100% 198 |
| Ballpark | before | 70 s: 0% 86 · 100% 190 · 100% 199 | 70 s: 0% 50 · 100% 151 · 100% 199 | 70 s: 0% 34 · 22% 102 · 100% 199 | 65 s: 0% 33 · 0% 83 · 100% 197 |
|  | after | 100 s: 98% 155 · 100% 183 · 100% 198 | 65 s: 0% 46 · 92% 141 · 100% 197 | 80 s: 0% 40 · 70% 129 · 100% 198 | 75 s: 0% 38 · 20% 102 · 100% 198 |
| Kakuro | before | 120 s: 32% 118 · 100% 190 · 100% 199 | 120 s: 0% 55 · 38% 130 · 100% 197 | 120 s: 0% 48 · 2% 100 · 100% 191 | 120 s: 0% 38 · 0% 78 · 82% 171 |
|  | after | 115 s: 85% 159 · 100% 187 · 100% 198 | 110 s: 0% 67 · 95% 170 · 100% 198 | 115 s: 0% 59 · 70% 151 · 100% 198 | 120 s: 0% 48 · 10% 103 · 98% 191 |
| Who Blows First | before | 90 s: 88% 158 · 100% 188 · 100% 200 | 90 s: 20% 67 · 95% 180 · 100% 198 | 90 s: 12% 57 · 90% 170 · 100% 198 | 90 s: 0% 26 · 58% 132 · 100% 196 |
|  | after | 90 s: 88% 158 · 100% 188 · 100% 200 | 90 s: 20% 67 · 95% 180 · 100% 198 | 90 s: 12% 57 · 90% 170 · 100% 198 | 90 s: 0% 26 · 58% 132 · 100% 196 |

### Speed

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Ascend | before | 40 s: 100% 180 · 100% 193 · 100% 199 | 45 s: 100% 177 · 100% 188 · 100% 198 | 42 s: 15% 107 · 92% 170 · 100% 197 | 55 s: 0% 83 · 30% 129 · 100% 193 |
|  | after | 30 s: 100% 173 · 100% 190 · 100% 197 | 33 s: 70% 146 · 100% 181 · 100% 196 | 45 s: 35% 123 · 100% 175 · 100% 197 | 62 s: 5% 104 · 82% 161 · 100% 195 |
| Don’t Break the Chain | before | 60 s: 100% 186 · 100% 192 · 100% 200 | 45 s: 0% 65 · 0% 86 · 28% 138 | 60 s: 0% 51 · 0% 83 · 100% 178 | 70 s: 0% 32 · 0% 52 · 78% 158 |
|  | after | 60 s: 100% 185 · 100% 191 · 100% 200 | 80 s: 35% 121 · 98% 179 · 100% 199 | 90 s: 0% 67 · 88% 164 · 100% 199 | 95 s: 0% 40 · 25% 124 · 100% 197 |
| Bonk | before | 63 s: 62% 154 · 100% 186 · 100% 198 | 63 s: 0% 82 · 68% 154 · 100% 188 | 63 s: 0% 65 · 15% 142 · 100% 179 | 63 s: 0% 40 · 10% 134 · 100% 172 |
|  | after | 63 s: 82% 163 · 100% 191 · 100% 199 | 63 s: 0% 82 · 68% 154 · 100% 188 | 63 s: 0% 65 · 15% 142 · 100% 179 | 63 s: 0% 36 · 10% 131 · 98% 171 |
| Tenfall | before | 93 s: 100% 195 · 100% 194 · 100% 193 | 93 s: 0% 102 · 98% 182 · 100% 190 | 93 s: 0% 59 · 5% 104 · 80% 166 | 93 s: 0% 37 · 2% 69 · 18% 115 |
|  | after | 93 s: 98% 180 · 100% 194 · 100% 194 | 93 s: 0% 102 · 98% 175 · 100% 189 | 93 s: 0% 73 · 68% 151 · 100% 186 | 93 s: 0% 66 · 35% 128 · 95% 180 |
| Pull! | before | 63 s: 25% 126 · 100% 184 · 100% 199 | 63 s: 0% 92 · 88% 169 · 100% 197 | 63 s: 0% 62 · 38% 143 · 100% 191 | 63 s: 0% 54 · 0% 119 · 100% 175 |
|  | after | 63 s: 52% 147 · 100% 190 · 100% 200 | 63 s: 0% 92 · 88% 169 · 100% 197 | 63 s: 0% 62 · 38% 143 · 100% 191 | 63 s: 0% 54 · 0% 119 · 100% 175 |
| Snap | before | 70 s: 30% 100 · 100% 195 · 100% 200 | 70 s: 0% 37 · 85% 178 · 100% 199 | 70 s: 0% 36 · 75% 169 · 100% 200 | 70 s: 0% 26 · 72% 165 · 100% 199 |
|  | after | 79 s: 72% 151 · 100% 197 · 100% 200 | 70 s: 0% 37 · 85% 178 · 100% 199 | 70 s: 0% 23 · 68% 161 · 100% 200 | 70 s: 0% 3 · 55% 144 · 100% 198 |
| Hundred Metres | before | 25 s: 65% 150 · 100% 194 · 100% 200 | 25 s: 15% 121 · 100% 186 · 100% 200 | 25 s: 0% 102 · 100% 170 · 100% 199 | 25 s: 0% 94 · 98% 156 · 100% 194 |
|  | after | 25 s: 88% 165 · 100% 197 · 100% 200 | 25 s: 15% 121 · 100% 186 · 100% 200 | 25 s: 0% 102 · 100% 170 · 100% 199 | 25 s: 0% 94 · 98% 156 · 100% 194 |
| True Colours | before | 60 s: 30% 124 · 98% 191 · 100% 199 | 60 s: 5% 101 · 95% 188 · 100% 198 | 60 s: 0% 31 · 88% 177 · 100% 198 | 60 s: 0% 2 · 10% 96 · 100% 196 |
|  | after | 93 s: 85% 172 · 98% 193 · 100% 200 | 60 s: 5% 101 · 95% 188 · 100% 198 | 60 s: 0% 31 · 88% 177 · 100% 198 | 60 s: 0% 10 · 25% 119 · 100% 197 |
| Fragile | before | 63 s: 0% 104 · 100% 196 · 100% 200 | 63 s: 0% 68 · 80% 172 · 98% 194 | 63 s: 0% 46 · 30% 144 · 78% 169 | 63 s: 0% 37 · 0% 124 · 70% 167 |
|  | after | 63 s: 60% 151 · 95% 172 · 100% 188 | 63 s: 0% 68 · 80% 172 · 98% 194 | 63 s: 0% 50 · 32% 147 · 80% 172 | 63 s: 0% 48 · 22% 140 · 68% 168 |

### Attention

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Double Take | before | 60 s: 100% 198 · 100% 200 · 100% 200 | 60 s: 0% 82 · 100% 194 · 100% 200 | 75 s: 0% 51 · 5% 104 · 100% 200 | 90 s: 0% 52 · 5% 111 · 100% 200 |
|  | after | 35 s: 100% 178 · 100% 193 · 100% 199 | 55 s: 0% 76 · 100% 180 · 100% 199 | 95 s: 0% 63 · 72% 158 · 100% 199 | 100 s: 0% 59 · 40% 139 · 100% 199 |
| Labyrinth | before | 60 s: 5% 107 · 100% 187 · 100% 195 | 60 s: 0% 55 · 52% 144 · 98% 180 | 100 s: 0% 36 · 5% 104 · 100% 197 | 120 s: 0% 24 · 0% 65 · 100% 195 |
|  | after | 85 s: 95% 164 · 100% 193 · 100% 199 | 78 s: 0% 73 · 95% 186 · 100% 199 | 120 s: 0% 45 · 38% 131 · 100% 196 | 120 s: 0% 24 · 0% 65 · 100% 189 |
| Bomb Defusal | before | 90 s: 58% 113 · 100% 195 · 100% 200 | 75 s: 8% 38 · 100% 188 · 100% 200 | 72 s: 0% 7 · 80% 154 · 100% 200 | 64 s: 0% 2 · 88% 170 · 100% 200 |
|  | after | 120 s: 75% 137 · 100% 193 · 100% 199 | 70 s: 2% 27 · 100% 183 · 100% 198 | 65 s: 0% 1 · 78% 142 · 100% 199 | 45 s: 0% 0 · 45% 105 · 100% 197 |
| Matchmaker | before | 94 s: 98% 174 · 100% 198 · 100% 200 | 96 s: 0% 65 · 100% 192 · 100% 199 | 98 s: 0% 29 · 92% 170 · 100% 197 | 100 s: 0% 13 · 0% 87 · 100% 193 |
|  | after | 80 s: 82% 158 · 100% 194 · 100% 200 | 70 s: 0% 34 · 98% 173 · 100% 199 | 95 s: 0% 27 · 88% 160 · 100% 197 | 120 s: 0% 20 · 40% 130 · 100% 193 |
| Common Ground | before | 60 s: 25% 123 · 100% 194 · 100% 199 | 60 s: 0% 90 · 100% 189 · 100% 200 | 60 s: 0% 87 · 100% 193 · 100% 200 | 60 s: 0% 77 · 100% 187 · 100% 200 |
|  | after | 60 s: 100% 176 · 100% 196 · 100% 200 | 60 s: 0% 82 · 100% 187 · 100% 200 | 60 s: 0% 67 · 85% 175 · 100% 200 | 60 s: 0% 60 · 55% 148 · 100% 200 |
| Three Cups | before | 74 s: 40% 116 · 98% 193 · 100% 200 | 74 s: 22% 76 · 92% 184 · 100% 200 | 74 s: 0% 23 · 48% 124 · 100% 199 | 74 s: 0% 11 · 35% 93 · 95% 191 |
|  | after | 74 s: 90% 174 · 100% 197 · 100% 200 | 74 s: 22% 87 · 88% 178 · 100% 199 | 74 s: 5% 37 · 65% 148 · 100% 200 | 74 s: 0% 10 · 38% 99 · 92% 188 |
| Landing Lights | before | 78 s: 18% 106 · 78% 163 · 90% 173 | 78 s: 0% 90 · 48% 144 · 82% 167 | 78 s: 0% 68 · 5% 116 · 35% 141 | 78 s: 0% 58 · 0% 87 · 10% 121 |
|  | after | 78 s: 72% 170 · 92% 189 · 100% 191 | 78 s: 60% 160 · 95% 183 · 95% 190 | 78 s: 15% 131 · 80% 171 · 98% 182 | 78 s: 0% 98 · 30% 131 · 72% 166 |

### Pattern

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Gridlock | before | 60 s: 75% 167 · 100% 199 · 100% 199 | 60 s: 12% 99 · 78% 175 · 78% 178 | 70 s: 0% 71 · 72% 154 · 95% 193 | 75 s: 0% 58 · 62% 145 · 92% 192 |
|  | after | 80 s: 98% 178 · 100% 194 · 100% 199 | 50 s: 5% 89 · 98% 182 · 100% 199 | 55 s: 0% 59 · 80% 164 · 100% 199 | 60 s: 0% 48 · 40% 136 · 100% 198 |
| Tessellate | before | 60 s: 68% 151 · 100% 200 · 100% 200 | 60 s: 0% 56 · 55% 148 · 100% 200 | 70 s: 0% 55 · 95% 176 · 100% 200 | 70 s: 0% 49 · 58% 151 · 100% 200 |
|  | after | 70 s: 90% 170 · 100% 194 · 100% 200 | 70 s: 0% 69 · 95% 175 · 100% 199 | 65 s: 0% 49 · 78% 163 · 100% 199 | 70 s: 0% 49 · 58% 151 · 100% 199 |
| Pipeline | before | 75 s: 38% 141 · 100% 192 · 100% 200 | 75 s: 0% 58 · 65% 157 · 100% 200 | 90 s: 0% 53 · 28% 136 · 100% 200 | 110 s: 0% 52 · 0% 120 · 100% 200 |
|  | after | 90 s: 88% 160 · 100% 193 · 100% 200 | 90 s: 0% 72 · 92% 171 · 100% 199 | 110 s: 0% 64 · 70% 157 · 100% 199 | 120 s: 0% 56 · 32% 137 · 100% 199 |
| Chroma Lines | before | 75 s: 68% 153 · 100% 197 · 100% 200 | 75 s: 0% 65 · 85% 167 · 100% 199 | 75 s: 0% 47 · 38% 126 · 100% 198 | 70 s: 0% 40 · 2% 90 · 100% 194 |
|  | after | 90 s: 88% 172 · 100% 194 · 100% 200 | 75 s: 0% 65 · 85% 167 · 100% 198 | 85 s: 0% 54 · 65% 150 · 100% 197 | 95 s: 0% 53 · 50% 141 · 100% 198 |
| Skid | before | 90 s: 100% 188 · 100% 198 · 100% 199 | 90 s: 2% 81 · 95% 182 · 100% 200 | 100 s: 0% 70 · 90% 170 · 100% 200 | 100 s: 0% 46 · 58% 129 · 100% 199 |
|  | after | 55 s: 88% 170 · 100% 192 · 100% 199 | 70 s: 0% 62 · 88% 169 · 100% 199 | 80 s: 0% 57 · 72% 152 · 100% 199 | 85 s: 0% 41 · 38% 115 · 100% 198 |
| Heave | before | 75 s: 0% 20 · 85% 169 · 100% 200 | 90 s: 0% 27 · 40% 117 · 100% 197 | 100 s: 0% 35 · 2% 89 · 100% 188 | 110 s: 0% 42 · 30% 128 · 92% 182 |
|  | after | 115 s: 92% 173 · 100% 196 · 100% 200 | 85 s: 0% 34 · 100% 183 · 100% 199 | 90 s: 0% 35 · 60% 140 · 100% 198 | 115 s: 0% 43 · 38% 135 · 92% 187 |
| Lightbender | before | 90 s: 92% 174 · 100% 197 · 100% 200 | 60 s: 18% 48 · 95% 188 · 100% 200 | 60 s: 0% 0 · 40% 80 · 100% 191 | 75 s: 0% 1 · 55% 105 · 100% 198 |
|  | after | 90 s: 92% 172 · 100% 194 · 100% 199 | 50 s: 2% 8 · 92% 174 · 100% 199 | 80 s: 8% 22 · 65% 128 · 100% 196 | 80 s: 2% 6 · 58% 111 · 100% 198 |
| Topsy-Turvy | before | 120 s: 100% 194 · 100% 198 · 100% 200 | 120 s: 0% 80 · 75% 158 · 100% 198 | 120 s: 0% 63 · 18% 110 · 100% 199 | 120 s: 0% 47 · 0% 82 · 100% 197 |
|  | after | 50 s: 90% 172 · 100% 189 · 100% 199 | 90 s: 8% 92 · 90% 172 · 100% 200 | 105 s: 5% 74 · 70% 155 · 100% 199 | 120 s: 0% 70 · 68% 152 · 100% 199 |
| Turntable | before | 60 s: 98% 193 · 100% 200 · 100% 200 | 60 s: 80% 161 · 100% 196 · 100% 200 | 60 s: 18% 70 · 98% 189 · 100% 200 | 60 s: 0% 38 · 82% 166 · 100% 200 |
|  | after | 70 s: 92% 167 · 100% 193 · 100% 199 | 45 s: 8% 53 · 98% 181 · 100% 199 | 55 s: 0% 46 · 92% 174 · 100% 199 | 65 s: 0% 35 · 52% 135 · 100% 198 |
| Trio | before | 90 s: 35% 111 · 100% 195 · 100% 200 | 90 s: 0% 59 · 100% 172 · 100% 200 | 90 s: 0% 47 · 85% 156 · 100% 200 | 90 s: 0% 52 · 95% 178 · 100% 200 |
|  | after | 120 s: 72% 147 · 100% 194 · 100% 200 | 80 s: 0% 52 · 95% 162 · 100% 199 | 90 s: 0% 47 · 85% 155 · 100% 199 | 70 s: 0% 41 · 58% 137 · 100% 198 |
| Blueprint | before | 75 s: 100% 198 · 100% 200 · 100% 200 | 90 s: 100% 197 · 100% 200 · 100% 200 | 105 s: 92% 171 · 100% 200 · 100% 200 | 110 s: 60% 150 · 100% 200 · 100% 200 |
|  | after | 40 s: 95% 180 · 100% 196 · 100% 200 | 45 s: 60% 150 · 100% 192 · 100% 200 | 50 s: 0% 47 · 82% 166 · 100% 199 | 55 s: 0% 40 · 78% 161 · 100% 199 |
| Untangle | before | 60 s: 100% 196 · 100% 199 · 100% 200 | 75 s: 100% 193 · 100% 197 · 100% 200 | 90 s: 98% 181 · 100% 198 · 100% 200 | 120 s: 98% 178 · 100% 197 · 100% 200 |
|  | after | 30 s: 98% 178 · 100% 194 · 100% 199 | 30 s: 12% 73 · 100% 185 · 100% 200 | 40 s: 0% 30 · 90% 171 · 100% 198 | 45 s: 0% 20 · 70% 152 · 100% 198 |
| Tight Fit | before | 79 s: 100% 181 · 100% 195 · 100% 199 | 79 s: 78% 152 · 100% 194 · 100% 199 | 79 s: 22% 104 · 100% 192 · 100% 200 | 79 s: 0% 30 · 100% 191 · 100% 198 |
|  | after | 79 s: 100% 170 · 100% 194 · 100% 199 | 79 s: 40% 116 · 100% 191 · 100% 199 | 79 s: 0% 47 · 100% 185 · 100% 200 | 79 s: 0% 3 · 98% 177 · 100% 198 |

### Logic

| Puzzle | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Box Six | before | 120 s: 0% 53 · 52% 138 · 100% 197 | 120 s: 0% 47 · 15% 118 · 100% 198 | 120 s: 0% 44 · 0% 105 · 100% 197 | 120 s: 0% 44 · 0% 105 · 100% 198 |
|  | after | 120 s: 78% 151 · 100% 188 · 100% 199 | 85 s: 0% 63 · 100% 171 · 100% 198 | 95 s: 0% 55 · 82% 154 · 100% 196 | 115 s: 0% 54 · 70% 148 · 100% 197 |
| Hanoi | before | 90 s: 2% 100 · 100% 195 · 100% 200 | 90 s: 0% 61 · 88% 169 · 100% 200 | 90 s: 0% 51 · 28% 130 · 100% 199 | 120 s: 0% 40 · 0% 95 · 100% 196 |
|  | after | 105 s: 72% 155 · 100% 190 · 100% 199 | 90 s: 0% 61 · 88% 168 · 100% 199 | 100 s: 0% 57 · 60% 152 · 100% 199 | 120 s: 0% 51 · 22% 128 · 100% 199 |
| Polypotions | before | 90 s: 70% 154 · 100% 200 · 100% 200 | 90 s: 0% 51 · 98% 186 · 100% 200 | 90 s: 0% 36 · 52% 141 · 100% 199 | 120 s: 0% 69 · 100% 192 · 100% 200 |
|  | after | 110 s: 92% 175 · 100% 195 · 100% 200 | 80 s: 0% 44 · 95% 177 · 100% 199 | 95 s: 0% 39 · 68% 154 · 100% 199 | 70 s: 0% 37 · 42% 129 · 100% 199 |
| Safe Cracker | before | 75 s: 100% 185 · 100% 198 · 100% 200 | 75 s: 85% 169 · 100% 197 · 100% 200 | 90 s: 35% 140 · 100% 192 · 100% 200 | 120 s: 25% 137 · 100% 195 · 100% 199 |
|  | after | 60 s: 88% 171 · 100% 191 · 100% 199 | 45 s: 2% 118 · 98% 183 · 100% 199 | 50 s: 0% 109 · 75% 163 · 100% 198 | 60 s: 0% 110 · 45% 148 · 100% 198 |
| Mosaic | before | 90 s: 38% 124 · 100% 197 · 100% 200 | 120 s: 0% 58 · 90% 168 · 100% 199 | 120 s: 0% 49 · 60% 147 · 100% 198 | 100 s: 0% 29 · 0% 77 · 100% 193 |
|  | after | 120 s: 82% 158 · 100% 190 · 100% 199 | 120 s: 0% 56 · 95% 169 · 100% 199 | 120 s: 0% 47 · 52% 143 · 100% 198 | 120 s: 0% 32 · 0% 83 · 100% 195 |
| Colour Flood | before | 60 s: 100% 191 · 100% 200 · 100% 200 | 60 s: 18% 107 · 100% 198 · 100% 200 | 60 s: 0% 38 · 65% 152 · 100% 200 | 75 s: 0% 38 · 62% 153 · 100% 200 |
|  | after | 60 s: 92% 161 · 100% 182 · 100% 187 | 60 s: 2% 90 · 95% 173 · 100% 188 | 80 s: 0% 54 · 65% 137 · 100% 181 | 95 s: 0% 53 · 35% 109 · 100% 181 |
| Minefield | before | 93 s: 92% 187 · 98% 194 · 100% 200 | 93 s: 78% 169 · 88% 184 · 100% 200 | 93 s: 2% 100 · 45% 142 · 98% 194 | 108 s: 0% 69 · 0% 94 · 95% 184 |
|  | after | 68 s: 85% 171 · 98% 189 · 100% 199 | 73 s: 60% 147 · 88% 175 · 100% 198 | 98 s: 2% 98 · 50% 145 · 98% 196 | 113 s: 0% 74 · 18% 112 · 98% 195 |
| Tents and Trees | before | 90 s: 48% 128 · 100% 194 · 100% 199 | 90 s: 0% 53 · 92% 168 · 100% 200 | 120 s: 0% 24 · 0% 71 · 100% 189 | 115 s: 0% 16 · 0% 50 · 65% 156 |
|  | after | 115 s: 85% 163 · 100% 191 · 100% 200 | 95 s: 0% 56 · 92% 168 · 100% 199 | 100 s: 0% 52 · 75% 156 · 100% 197 | 120 s: 0% 45 · 65% 147 · 100% 197 |
| Shikaku | before | 90 s: 35% 122 · 100% 193 · 100% 199 | 90 s: 0% 53 · 45% 137 · 100% 199 | 120 s: 0% 28 · 0% 78 · 100% 187 | 120 s: 0% 19 · 0% 58 · 75% 163 |
|  | after | 115 s: 85% 161 · 100% 186 · 100% 199 | 80 s: 0% 50 · 85% 163 · 100% 197 | 105 s: 0% 53 · 65% 150 · 100% 196 | 120 s: 0% 40 · 40% 121 · 100% 194 |
| Lamplighter | before | 120 s: 12% 106 · 100% 188 · 100% 199 | 90 s: 0% 45 · 10% 105 · 100% 196 | 120 s: 0% 56 · 80% 157 · 100% 198 | 120 s: 0% 48 · 35% 129 · 100% 198 |
|  | after | 120 s: 80% 158 · 100% 188 · 100% 199 | 100 s: 0% 59 · 85% 163 · 100% 198 | 115 s: 0% 56 · 78% 157 · 100% 198 | 120 s: 0% 54 · 70% 151 · 100% 197 |
| Ball Tracker | before | 60 s: 100% 197 · 100% 200 · 100% 200 | 60 s: 38% 73 · 100% 193 · 100% 200 | 60 s: 0% 11 · 48% 97 · 100% 200 | 60 s: 0% 11 · 0% 19 · 72% 129 |
|  | after | 45 s: 98% 180 · 100% 196 · 100% 200 | 45 s: 8% 24 · 92% 169 · 100% 198 | 65 s: 0% 14 · 58% 110 · 100% 198 | 105 s: 0% 23 · 40% 73 · 100% 194 |
| Trail | before | 60 s: 0% 55 · 88% 168 · 100% 200 | 75 s: 0% 50 · 75% 159 · 100% 199 | 90 s: 0% 21 · 0% 56 · 85% 168 | 110 s: 0% 23 · 0% 54 · 65% 154 |
|  | after | 120 s: 82% 158 · 100% 188 · 100% 199 | 85 s: 0% 57 · 92% 172 · 100% 198 | 105 s: 0% 57 · 82% 160 · 100% 198 | 120 s: 0% 48 · 40% 126 · 100% 196 |
| Loopline | before | 90 s: 28% 114 · 100% 191 · 100% 198 | 90 s: 0% 72 · 95% 179 · 100% 199 | 120 s: 0% 32 · 2% 87 · 100% 186 | 120 s: 0% 22 · 0% 57 · 60% 154 |
|  | after | 120 s: 62% 145 · 100% 186 · 100% 198 | 75 s: 0% 59 · 92% 167 · 100% 198 | 115 s: 0% 63 · 70% 153 · 100% 196 | 120 s: 0% 49 · 42% 133 · 100% 196 |
| Regions | before | 90 s: 92% 170 · 100% 198 · 100% 200 | 90 s: 0% 84 · 100% 188 · 100% 200 | 120 s: 0% 31 · 0% 73 · 100% 187 | 120 s: 0% 23 · 0% 55 · 15% 126 |
|  | after | 100 s: 100% 173 · 100% 191 · 100% 200 | 75 s: 0% 70 · 100% 178 · 100% 199 | 115 s: 0% 60 · 55% 142 · 100% 195 | 120 s: 0% 56 · 48% 135 · 98% 192 |
| Island Link | before | 90 s: 42% 99 · 100% 195 · 100% 199 | 90 s: 2% 41 · 95% 176 · 100% 199 | 120 s: 0% 8 · 5% 57 · 100% 192 | 120 s: 0% 4 · 0% 22 · 80% 164 |
|  | after | 110 s: 72% 141 · 100% 189 · 100% 199 | 90 s: 2% 41 · 95% 171 · 100% 199 | 105 s: 2% 16 · 58% 128 · 100% 196 | 120 s: 0% 16 · 42% 117 · 100% 195 |
| Crowns | before | 60 s: 100% 183 · 100% 198 · 100% 200 | 90 s: 12% 88 · 100% 192 · 100% 199 | 120 s: 0% 30 · 2% 87 · 100% 192 | 120 s: 0% 10 · 0% 25 · 0% 59 |
|  | after | 55 s: 98% 176 · 100% 193 · 100% 199 | 70 s: 0% 59 · 90% 175 · 100% 198 | 100 s: 0% 40 · 58% 145 · 100% 197 | 110 s: 0% 26 · 0% 67 · 98% 192 |
| Round Trip | before | 60 s: 100% 186 · 100% 198 · 100% 200 | 75 s: 100% 177 · 100% 194 · 100% 198 | 90 s: 100% 174 · 100% 196 · 100% 199 | 90 s: 98% 169 · 100% 191 · 100% 199 |
|  | after | 40 s: 100% 172 · 100% 194 · 100% 200 | 35 s: 22% 109 · 100% 184 · 100% 199 | 30 s: 0% 52 · 95% 176 · 100% 198 | 40 s: 0% 28 · 78% 152 · 100% 196 |
| Codebreaker | before | 60 s: 55% 151 · 98% 184 · 100% 192 | 75 s: 20% 136 · 95% 182 · 95% 186 | 90 s: 0% 86 · 22% 134 · 98% 184 | 110 s: 0% 70 · 5% 124 · 100% 185 |
|  | after | 85 s: 90% 169 · 98% 184 · 100% 192 | 50 s: 0% 113 · 85% 170 · 95% 184 | 105 s: 0% 88 · 75% 156 · 98% 188 | 120 s: 0% 89 · 48% 150 · 100% 189 |
| One Match | before | 117 s: 95% 171 · 100% 194 · 100% 200 | 117 s: 82% 163 · 100% 195 · 100% 200 | 117 s: 10% 122 · 85% 171 · 100% 197 | 117 s: 5% 118 · 82% 166 · 100% 196 |
|  | after | 117 s: 95% 171 · 100% 194 · 100% 200 | 117 s: 32% 137 · 98% 189 · 100% 200 | 117 s: 2% 111 · 62% 158 · 100% 193 | 117 s: 0% 86 · 50% 134 · 92% 188 |

## What is still marked, worst first

- Fragile (speed): Easy: a beginner finishes 60%; Hard: a master finishes 80%; Expert: a master finishes 68%
- Landing Lights (attention): Easy: a beginner finishes 73%; Expert: a master finishes 73%; Easy: good 189, master 191
- Bonk (speed): Hard: a good player finishes 15%; Normal: a good player finishes 68%
- Pull! (speed): Easy: a beginner finishes 53%
- Snap (speed): Easy: a beginner finishes 73%; Easy: good 197, master 200
- Loopline (logic): Easy: a beginner finishes 63%; Expert: its own player takes 42% of 120 s
- Tenfall (speed): Easy: good 194, master 194
- Box Six (logic): Easy: a beginner finishes 78%; Expert: a good player finishes 70%; Expert: its own player takes 45% of 115 s
- Hundred Metres (speed): Expert: a good player finishes 98%; Easy: good 197, master 200; Expert: its own player takes 44% of 25 s
- Island Link (logic): Easy: a beginner finishes 73%; Expert: its own player takes 42% of 120 s
- Hanoi (logic): Easy: a beginner finishes 73%; Expert: its own player takes 47% of 120 s
- Trio (pattern): Easy: a beginner finishes 73%
- Swapword (word): Hard: a good player finishes 28%
- Bomb Defusal (attention): Easy: a beginner finishes 75%
- Ascend (speed): Easy: nobody beats the 11 s par; Expert: a good player finishes 83%
- Ball Tracker (logic): Expert: its own player takes 30% of 105 s; Easy: good 196, master 200; Easy: its own player takes 48% of 45 s
- Blueprint (pattern): Expert: a good player finishes 78%; Easy: good 196, master 200; Normal: its own player takes 46% of 45 s; Expert: its own player takes 49% of 55 s
- Three Cups (attention): Easy: good 197, master 200
- Topsy-Turvy (pattern): Expert: its own player takes 36% of 120 s; Expert: a good player finishes 68%
- Untangle (pattern): Expert: a good player finishes 70%; Expert: its own player takes 39% of 45 s
- Lamplighter (logic): Expert: a good player finishes 70%; Expert: its own player takes 40% of 120 s
- Tents and Trees (logic): Expert: its own player takes 38% of 120 s; Expert: a good player finishes 65%
- Round Trip (logic): Expert: a good player finishes 78%; Expert: its own player takes 49% of 40 s
- Heave (pattern): Easy: good 196, master 200
- Exact (number): Easy: good 196, master 199
- Common Ground (attention): Easy: good 196, master 200
- Don’t Break the Chain (speed): Easy: beginner 185, good 191
- Turntable (pattern): Expert: its own player takes 39% of 65 s; Easy: its own player takes 47% of 70 s
- Lightbender (pattern): Expert: its own player takes 44% of 80 s; Easy: its own player takes 45% of 90 s; Easy: good 194, master 199
- Nucleus (word): Expert: its own player takes 43% of 55 s; Easy: its own player takes 49% of 120 s
- Chroma Lines (pattern): Expert: its own player takes 42% of 95 s
- Skid (pattern): Expert: its own player takes 43% of 85 s
- Counterweight (number): Expert: its own player takes 44% of 120 s
- Colour Flood (logic): Expert: its own player takes 46% of 95 s; Easy: good 182, master 187
- Trail (logic): Expert: its own player takes 46% of 120 s
- Regions (logic): Expert: its own player takes 46% of 120 s
- Tight Fit (pattern): Easy: good 194, master 199
- Shikaku (logic): Expert: its own player takes 46% of 120 s
- Gridlock (pattern): Expert: its own player takes 47% of 60 s
- Roundabout (word): Expert: its own player takes 47% of 105 s
- Pipeline (pattern): Expert: its own player takes 47% of 120 s
- Interlock (word): Expert: its own player takes 48% of 110 s
- Tessellate (pattern): Expert: its own player takes 49% of 70 s
- Integer Pyramid (number): Expert: its own player takes 50% of 70 s

## Every level after, in full

Each cell: how often they finish · the middle finish time · **the mean score**. **R** out of reach of the player the level is
for, **S** too soft at the top, **=** two players scoring the same, **L** no harder than the level below, **C** the clock far
longer than the finish, **P** a par time nobody or nearly everybody beats.

| Puzzle | Level | Clock / par | Beginner | Good | Master | Wrong |
|---|---|---|---|---|---|---|
| Nucleus | easy | 120 s / 18 s | 93% · 59 s · **174** | 100% · 27 s · **191** | 100% · 9 s · **199** | C its own player takes 49% of 120 s |
|  | normal | 80 s / 20 s | 0% · – · **53** | 88% · 46 s · **175** | 98% · 19 s · **197** |  |
|  | hard | 70 s / 22 s | 0% · – · **55** | 78% · 52 s · **167** | 93% · 20 s · **194** |  |
|  | expert | 55 s / 23 s | 0% · – · **37** | 35% · 49 s · **133** | 93% · 23 s · **193** | C its own player takes 43% of 55 s |
| Interlock | easy | 120 s / 20 s | 90% · 92 s · **166** | 100% · 42 s · **193** | 100% · 20 s · **199** |  |
|  | normal | 90 s / 30 s | 0% · – · **50** | 100% · 67 s · **182** | 100% · 29 s · **199** |  |
|  | hard | 105 s / 41 s | 0% · – · **44** | 78% · 89 s · **156** | 100% · 41 s · **199** |  |
|  | expert | 110 s / 53 s | 0% · – · **34** | 35% · 95 s · **118** | 100% · 53 s · **199** | C its own player takes 48% of 110 s |
| Counterweight | easy | 60 s / 10 s | 98% · 44 s · **175** | 100% · 18 s · **194** | 100% · 10 s · **200** |  |
|  | normal | 80 s / 31 s | 0% · – · **57** | 98% · 63 s · **177** | 100% · 31 s · **199** |  |
|  | hard | 95 s / 43 s | 0% · – · **0** | 68% · 89 s · **135** | 100% · 41 s · **198** |  |
|  | expert | 120 s / 58 s | 0% · – · **1** | 33% · 102 s · **79** | 100% · 53 s · **198** | C its own player takes 44% of 120 s |
| Exact | easy | 50 s / 6 s | 90% · 28 s · **174** | 100% · 12 s · **196** | 100% · 6 s · **199** | = good 196, master 199 |
|  | normal | 55 s / 17 s | 3% · 50 s · **62** | 98% · 34 s · **183** | 100% · 16 s · **199** |  |
|  | hard | 100 s / 30 s | 8% · 86 s · **97** | 65% · 57 s · **157** | 100% · 30 s · **195** |  |
|  | expert | 120 s / 57 s | 0% · – · **35** | 38% · 112 s · **122** | 100% · 62 s · **197** |  |
| Ascend | easy | 30 s / 11 s | 100% · 18 s · **173** | 100% · 12 s · **190** | 100% · 12 s · **197** | P nobody beats the 11 s par |
|  | normal | 33 s / 21 s | 70% · 29 s · **146** | 100% · 23 s · **181** | 100% · 21 s · **197** |  |
|  | hard | 45 s / 33 s | 35% · 43 s · **123** | 100% · 37 s · **175** | 100% · 33 s · **197** |  |
|  | expert | 62 s / 50 s | 5% · 58 s · **104** | 83% · 55 s · **161** | 100% · 51 s · **195** | S a good player finishes 83% |
| Double Take | easy | 35 s / 6 s | 100% · 27 s · **178** | 100% · 13 s · **193** | 100% · 6 s · **199** |  |
|  | normal | 55 s / 21 s | 0% · – · **76** | 100% · 43 s · **180** | 100% · 21 s · **199** |  |
|  | hard | 95 s / 46 s | 0% · – · **63** | 73% · 90 s · **158** | 100% · 46 s · **199** |  |
|  | expert | 100 s / 53 s | 0% · – · **59** | 40% · 94 s · **139** | 100% · 52 s · **199** |  |
| Forage | easy | 120 s / 12 s | 93% · 92 s · **173** | 100% · 35 s · **194** | 100% · 14 s · **199** |  |
|  | normal | 85 s / 22 s | 0% · – · **76** | 100% · 56 s · **183** | 100% · 21 s · **200** |  |
|  | hard | 85 s / 27 s | 0% · – · **53** | 75% · 66 s · **162** | 100% · 25 s · **199** |  |
|  | expert | 85 s / 33 s | 0% · – · **46** | 48% · 77 s · **140** | 100% · 32 s · **199** |  |
| Gridlock | easy | 80 s / 9 s | 98% · 48 s · **178** | 100% · 19 s · **194** | 100% · 9 s · **199** |  |
|  | normal | 50 s / 14 s | 5% · 42 s · **89** | 98% · 29 s · **182** | 100% · 13 s · **199** |  |
|  | hard | 55 s / 21 s | 0% · – · **59** | 80% · 45 s · **164** | 100% · 21 s · **199** |  |
|  | expert | 60 s / 28 s | 0% · – · **48** | 40% · 51 s · **136** | 100% · 28 s · **198** | C its own player takes 47% of 60 s |
| Tessellate | easy | 70 s / 12 s | 90% · 52 s · **170** | 100% · 24 s · **194** | 100% · 11 s · **200** |  |
|  | normal | 70 s / 27 s | 0% · – · **69** | 95% · 57 s · **175** | 100% · 26 s · **199** |  |
|  | hard | 65 s / 29 s | 0% · – · **49** | 78% · 58 s · **163** | 100% · 28 s · **199** |  |
|  | expert | 70 s / 34 s | 0% · – · **49** | 57% · 62 s · **151** | 100% · 34 s · **199** | C its own player takes 49% of 70 s |
| Pipeline | easy | 90 s / 24 s | 88% · 77 s · **160** | 100% · 35 s · **193** | 100% · 18 s · **200** |  |
|  | normal | 90 s / 32 s | 0% · – · **72** | 93% · 69 s · **171** | 100% · 32 s · **199** |  |
|  | hard | 110 s / 44 s | 0% · – · **64** | 70% · 99 s · **157** | 100% · 44 s · **199** |  |
|  | expert | 120 s / 57 s | 0% · – · **56** | 33% · 118 s · **137** | 100% · 57 s · **199** | C its own player takes 47% of 120 s |
| Box Six | easy | 120 s / 22 s | 78% · 106 s · **151** | 100% · 46 s · **188** | 100% · 22 s · **199** | R a beginner finishes 78% |
|  | normal | 85 s / 32 s | 0% · – · **63** | 100% · 69 s · **171** | 100% · 32 s · **198** |  |
|  | hard | 95 s / 40 s | 0% · – · **55** | 83% · 89 s · **154** | 100% · 42 s · **196** |  |
|  | expert | 115 s / 50 s | 0% · – · **54** | 70% · 107 s · **148** | 100% · 52 s · **197** | S a good player finishes 70%; C its own player takes 45% of 115 s |
| Chroma Lines | easy | 90 s / 11 s | 88% · 57 s · **172** | 100% · 22 s · **194** | 100% · 10 s · **200** |  |
|  | normal | 75 s / 25 s | 0% · – · **65** | 85% · 57 s · **167** | 100% · 26 s · **198** |  |
|  | hard | 85 s / 31 s | 0% · – · **54** | 65% · 71 s · **150** | 100% · 33 s · **197** |  |
|  | expert | 95 s / 43 s | 0% · – · **53** | 50% · 80 s · **141** | 100% · 40 s · **198** | C its own player takes 42% of 95 s |
| Skid | easy | 55 s / 7 s | 88% · 37 s · **170** | 100% · 16 s · **192** | 100% · 7 s · **199** |  |
|  | normal | 70 s / 23 s | 0% · – · **62** | 88% · 48 s · **169** | 100% · 23 s · **199** |  |
|  | hard | 80 s / 30 s | 0% · – · **57** | 73% · 67 s · **152** | 100% · 29 s · **199** |  |
|  | expert | 85 s / 38 s | 0% · – · **41** | 38% · 73 s · **115** | 100% · 36 s · **198** | C its own player takes 43% of 85 s |
| Heave | easy | 115 s / 19 s | 93% · 70 s · **173** | 100% · 28 s · **196** | 100% · 17 s · **200** | = good 196, master 200 |
|  | normal | 85 s / 33 s | 0% · – · **34** | 100% · 62 s · **183** | 100% · 33 s · **199** |  |
|  | hard | 90 s / 45 s | 0% · – · **35** | 60% · 78 s · **140** | 100% · 45 s · **198** |  |
|  | expert | 115 s / 62 s | 0% · – · **43** | 38% · 105 s · **135** | 93% · 62 s · **187** |  |
| Lightbender | easy | 90 s / 11 s | 93% · 40 s · **172** | 100% · 20 s · **194** | 100% · 10 s · **199** | = good 194, master 199; C its own player takes 45% of 90 s |
|  | normal | 50 s / 16 s | 3% · 49 s · **8** | 93% · 33 s · **174** | 100% · 17 s · **199** |  |
|  | hard | 80 s / 34 s | 8% · 73 s · **22** | 65% · 44 s · **128** | 100% · 34 s · **196** |  |
|  | expert | 80 s / 35 s | 3% · 76 s · **6** | 57% · 63 s · **111** | 100% · 35 s · **198** | C its own player takes 44% of 80 s |
| Hanoi | easy | 105 s / 17 s | 73% · 96 s · **155** | 100% · 40 s · **190** | 100% · 18 s · **199** | R a beginner finishes 73% |
|  | normal | 90 s / 34 s | 0% · – · **61** | 88% · 77 s · **168** | 100% · 35 s · **199** |  |
|  | hard | 100 s / 43 s | 0% · – · **57** | 60% · 91 s · **152** | 100% · 43 s · **199** |  |
|  | expert | 120 s / 56 s | 0% · – · **51** | 23% · 114 s · **129** | 100% · 56 s · **199** | C its own player takes 47% of 120 s |
| Labyrinth | easy | 85 s / 27 s | 95% · 69 s · **164** | 100% · 30 s · **193** | 100% · 26 s · **199** |  |
|  | normal | 78 s / 57 s | 0% · – · **73** | 95% · 59 s · **186** | 100% · 50 s · **199** |  |
|  | hard | 120 s / 62 s | 0% · – · **45** | 38% · 113 s · **131** | 100% · 61 s · **196** |  |
|  | expert | 120 s / 98 s | 0% · – · **24** | 0% · – · **65** | 100% · 101 s · **189** |  |
| Polypotions | easy | 110 s / 15 s | 93% · 74 s · **175** | 100% · 33 s · **195** | 100% · 15 s · **200** |  |
|  | normal | 80 s / 29 s | 0% · – · **44** | 95% · 63 s · **177** | 100% · 28 s · **199** |  |
|  | hard | 95 s / 39 s | 0% · – · **39** | 68% · 85 s · **154** | 100% · 38 s · **199** |  |
|  | expert | 70 s / 35 s | 0% · – · **37** | 43% · 66 s · **129** | 100% · 35 s · **199** |  |
| Safe Cracker | easy | 60 s / 13 s | 88% · 44 s · **171** | 100% · 21 s · **191** | 100% · 12 s · **199** |  |
|  | normal | 45 s / 16 s | 3% · 44 s · **118** | 98% · 29 s · **183** | 100% · 16 s · **199** |  |
|  | hard | 50 s / 26 s | 0% · – · **109** | 75% · 44 s · **163** | 100% · 26 s · **199** |  |
|  | expert | 60 s / 33 s | 0% · – · **110** | 45% · 56 s · **148** | 100% · 33 s · **198** |  |
| Bomb Defusal | easy | 120 s / 14 s | 75% · 68 s · **137** | 100% · 28 s · **193** | 100% · 14 s · **199** | R a beginner finishes 75% |
|  | normal | 70 s / 20 s | 3% · 66 s · **27** | 100% · 44 s · **183** | 100% · 21 s · **198** |  |
|  | hard | 65 s / 22 s | 0% · – · **1** | 78% · 53 s · **142** | 100% · 22 s · **199** |  |
|  | expert | 45 s / 23 s | 0% · – · **0** | 45% · 42 s · **105** | 100% · 23 s · **197** |  |
| Topsy-Turvy | easy | 50 s / 12 s | 90% · 38 s · **172** | 100% · 26 s · **189** | 100% · 12 s · **199** |  |
|  | normal | 90 s / 31 s | 8% · 84 s · **92** | 90% · 73 s · **172** | 100% · 31 s · **200** |  |
|  | hard | 105 s / 37 s | 5% · 93 s · **74** | 70% · 87 s · **155** | 100% · 37 s · **199** |  |
|  | expert | 120 s / 43 s | 0% · – · **70** | 68% · 105 s · **152** | 100% · 43 s · **199** | S a good player finishes 68%; C its own player takes 36% of 120 s |
| Don’t Break the Chain | easy | 60 s / 29 s | 100% · 41 s · **185** | 100% · 38 s · **191** | 100% · 28 s · **200** | = beginner 185, good 191 |
|  | normal | 80 s / 45 s | 35% · 75 s · **121** | 98% · 64 s · **179** | 100% · 46 s · **199** |  |
|  | hard | 90 s / 52 s | 0% · – · **67** | 88% · 78 s · **164** | 100% · 53 s · **199** |  |
|  | expert | 95 s / 58 s | 0% · – · **40** | 25% · 90 s · **124** | 100% · 60 s · **197** |  |
| Mosaic | easy | 120 s / 17 s | 83% · 96 s · **158** | 100% · 40 s · **190** | 100% · 17 s · **199** |  |
|  | normal | 120 s / 43 s | 0% · – · **56** | 95% · 99 s · **169** | 100% · 43 s · **199** |  |
|  | hard | 120 s / 53 s | 0% · – · **47** | 53% · 113 s · **143** | 100% · 54 s · **198** |  |
|  | expert | 120 s / 75 s | 0% · – · **32** | 0% · – · **83** | 100% · 77 s · **195** |  |
| Matchmaker | easy | 80 s / 20 s | 83% · 68 s · **158** | 100% · 32 s · **194** | 100% · 20 s · **200** |  |
|  | normal | 70 s / 32 s | 0% · – · **34** | 98% · 61 s · **173** | 100% · 32 s · **199** |  |
|  | hard | 95 s / 45 s | 0% · – · **27** | 88% · 85 s · **160** | 100% · 46 s · **197** |  |
|  | expert | 120 s / 61 s | 0% · – · **20** | 40% · 114 s · **130** | 100% · 61 s · **193** |  |
| Colour Flood | easy | 60 s / 12 s | 93% · 44 s · **161** | 100% · 21 s · **182** | 100% · 10 s · **187** | = good 182, master 187 |
|  | normal | 60 s / 20 s | 3% · 58 s · **90** | 95% · 35 s · **173** | 100% · 18 s · **188** |  |
|  | hard | 80 s / 32 s | 0% · – · **54** | 65% · 70 s · **137** | 100% · 32 s · **181** |  |
|  | expert | 95 s / 45 s | 0% · – · **53** | 35% · 84 s · **109** | 100% · 43 s · **181** | C its own player takes 46% of 95 s |
| Turntable | easy | 70 s / 6 s | 93% · 33 s · **167** | 100% · 13 s · **193** | 100% · 6 s · **199** | C its own player takes 47% of 70 s |
|  | normal | 45 s / 12 s | 8% · 39 s · **53** | 98% · 26 s · **181** | 100% · 11 s · **199** |  |
|  | hard | 55 s / 17 s | 0% · – · **46** | 93% · 40 s · **174** | 100% · 17 s · **199** |  |
|  | expert | 65 s / 26 s | 0% · – · **35** | 53% · 55 s · **135** | 100% · 25 s · **198** | C its own player takes 39% of 65 s |
| Minefield | easy | 68 s / – | 85% · 42 s · **171** | 98% · 33 s · **189** | 100% · 20 s · **199** |  |
|  | normal | 73 s / – | 60% · 57 s · **147** | 88% · 47 s · **175** | 100% · 29 s · **198** |  |
|  | hard | 98 s / – | 3% · 87 s · **98** | 50% · 82 s · **145** | 98% · 54 s · **196** |  |
|  | expert | 113 s / – | 0% · – · **74** | 18% · 107 s · **112** | 98% · 72 s · **195** |  |
| Bonk | easy | 63 s / – | 83% · 63 s · **163** | 100% · 63 s · **191** | 100% · 60 s · **199** |  |
|  | normal | 63 s / – | 0% · – · **82** | 68% · 63 s · **154** | 100% · 63 s · **188** | R a good player finishes 68% |
|  | hard | 63 s / – | 0% · – · **65** | 15% · 63 s · **142** | 100% · 63 s · **179** | R a good player finishes 15% |
|  | expert | 63 s / – | 0% · – · **36** | 10% · 63 s · **131** | 98% · 63 s · **171** |  |
| Tents and Trees | easy | 115 s / 15 s | 85% · 69 s · **163** | 100% · 30 s · **191** | 100% · 13 s · **200** |  |
|  | normal | 95 s / 34 s | 0% · – · **56** | 93% · 74 s · **168** | 100% · 32 s · **199** |  |
|  | hard | 100 s / 38 s | 0% · – · **52** | 75% · 82 s · **156** | 100% · 36 s · **197** |  |
|  | expert | 120 s / 50 s | 0% · – · **45** | 65% · 97 s · **147** | 100% · 46 s · **197** | S a good player finishes 65%; C its own player takes 38% of 120 s |
| Shikaku | easy | 115 s / 19 s | 85% · 92 s · **161** | 100% · 44 s · **186** | 100% · 20 s · **199** |  |
|  | normal | 80 s / 32 s | 0% · – · **50** | 85% · 70 s · **163** | 100% · 33 s · **197** |  |
|  | hard | 105 s / 43 s | 0% · – · **53** | 65% · 81 s · **150** | 100% · 45 s · **196** |  |
|  | expert | 120 s / 53 s | 0% · – · **40** | 40% · 101 s · **121** | 100% · 56 s · **194** | C its own player takes 46% of 120 s |
| Lamplighter | easy | 120 s / 20 s | 80% · 96 s · **158** | 100% · 45 s · **188** | 100% · 20 s · **199** |  |
|  | normal | 100 s / 45 s | 0% · – · **59** | 85% · 87 s · **163** | 100% · 41 s · **199** |  |
|  | hard | 115 s / 47 s | 0% · – · **56** | 78% · 98 s · **157** | 100% · 46 s · **198** |  |
|  | expert | 120 s / 52 s | 0% · – · **54** | 70% · 108 s · **151** | 100% · 48 s · **197** | S a good player finishes 70%; C its own player takes 40% of 120 s |
| Ball Tracker | easy | 45 s / 5 s | 98% · 21 s · **180** | 100% · 9 s · **196** | 100% · 5 s · **200** | = good 196, master 200; C its own player takes 48% of 45 s |
|  | normal | 45 s / 8 s | 8% · 32 s · **24** | 93% · 26 s · **169** | 100% · 9 s · **198** |  |
|  | hard | 65 s / 19 s | 0% · – · **15** | 57% · 51 s · **110** | 100% · 20 s · **198** |  |
|  | expert | 105 s / 33 s | 0% · – · **23** | 40% · 94 s · **73** | 100% · 31 s · **194** | C its own player takes 30% of 105 s |
| Lookout | easy | 60 s / 14 s | 100% · 42 s · **164** | 98% · 27 s · **188** | 100% · 14 s · **199** |  |
|  | normal | 60 s / 18 s | 30% · 54 s · **113** | 98% · 40 s · **181** | 100% · 17 s · **199** |  |
|  | hard | 80 s / 33 s | 0% · – · **69** | 83% · 69 s · **166** | 100% · 33 s · **199** |  |
|  | expert | 90 s / 48 s | 0% · – · **54** | 30% · 79 s · **125** | 100% · 48 s · **198** |  |
| Roundabout | easy | 100 s / 18 s | 90% · 78 s · **170** | 100% · 37 s · **191** | 100% · 18 s · **199** |  |
|  | normal | 100 s / 31 s | 0% · – · **99** | 88% · 73 s · **173** | 100% · 31 s · **198** |  |
|  | hard | 90 s / 39 s | 0% · – · **83** | 60% · 80 s · **153** | 100% · 40 s · **198** |  |
|  | expert | 105 s / 50 s | 0% · – · **77** | 43% · 95 s · **142** | 100% · 49 s · **198** | C its own player takes 47% of 105 s |
| Strikeout | easy | 115 s / 20 s | 88% · 75 s · **170** | 100% · 38 s · **193** | 100% · 20 s · **198** |  |
|  | normal | 80 s / 27 s | 0% · – · **72** | 98% · 54 s · **181** | 100% · 26 s · **198** |  |
|  | hard | 105 s / 44 s | 0% · – · **55** | 68% · 83 s · **154** | 95% · 44 s · **188** |  |
|  | expert | 105 s / 56 s | 0% · – · **53** | 35% · 95 s · **127** | 98% · 56 s · **187** |  |
| Swapword | easy | 115 s / 19 s | 80% · 81 s · **160** | 100% · 37 s · **193** | 100% · 19 s · **199** |  |
|  | normal | 85 s / 28 s | 0% · – · **65** | 98% · 60 s · **179** | 100% · 29 s · **199** |  |
|  | hard | 120 s / 58 s | 0% · – · **43** | 28% · 106 s · **120** | 100% · 58 s · **198** | R a good player finishes 28% |
|  | expert | 120 s / 80 s | 0% · – · **30** | 0% · – · **82** | 100% · 78 s · **197** |  |
| Word Thief | easy | 105 s / 31 s | 88% · 54 s · **169** | 98% · 39 s · **189** | 100% · 30 s · **198** |  |
|  | normal | 90 s / 44 s | 57% · 66 s · **144** | 93% · 49 s · **182** | 100% · 44 s · **195** |  |
|  | hard | 60 s / 43 s | 20% · 57 s · **107** | 83% · 50 s · **168** | 100% · 43 s · **194** |  |
|  | expert | 60 s / 45 s | 10% · 56 s · **91** | 50% · 50 s · **145** | 93% · 49 s · **182** |  |
| Tenfall | easy | 93 s / – | 98% · 72 s · **180** | 100% · 45 s · **194** | 100% · 41 s · **194** | = good 194, master 194 |
|  | normal | 93 s / – | 0% · – · **102** | 98% · 66 s · **175** | 100% · 49 s · **189** |  |
|  | hard | 93 s / – | 0% · – · **73** | 68% · 82 s · **151** | 100% · 66 s · **186** |  |
|  | expert | 93 s / – | 0% · – · **66** | 35% · 80 s · **128** | 95% · 72 s · **180** |  |
| Pull! | easy | 63 s / – | 53% · 63 s · **147** | 100% · 60 s · **190** | 100% · 60 s · **200** | R a beginner finishes 53% |
|  | normal | 63 s / – | 0% · – · **92** | 88% · 63 s · **169** | 100% · 60 s · **197** |  |
|  | hard | 63 s / – | 0% · – · **62** | 38% · 63 s · **143** | 100% · 63 s · **191** |  |
|  | expert | 63 s / – | 0% · – · **54** | 0% · – · **119** | 100% · 63 s · **175** |  |
| Integer Pyramid | easy | 80 s / 16 s | 93% · 68 s · **171** | 100% · 32 s · **192** | 100% · 17 s · **199** |  |
|  | normal | 65 s / 26 s | 0% · – · **59** | 88% · 57 s · **167** | 100% · 27 s · **198** |  |
|  | hard | 70 s / 33 s | 0% · – · **56** | 60% · 65 s · **149** | 100% · 33 s · **198** |  |
|  | expert | 70 s / 35 s | 0% · – · **50** | 43% · 66 s · **139** | 100% · 35 s · **198** | C its own player takes 50% of 70 s |
| Trail | easy | 120 s / 20 s | 83% · 105 s · **158** | 100% · 45 s · **188** | 100% · 20 s · **199** |  |
|  | normal | 85 s / 30 s | 0% · – · **57** | 93% · 66 s · **172** | 100% · 31 s · **198** |  |
|  | hard | 105 s / 40 s | 0% · – · **57** | 83% · 84 s · **160** | 100% · 36 s · **198** |  |
|  | expert | 120 s / 55 s | 0% · – · **48** | 40% · 109 s · **126** | 100% · 55 s · **196** | C its own player takes 46% of 120 s |
| Checkout | easy | 95 s / 14 s | 85% · 56 s · **160** | 100% · 27 s · **194** | 100% · 14 s · **199** |  |
|  | normal | 90 s / 27 s | 0% · – · **60** | 88% · 58 s · **169** | 100% · 28 s · **199** |  |
|  | hard | 120 s / 47 s | 0% · – · **34** | 65% · 98 s · **143** | 100% · 48 s · **198** |  |
|  | expert | 120 s / 62 s | 0% · – · **26** | 13% · 108 s · **90** | 100% · 60 s · **198** |  |
| Ballpark | easy | 100 s / 23 s | 98% · 87 s · **155** | 100% · 42 s · **183** | 100% · 23 s · **199** |  |
|  | normal | 65 s / 31 s | 0% · – · **46** | 93% · 58 s · **141** | 100% · 31 s · **197** |  |
|  | hard | 80 s / 40 s | 0% · – · **40** | 70% · 73 s · **129** | 100% · 39 s · **198** |  |
|  | expert | 75 s / 43 s | 0% · – · **38** | 20% · 72 s · **102** | 100% · 41 s · **198** |  |
| Loopline | easy | 120 s / 21 s | 63% · 93 s · **145** | 100% · 42 s · **186** | 100% · 18 s · **198** | R a beginner finishes 63% |
|  | normal | 75 s / 27 s | 0% · – · **59** | 93% · 58 s · **167** | 100% · 28 s · **198** |  |
|  | hard | 115 s / 38 s | 0% · – · **63** | 70% · 76 s · **153** | 100% · 36 s · **196** |  |
|  | expert | 120 s / 53 s | 0% · – · **49** | 43% · 91 s · **133** | 100% · 50 s · **196** | C its own player takes 42% of 120 s |
| Regions | easy | 100 s / 17 s | 100% · 76 s · **173** | 100% · 34 s · **191** | 100% · 17 s · **200** |  |
|  | normal | 75 s / 27 s | 0% · – · **70** | 100% · 59 s · **178** | 100% · 28 s · **199** |  |
|  | hard | 115 s / 49 s | 0% · – · **60** | 55% · 80 s · **142** | 100% · 51 s · **195** |  |
|  | expert | 120 s / 53 s | 0% · – · **56** | 48% · 94 s · **135** | 98% · 55 s · **192** | C its own player takes 46% of 120 s |
| Island Link | easy | 110 s / 13 s | 73% · 87 s · **141** | 100% · 32 s · **189** | 100% · 14 s · **199** | R a beginner finishes 73% |
|  | normal | 90 s / 26 s | 3% · 80 s · **41** | 95% · 61 s · **171** | 100% · 25 s · **199** |  |
|  | hard | 105 s / 37 s | 3% · 93 s · **16** | 57% · 79 s · **128** | 100% · 39 s · **196** |  |
|  | expert | 120 s / 49 s | 0% · – · **17** | 43% · 99 s · **117** | 100% · 51 s · **195** | C its own player takes 42% of 120 s |
| Kakuro | easy | 115 s / 22 s | 85% · 89 s · **159** | 100% · 44 s · **187** | 100% · 22 s · **198** |  |
|  | normal | 110 s / 45 s | 0% · – · **67** | 95% · 86 s · **170** | 100% · 43 s · **198** |  |
|  | hard | 115 s / 55 s | 0% · – · **59** | 70% · 107 s · **151** | 100% · 54 s · **198** |  |
|  | expert | 120 s / 71 s | 0% · – · **48** | 10% · 117 s · **103** | 98% · 72 s · **191** |  |
| Crowns | easy | 55 s / 9 s | 98% · 39 s · **176** | 100% · 18 s · **193** | 100% · 9 s · **199** |  |
|  | normal | 70 s / 25 s | 0% · – · **59** | 90% · 49 s · **175** | 100% · 25 s · **198** |  |
|  | hard | 100 s / 47 s | 0% · – · **40** | 57% · 90 s · **145** | 100% · 47 s · **197** |  |
|  | expert | 110 s / 85 s | 0% · – · **26** | 0% · – · **67** | 98% · 85 s · **192** |  |
| Common Ground | easy | 60 s / – | 100% · 60 s · **176** | 100% · 60 s · **196** | 100% · 60 s · **200** | = good 196, master 200 |
|  | normal | 60 s / – | 0% · – · **82** | 100% · 60 s · **187** | 100% · 60 s · **200** |  |
|  | hard | 60 s / – | 0% · – · **67** | 85% · 60 s · **175** | 100% · 60 s · **200** |  |
|  | expert | 60 s / – | 0% · – · **61** | 55% · 60 s · **148** | 100% · 60 s · **200** |  |
| Three Cups | easy | 74 s / – | 90% · 74 s · **174** | 100% · 74 s · **197** | 100% · 74 s · **200** | = good 197, master 200 |
|  | normal | 74 s / – | 23% · 74 s · **87** | 88% · 74 s · **178** | 100% · 74 s · **199** |  |
|  | hard | 74 s / – | 5% · 74 s · **37** | 65% · 74 s · **148** | 100% · 74 s · **200** |  |
|  | expert | 74 s / – | 0% · – · **10** | 38% · 74 s · **99** | 93% · 74 s · **188** |  |
| Snap | easy | 79 s / – | 73% · 79 s · **151** | 100% · 79 s · **197** | 100% · 79 s · **200** | R a beginner finishes 73%; = good 197, master 200 |
|  | normal | 70 s / – | 0% · – · **37** | 85% · 70 s · **178** | 100% · 70 s · **199** |  |
|  | hard | 70 s / – | 0% · – · **23** | 68% · 70 s · **161** | 100% · 70 s · **200** |  |
|  | expert | 70 s / – | 0% · – · **3** | 55% · 70 s · **144** | 100% · 70 s · **198** |  |
| Who Blows First | easy | 90 s / – | 88% · 90 s · **158** | 100% · 90 s · **188** | 100% · 90 s · **200** |  |
|  | normal | 90 s / – | 20% · 90 s · **67** | 95% · 90 s · **180** | 100% · 90 s · **198** |  |
|  | hard | 90 s / – | 13% · 90 s · **57** | 90% · 90 s · **170** | 100% · 90 s · **198** |  |
|  | expert | 90 s / – | 0% · – · **26** | 57% · 90 s · **133** | 100% · 90 s · **196** |  |
| Trio | easy | 120 s / 22 s | 73% · 91 s · **147** | 100% · 40 s · **194** | 100% · 23 s · **200** | R a beginner finishes 73% |
|  | normal | 80 s / 38 s | 0% · – · **52** | 95% · 66 s · **162** | 100% · 39 s · **199** |  |
|  | hard | 90 s / 46 s | 0% · – · **47** | 85% · 79 s · **155** | 100% · 46 s · **199** |  |
|  | expert | 70 s / 38 s | 0% · – · **41** | 57% · 65 s · **137** | 100% · 38 s · **199** |  |
| Hundred Metres | easy | 25 s / – | 88% · 18 s · **165** | 100% · 11 s · **197** | 100% · 10 s · **200** | = good 197, master 200 |
|  | normal | 25 s / – | 15% · 21 s · **121** | 100% · 13 s · **186** | 100% · 10 s · **200** |  |
|  | hard | 25 s / – | 0% · – · **102** | 100% · 16 s · **170** | 100% · 10 s · **199** |  |
|  | expert | 25 s / – | 0% · – · **94** | 98% · 18 s · **156** | 100% · 11 s · **194** | S a good player finishes 98%; C its own player takes 44% of 25 s |
| Round Trip | easy | 40 s / 8 s | 100% · 28 s · **172** | 100% · 14 s · **194** | 100% · 7 s · **200** |  |
|  | normal | 35 s / 11 s | 23% · 34 s · **109** | 100% · 20 s · **185** | 100% · 11 s · **199** |  |
|  | hard | 30 s / 13 s | 0% · – · **52** | 95% · 25 s · **176** | 100% · 12 s · **198** |  |
|  | expert | 40 s / 20 s | 0% · – · **28** | 78% · 36 s · **152** | 100% · 19 s · **196** | S a good player finishes 78%; C its own player takes 49% of 40 s |
| True Colours | easy | 93 s / – | 85% · 46 s · **172** | 98% · 27 s · **193** | 100% · 18 s · **200** |  |
|  | normal | 60 s / – | 5% · 42 s · **101** | 95% · 26 s · **188** | 100% · 18 s · **199** |  |
|  | hard | 60 s / – | 0% · – · **31** | 88% · 30 s · **177** | 100% · 20 s · **198** |  |
|  | expert | 60 s / – | 0% · – · **10** | 25% · 30 s · **119** | 100% · 21 s · **197** |  |
| Landing Lights | easy | 78 s / – | 73% · 75 s · **170** | 93% · 75 s · **189** | 100% · 75 s · **191** | R a beginner finishes 73%; = good 189, master 191 |
|  | normal | 78 s / – | 60% · 75 s · **160** | 95% · 75 s · **183** | 95% · 75 s · **190** |  |
|  | hard | 78 s / – | 15% · 75 s · **131** | 80% · 75 s · **171** | 98% · 75 s · **182** |  |
|  | expert | 78 s / – | 0% · – · **98** | 30% · 75 s · **131** | 73% · 75 s · **166** | R a master finishes 73% |
| Fragile | easy | 63 s / – | 60% · 63 s · **151** | 95% · 63 s · **172** | 100% · 63 s · **188** | R a beginner finishes 60% |
|  | normal | 63 s / – | 0% · – · **68** | 80% · 63 s · **172** | 98% · 63 s · **194** |  |
|  | hard | 63 s / – | 0% · – · **50** | 33% · 63 s · **147** | 80% · 63 s · **172** | R a master finishes 80% |
|  | expert | 63 s / – | 0% · – · **48** | 23% · 63 s · **140** | 68% · 63 s · **168** | R a master finishes 68% |
| Codebreaker | easy | 85 s / 14 s | 90% · 53 s · **169** | 98% · 27 s · **184** | 100% · 14 s · **192** |  |
|  | normal | 50 s / 23 s | 0% · – · **113** | 85% · 36 s · **170** | 95% · 22 s · **184** |  |
|  | hard | 105 s / 42 s | 0% · – · **88** | 75% · 90 s · **156** | 98% · 43 s · **188** |  |
|  | expert | 120 s / 66 s | 0% · – · **89** | 48% · 105 s · **150** | 100% · 60 s · **189** |  |
| Blueprint | easy | 40 s / 7 s | 95% · 25 s · **180** | 100% · 12 s · **196** | 100% · 6 s · **200** | = good 196, master 200 |
|  | normal | 45 s / 11 s | 60% · 41 s · **150** | 100% · 21 s · **192** | 100% · 11 s · **200** | C its own player takes 46% of 45 s |
|  | hard | 50 s / 22 s | 0% · – · **47** | 83% · 43 s · **166** | 100% · 22 s · **199** |  |
|  | expert | 55 s / 27 s | 0% · – · **40** | 78% · 53 s · **161** | 100% · 27 s · **199** | S a good player finishes 78%; C its own player takes 49% of 55 s |
| Untangle | easy | 30 s / 5 s | 98% · 18 s · **178** | 100% · 8 s · **194** | 100% · 4 s · **199** |  |
|  | normal | 30 s / 8 s | 13% · 25 s · **73** | 100% · 16 s · **185** | 100% · 7 s · **200** |  |
|  | hard | 40 s / 13 s | 0% · – · **30** | 90% · 29 s · **171** | 100% · 13 s · **198** |  |
|  | expert | 45 s / 18 s | 0% · – · **20** | 70% · 37 s · **152** | 100% · 18 s · **198** | S a good player finishes 70%; C its own player takes 39% of 45 s |
| One Match | easy | 117 s / – | 95% · 60 s · **171** | 100% · 38 s · **194** | 100% · 25 s · **200** |  |
|  | normal | 117 s / – | 33% · 58 s · **137** | 98% · 40 s · **189** | 100% · 27 s · **200** |  |
|  | hard | 117 s / – | 3% · 70 s · **111** | 63% · 58 s · **158** | 100% · 40 s · **193** |  |
|  | expert | 117 s / – | 0% · – · **86** | 50% · 58 s · **134** | 93% · 42 s · **188** |  |
| Tight Fit | easy | 79 s / – | 100% · 44 s · **170** | 100% · 31 s · **194** | 100% · 28 s · **199** | = good 194, master 199 |
|  | normal | 79 s / – | 40% · 50 s · **116** | 100% · 35 s · **191** | 100% · 30 s · **199** |  |
|  | hard | 79 s / – | 0% · – · **47** | 100% · 38 s · **185** | 100% · 33 s · **200** |  |
|  | expert | 79 s / – | 0% · – · **3** | 98% · 42 s · **177** | 100% · 36 s · **198** |  |

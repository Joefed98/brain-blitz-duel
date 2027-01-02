# Puzzle levels, measured (2 January 2027): before

Every live puzzle at every level, 40 real room deals each, played by three computer solvers with human-like speed and
error and graded by the server's own code. A beginner takes about twice a good player's time and slips about one move in
five; a master takes about half a good player's time and hardly slips. Nobody has played these on a phone: the numbers
compare levels with each other, not with one real person.

Each cell: how often they finish · the middle finish time · **the mean score**. "Wrong" marks: **R** out of reach of the
player the level is for, **S** too soft at the top, **=** two players scoring the same, **L** no harder than the level below,
**C** the clock is far longer than the finish, **P** a par time nobody or nearly everybody beats.

Made with `bun scripts/difficulty/measure.ts all --seeds=40 --jobs=4 --json=…` and `bun scripts/difficulty/marks.ts`.

## At a glance

Each cell: the clock, then beginner · good · master as finish rate and mean score.

| Puzzle | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Nucleus | 120 s: 0% 92 · 80% 184 · 100% 200 | 100 s: 0% 58 · 90% 188 · 98% 198 | 80 s: 0% 61 · 80% 178 · 93% 194 | 75 s: 0% 52 · 68% 168 · 93% 194 |
| Interlock | 120 s: 73% 147 · 100% 199 · 100% 200 | 100 s: 0% 53 · 100% 190 · 100% 200 | 90 s: 0% 36 · 48% 128 · 100% 200 | 70 s: 0% 25 · 0% 51 · 100% 194 |
| Counterweight | 90 s: 100% 199 · 100% 200 · 100% 200 | 90 s: 0% 61 · 100% 194 · 100% 200 | 120 s: 0% 5 · 100% 185 · 100% 199 | 120 s: 0% 1 · 33% 81 · 100% 199 |
| Exact | 75 s: 100% 196 · 100% 200 · 100% 200 | 75 s: 33% 106 · 100% 195 · 100% 200 | 100 s: 0% 71 · 3% 99 · 100% 191 | 120 s: 0% 35 · 0% 71 · 40% 139 |
| Ascend | 40 s: 100% 180 · 100% 193 · 100% 199 | 45 s: 100% 177 · 100% 188 · 100% 198 | 42 s: 15% 107 · 93% 170 · 100% 197 | 55 s: 0% 83 · 30% 129 · 100% 193 |
| Double Take | 60 s: 100% 198 · 100% 200 · 100% 200 | 60 s: 0% 82 · 100% 194 · 100% 200 | 75 s: 0% 51 · 5% 105 · 100% 200 | 90 s: 0% 52 · 5% 111 · 100% 200 |
| Forage | 120 s: 80% 166 · 100% 200 · 100% 200 | 100 s: 38% 133 · 100% 199 · 100% 200 | 80 s: 3% 87 · 100% 197 · 100% 200 | 75 s: 8% 87 · 100% 197 · 100% 200 |
| Gridlock | 60 s: 75% 167 · 100% 199 · 100% 199 | 60 s: 13% 99 · 78% 175 · 78% 178 | 70 s: 0% 71 · 73% 154 · 95% 193 | 75 s: 0% 58 · 63% 145 · 93% 192 |
| Tessellate | 60 s: 68% 151 · 100% 200 · 100% 200 | 60 s: 0% 56 · 55% 148 · 100% 200 | 70 s: 0% 55 · 95% 176 · 100% 200 | 70 s: 0% 49 · 57% 151 · 100% 200 |
| Pipeline | 75 s: 38% 141 · 100% 192 · 100% 200 | 75 s: 0% 58 · 65% 157 · 100% 200 | 90 s: 0% 53 · 28% 136 · 100% 200 | 110 s: 0% 52 · 0% 120 · 100% 200 |
| Box Six | 120 s: 0% 53 · 53% 138 · 100% 197 | 120 s: 0% 47 · 15% 118 · 100% 198 | 120 s: 0% 44 · 0% 105 · 100% 197 | 120 s: 0% 44 · 0% 105 · 100% 198 |
| Chroma Lines | 75 s: 68% 153 · 100% 197 · 100% 200 | 75 s: 0% 65 · 85% 167 · 100% 199 | 75 s: 0% 47 · 38% 126 · 100% 198 | 70 s: 0% 40 · 3% 90 · 100% 194 |
| Skid | 90 s: 100% 188 · 100% 198 · 100% 199 | 90 s: 3% 81 · 95% 182 · 100% 200 | 100 s: 0% 70 · 90% 170 · 100% 200 | 100 s: 0% 46 · 57% 129 · 100% 199 |
| Heave | 75 s: 0% 20 · 85% 169 · 100% 200 | 90 s: 0% 27 · 40% 117 · 100% 197 | 100 s: 0% 35 · 3% 89 · 100% 188 | 110 s: 0% 42 · 30% 128 · 93% 182 |
| Lightbender | 90 s: 93% 174 · 100% 197 · 100% 200 | 60 s: 18% 48 · 95% 188 · 100% 200 | 60 s: 0% 0 · 40% 80 · 100% 191 | 75 s: 0% 1 · 55% 105 · 100% 198 |
| Hanoi | 90 s: 3% 100 · 100% 195 · 100% 200 | 90 s: 0% 61 · 88% 169 · 100% 200 | 90 s: 0% 51 · 28% 130 · 100% 199 | 120 s: 0% 40 · 0% 95 · 100% 196 |
| Labyrinth | 60 s: 5% 107 · 100% 187 · 100% 195 | 60 s: 0% 55 · 53% 144 · 98% 180 | 100 s: 0% 36 · 5% 104 · 100% 197 | 120 s: 0% 24 · 0% 65 · 100% 195 |
| Polypotions | 90 s: 70% 154 · 100% 200 · 100% 200 | 90 s: 0% 51 · 98% 186 · 100% 200 | 90 s: 0% 36 · 53% 141 · 100% 199 | 120 s: 0% 69 · 100% 192 · 100% 200 |
| Safe Cracker | 75 s: 100% 185 · 100% 198 · 100% 200 | 75 s: 85% 169 · 100% 197 · 100% 200 | 90 s: 35% 140 · 100% 192 · 100% 200 | 120 s: 25% 137 · 100% 195 · 100% 199 |
| Bomb Defusal | 90 s: 57% 113 · 100% 195 · 100% 200 | 75 s: 8% 39 · 100% 188 · 100% 200 | 72 s: 0% 7 · 80% 154 · 100% 200 | 64 s: 0% 2 · 88% 170 · 100% 200 |
| Topsy-Turvy | 120 s: 93% 185 · 100% 198 · 100% 200 | 120 s: 3% 77 · 60% 137 · 90% 188 | 120 s: 0% 62 · 18% 106 · 98% 196 | 120 s: 0% 45 · 0% 78 · 95% 193 |
| Don’t Break the Chain | 60 s: 100% 186 · 100% 192 · 100% 200 | 45 s: 0% 65 · 0% 86 · 28% 138 | 60 s: 0% 51 · 0% 83 · 100% 178 | 70 s: 0% 32 · 0% 52 · 78% 158 |
| Mosaic | 90 s: 38% 124 · 100% 197 · 100% 200 | 120 s: 0% 58 · 90% 168 · 100% 199 | 120 s: 0% 49 · 60% 147 · 100% 198 | 100 s: 0% 29 · 0% 77 · 100% 193 |
| Matchmaker | 94 s: 98% 174 · 100% 198 · 100% 200 | 96 s: 0% 65 · 100% 192 · 100% 199 | 98 s: 0% 29 · 93% 170 · 100% 197 | 100 s: 0% 13 · 0% 87 · 100% 193 |
| Colour Flood | 60 s: 100% 191 · 100% 200 · 100% 200 | 60 s: 18% 107 · 100% 198 · 100% 200 | 60 s: 0% 38 · 65% 152 · 100% 200 | 75 s: 0% 38 · 63% 153 · 100% 200 |
| Turntable | 60 s: 98% 193 · 100% 200 · 100% 200 | 60 s: 80% 161 · 100% 196 · 100% 200 | 60 s: 18% 70 · 98% 189 · 100% 200 | 60 s: 0% 38 · 83% 166 · 100% 200 |
| Minefield | 93 s: 93% 187 · 98% 194 · 100% 200 | 93 s: 78% 169 · 88% 184 · 100% 200 | 93 s: 3% 100 · 45% 142 · 98% 194 | 108 s: 0% 69 · 0% 95 · 95% 184 |
| Bonk | 63 s: 10% 131 · 100% 175 · 100% 198 | 63 s: 0% 82 · 68% 154 · 100% 188 | 63 s: 0% 65 · 15% 142 · 100% 179 | 63 s: 0% 40 · 10% 134 · 100% 172 |
| Tents and Trees | 90 s: 48% 128 · 100% 194 · 100% 199 | 90 s: 0% 53 · 93% 168 · 100% 200 | 120 s: 0% 24 · 0% 71 · 100% 189 | 115 s: 0% 16 · 0% 50 · 65% 156 |
| Shikaku | 90 s: 35% 122 · 100% 193 · 100% 199 | 90 s: 0% 53 · 45% 137 · 100% 199 | 120 s: 0% 28 · 0% 78 · 100% 187 | 120 s: 0% 19 · 0% 58 · 75% 163 |
| Lamplighter | 120 s: 13% 106 · 100% 188 · 100% 199 | 90 s: 0% 45 · 10% 105 · 100% 196 | 120 s: 0% 56 · 80% 157 · 100% 198 | 120 s: 0% 48 · 35% 129 · 100% 198 |
| Ball Tracker | 60 s: 100% 197 · 100% 200 · 100% 200 | 60 s: 38% 73 · 100% 193 · 100% 200 | 60 s: 0% 11 · 48% 97 · 100% 200 | 60 s: 0% 11 · 0% 19 · 73% 129 |
| Lookout | 90 s: 100% 194 · 100% 199 · 100% 200 | 90 s: 90% 164 · 100% 197 · 100% 200 | 90 s: 3% 81 · 100% 182 · 100% 200 | 90 s: 0% 54 · 30% 126 · 100% 200 |
| Roundabout | 120 s: 98% 184 · 100% 199 · 100% 200 | 100 s: 0% 99 · 88% 179 · 100% 200 | 95 s: 0% 86 · 75% 165 · 100% 200 | 90 s: 0% 68 · 8% 121 · 100% 199 |
| Strikeout | 120 s: 90% 176 · 100% 198 · 100% 199 | 100 s: 18% 100 · 100% 192 · 100% 198 | 100 s: 0% 52 · 68% 153 · 95% 189 | 70 s: 0% 35 · 0% 76 · 88% 175 |
| Swapword | 120 s: 85% 168 · 100% 199 · 100% 200 | 120 s: 20% 108 · 100% 195 · 100% 200 | 110 s: 0% 39 · 20% 109 · 100% 199 | 110 s: 0% 28 · 0% 74 · 100% 194 |
| Word Thief | 90 s: 68% 157 · 95% 188 · 100% 198 | 90 s: 57% 146 · 93% 185 · 100% 197 | 80 s: 70% 157 · 88% 184 · 100% 199 | 75 s: 45% 138 · 83% 178 · 100% 198 |
| Tenfall | 93 s: 100% 195 · 100% 194 · 100% 193 | 93 s: 0% 102 · 98% 182 · 100% 190 | 93 s: 0% 59 · 5% 104 · 80% 166 | 93 s: 0% 37 · 3% 69 · 18% 115 |
| Pull! | 63 s: 25% 126 · 100% 184 · 100% 199 | 63 s: 0% 92 · 88% 169 · 100% 197 | 63 s: 0% 62 · 38% 143 · 100% 191 | 63 s: 0% 54 · 0% 119 · 100% 175 |
| Integer Pyramid | 70 s: 57% 148 · 100% 200 · 100% 200 | 70 s: 0% 65 · 98% 180 · 100% 200 | 70 s: 0% 56 · 60% 151 · 100% 200 | 70 s: 0% 50 · 43% 140 · 100% 199 |
| Trail | 60 s: 0% 55 · 88% 168 · 100% 200 | 75 s: 0% 50 · 75% 159 · 100% 199 | 90 s: 0% 21 · 0% 56 · 85% 168 | 110 s: 0% 23 · 0% 54 · 65% 154 |
| Checkout | 90 s: 78% 161 · 100% 199 · 100% 200 | 90 s: 0% 60 · 88% 180 · 100% 200 | 90 s: 0% 27 · 18% 91 · 98% 197 | 90 s: 0% 19 · 0% 56 · 100% 196 |
| Ballpark | 70 s: 0% 86 · 100% 190 · 100% 199 | 70 s: 0% 50 · 100% 151 · 100% 199 | 70 s: 0% 34 · 23% 102 · 100% 199 | 65 s: 0% 33 · 0% 83 · 100% 197 |
| Loopline | 90 s: 28% 114 · 100% 191 · 100% 198 | 90 s: 0% 72 · 95% 179 · 100% 199 | 120 s: 0% 32 · 3% 87 · 100% 186 | 120 s: 0% 22 · 0% 57 · 60% 154 |
| Regions | 90 s: 93% 170 · 100% 198 · 100% 200 | 90 s: 0% 84 · 100% 188 · 100% 200 | 120 s: 0% 31 · 0% 73 · 100% 187 | 120 s: 0% 23 · 0% 55 · 15% 126 |
| Island Link | 90 s: 43% 99 · 100% 195 · 100% 199 | 90 s: 3% 41 · 95% 176 · 100% 199 | 120 s: 0% 8 · 5% 57 · 100% 192 | 120 s: 0% 4 · 0% 22 · 80% 164 |
| Kakuro | 120 s: 33% 118 · 100% 190 · 100% 199 | 120 s: 0% 55 · 38% 130 · 100% 197 | 120 s: 0% 48 · 3% 100 · 100% 191 | 120 s: 0% 38 · 0% 78 · 83% 171 |
| Crowns | 60 s: 100% 183 · 100% 198 · 100% 200 | 90 s: 13% 88 · 100% 192 · 100% 199 | 120 s: 0% 30 · 3% 87 · 100% 192 | 120 s: 0% 10 · 0% 25 · 0% 59 |
| Common Ground | 60 s: 25% 123 · 100% 194 · 100% 199 | 60 s: 0% 90 · 100% 189 · 100% 200 | 60 s: 0% 87 · 100% 193 · 100% 200 | 60 s: 0% 77 · 100% 187 · 100% 200 |
| Three Cups | 74 s: 30% 100 · 95% 188 · 100% 200 | 74 s: 15% 63 · 80% 166 · 100% 199 | 74 s: 0% 22 · 48% 123 · 98% 196 | 74 s: 0% 11 · 25% 76 · 90% 184 |
| Snap | 70 s: 18% 82 · 93% 185 · 100% 199 | 70 s: 5% 69 · 80% 174 · 100% 199 | 70 s: 0% 67 · 80% 172 · 100% 199 | 70 s: 5% 68 · 80% 173 · 100% 198 |
| Who Blows First | 90 s: 88% 158 · 100% 188 · 100% 200 | 90 s: 20% 67 · 95% 180 · 100% 198 | 90 s: 13% 57 · 90% 170 · 100% 198 | 90 s: 0% 26 · 57% 133 · 100% 196 |
| Trio | 90 s: 35% 111 · 100% 195 · 100% 200 | 90 s: 0% 59 · 100% 172 · 100% 200 | 90 s: 0% 47 · 85% 156 · 100% 200 | 90 s: 0% 52 · 95% 178 · 100% 200 |
| Hundred Metres | 25 s: 65% 150 · 100% 194 · 100% 200 | 25 s: 15% 121 · 100% 186 · 100% 200 | 25 s: 0% 102 · 100% 170 · 100% 199 | 25 s: 0% 94 · 98% 156 · 100% 194 |
| Round Trip | 60 s: 100% 186 · 100% 198 · 100% 200 | 75 s: 100% 177 · 100% 194 · 100% 198 | 90 s: 100% 174 · 100% 196 · 100% 199 | 90 s: 98% 169 · 100% 191 · 100% 199 |
| True Colours | 60 s: 30% 124 · 98% 191 · 100% 199 | 60 s: 5% 101 · 95% 188 · 100% 199 | 60 s: 0% 31 · 88% 177 · 100% 198 | 60 s: 0% 2 · 10% 96 · 100% 196 |
| Fragile | 63 s: 0% 104 · 100% 196 · 100% 200 | 63 s: 0% 68 · 80% 172 · 98% 194 | 63 s: 0% 46 · 30% 144 · 78% 169 | 63 s: 0% 37 · 0% 124 · 70% 167 |
| Codebreaker | 60 s: 55% 151 · 98% 184 · 100% 192 | 75 s: 20% 136 · 95% 182 · 95% 186 | 90 s: 0% 86 · 23% 134 · 98% 184 | 110 s: 0% 70 · 5% 124 · 100% 185 |
| Blueprint | 75 s: 100% 198 · 100% 200 · 100% 200 | 90 s: 100% 197 · 100% 200 · 100% 200 | 105 s: 93% 171 · 100% 200 · 100% 200 | 110 s: 60% 151 · 100% 200 · 100% 200 |
| Untangle | 60 s: 100% 196 · 100% 199 · 100% 200 | 75 s: 100% 193 · 100% 197 · 100% 200 | 90 s: 98% 181 · 100% 198 · 100% 200 | 120 s: 98% 178 · 100% 197 · 100% 200 |
| One Match | 117 s: 95% 171 · 100% 194 · 100% 200 | 117 s: 83% 163 · 100% 195 · 100% 200 | 117 s: 10% 123 · 85% 171 · 100% 197 | 117 s: 5% 118 · 83% 166 · 100% 197 |
| Tight Fit | 79 s: 100% 181 · 100% 195 · 100% 199 | 79 s: 78% 152 · 100% 194 · 100% 199 | 79 s: 23% 104 · 100% 192 · 100% 200 | 79 s: 0% 30 · 100% 191 · 100% 198 |
| Landing Lights | 78 s: 18% 106 · 78% 163 · 90% 173 | 78 s: 0% 90 · 48% 144 · 83% 167 | 78 s: 0% 68 · 5% 116 · 35% 141 | 78 s: 0% 59 · 0% 87 · 10% 121 |

## What is wrong, worst first

273 marks on 160 of the 252 levels; every one of the 63 puzzles has at least one. At most six are listed for a puzzle.

1. **Landing Lights (attention)**: Expert: a master finishes 10%; Easy: a beginner finishes 18%; Hard: a master finishes 35%; Hard: a good player finishes 5%; Normal: a good player finishes 48%; Normal: a master finishes 83%
2. **Don’t Break the Chain (speed)**: Normal: a good player finishes 0%; Normal: a master finishes 28%; Hard: no harder than the level below (+7 points); Hard: a good player finishes 0%; Easy: beginner 186, good 192
3. **Box Six (logic)**: Easy: a beginner finishes 0%; Normal: a good player finishes 15%; Hard: a good player finishes 0%; Expert: no harder than the level below (+0 points); Hard: nobody beats the 44 s par; Expert: nobody beats the 51 s par
4. **Heave (pattern)**: Easy: a beginner finishes 0%; Expert: no harder than the level below (+13 points); Normal: a good player finishes 40%; Hard: a good player finishes 3%
5. **Blueprint (pattern)**: Easy: good 200, master 200; Normal: good 200, master 200; Hard: good 200, master 200; Expert: good 200, master 200; Easy: beginner 198, good 200; Normal: beginner 197, good 200
6. **Untangle (pattern)**: Easy: good 199, master 200; Hard: good 198, master 200; Easy: beginner 196, good 199; Expert: its own player takes 15% of 120 s; Normal: good 197, master 200; Expert: a good player finishes 100%
7. **Tenfall (speed)**: Expert: a master finishes 18%; Hard: a good player finishes 5%; Easy: good 194, master 193; Hard: a master finishes 80%; Easy: beginner 195, good 194
8. **Trail (logic)**: Easy: a beginner finishes 0%; Hard: a good player finishes 0%; Expert: a master finishes 65%; Hard: a master finishes 85%; Normal: a good player finishes 75%
9. **Polypotions (logic)**: Expert: no harder than the level below (+28 points); Easy: good 200, master 200; Easy: a beginner finishes 70%; Expert: a good player finishes 100%; Expert: its own player takes 29% of 120 s; Easy: nearly every good player beats the 45 s par (100%)
10. **Kakuro (number)**: Easy: a beginner finishes 33%; Normal: a good player finishes 38%; Hard: a good player finishes 3%; Hard: nobody beats the 60 s par; Expert: nobody beats the 77 s par
11. **Regions (logic)**: Expert: a master finishes 15%; Hard: a good player finishes 0%; Easy: good 198, master 200; Hard: nobody beats the 78 s par; Expert: nobody beats the 88 s par; Easy: nearly every good player beats the 45 s par (98%)
12. **Exact (number)**: Expert: a master finishes 40%; Hard: a good player finishes 3%; Easy: good 200, master 200; Easy: beginner 196, good 200; Easy: even a beginner beats the 30 s par (50%); Easy: its own player takes 38% of 75 s
13. **Labyrinth (attention)**: Easy: a beginner finishes 5%; Hard: a good player finishes 5%; Normal: a good player finishes 53%
14. **Tessellate (pattern)**: Hard: no harder than the level below (+9 points); Normal: a good player finishes 55%; Easy: good 200, master 200; Easy: a beginner finishes 68%; Easy: nearly every good player beats the 40 s par (100%); Expert: its own player takes 49% of 70 s
15. **Fragile (speed)**: Easy: a beginner finishes 0%; Hard: a master finishes 78%; Expert: a master finishes 70%; Easy: good 196, master 200
16. **Loopline (logic)**: Easy: a beginner finishes 28%; Hard: a good player finishes 3%; Expert: a master finishes 60%; Expert: nobody beats the 74 s par
17. **Crowns (logic)**: Expert: a master finishes 0%; Hard: a good player finishes 3%; Easy: good 198, master 200
18. **Tents and Trees (logic)**: Hard: a good player finishes 0%; Easy: a beginner finishes 48%; Expert: a master finishes 65%; Hard: nobody beats the 69 s par; Expert: nobody beats the 85 s par
19. **Shikaku (logic)**: Easy: a beginner finishes 35%; Hard: a good player finishes 0%; Normal: a good player finishes 45%
20. **Lamplighter (logic)**: Easy: a beginner finishes 13%; Normal: a good player finishes 10%; Expert: its own player takes 47% of 120 s
21. **Gridlock (pattern)**: Normal: a master finishes 78%; Easy: good 199, master 199; Easy: a beginner finishes 75%; Normal: a good player finishes 78%; Normal: good 175, master 178; Easy: nearly every good player beats the 40 s par (100%)
22. **Bonk (speed)**: Easy: a beginner finishes 10%; Hard: a good player finishes 15%; Normal: a good player finishes 68%
23. **Trio (pattern)**: Easy: a beginner finishes 35%; Expert: no harder than the level below (+9 points); Expert: a good player finishes 95%; Expert: its own player takes 43% of 90 s
24. **Island Link (logic)**: Easy: a beginner finishes 43%; Hard: a good player finishes 5%; Hard: nobody beats the 51 s par; Expert: nobody beats the 83 s par; Easy: nearly every good player beats the 45 s par (83%); Easy: good 195, master 199
25. **Ballpark (number)**: Easy: a beginner finishes 0%; Hard: a good player finishes 23%; Easy: nearly every good player beats the 45 s par (83%)
26. **Topsy-Turvy (pattern)**: Hard: a good player finishes 18%; Normal: a good player finishes 60%; Normal: a master finishes 90%; Easy: good 198, master 200; Easy: its own player takes 33% of 120 s
27. **Snap (speed)**: Easy: a beginner finishes 18%; Expert: no harder than the level below (+1 points); Hard: no harder than the level below (-1 points)
28. **Hanoi (logic)**: Easy: a beginner finishes 3%; Hard: a good player finishes 28%; Easy: good 195, master 200
29. **Forage (word)**: Easy: good 200, master 200; Normal: good 199, master 200; Expert: no harder than the level below (-0 points); Hard: good 197, master 200; Expert: good 197, master 200; Easy: nearly every good player beats the 50 s par (95%)
30. **Pipeline (pattern)**: Easy: a beginner finishes 38%; Normal: a good player finishes 65%; Hard: a good player finishes 28%
31. **Nucleus (word)**: Easy: a beginner finishes 0%; Expert: its own player takes 31% of 75 s; Expert: a good player finishes 68%; Normal: its own player takes 46% of 100 s
32. **Double Take (attention)**: Hard: a good player finishes 5%; Easy: good 200, master 200; Easy: beginner 198, good 200; Easy: its own player takes 44% of 60 s
33. **Checkout (number)**: Hard: a good player finishes 18%; Easy: good 199, master 200; Easy: a beginner finishes 78%; Easy: even a beginner beats the 60 s par (50%)
34. **Bomb Defusal (attention)**: Easy: a beginner finishes 57%; Expert: no harder than the level below (+3 points); Expert: a good player finishes 88%; Expert: its own player takes 36% of 64 s; Easy: good 195, master 200
35. **Ball Tracker (logic)**: Easy: good 200, master 200; Expert: a master finishes 73%; Easy: beginner 197, good 200; Easy: its own player takes 26% of 60 s; Normal: its own player takes 35% of 60 s; Expert: beginner 11, good 19
36. **Common Ground (attention)**: Easy: a beginner finishes 25%; Hard: no harder than the level below (+0 points)
37. **Word Thief (word)**: Hard: no harder than the level below (+4 points); Easy: a beginner finishes 68%; Expert: a good player finishes 83%; Easy: nearly every good player beats the 50 s par (85%)
38. **Round Trip (logic)**: Expert: a good player finishes 100%; Easy: good 198, master 200; Expert: its own player takes 19% of 90 s; Normal: its own player takes 25% of 75 s; Hard: its own player takes 27% of 90 s; Hard: good 196, master 199
39. **Turntable (pattern)**: Easy: good 200, master 200; Normal: its own player takes 26% of 60 s; Expert: a good player finishes 83%; Expert: its own player takes 33% of 60 s; Easy: its own player takes 34% of 60 s; Easy: beginner 193, good 200
40. **Safe Cracker (logic)**: Easy: good 198, master 200; Expert: a good player finishes 100%; Normal: good 197, master 200; Expert: its own player takes 28% of 120 s; Easy: nearly every good player beats the 30 s par (95%); Normal: its own player takes 39% of 75 s
41. **Integer Pyramid (number)**: Easy: a beginner finishes 57%; Easy: good 200, master 200; Easy: nearly every good player beats the 40 s par (93%); Expert: its own player takes 50% of 70 s
42. **Mosaic (logic)**: Easy: a beginner finishes 38%; Easy: good 197, master 200; Easy: nearly every good player beats the 60 s par (100%)
43. **Codebreaker (logic)**: Easy: a beginner finishes 55%; Hard: a good player finishes 23%; Normal: good 182, master 186; Normal: its own player takes 49% of 75 s
44. **Counterweight (number)**: Easy: good 200, master 200; Easy: beginner 199, good 200; Easy: even a beginner beats the 60 s par (98%); Expert: its own player takes 44% of 120 s; Easy: its own player takes 49% of 90 s
45. **Colour Flood (logic)**: Easy: good 200, master 200; Normal: good 198, master 200; Easy: nearly every good player beats the 30 s par (100%); Expert: a good player finishes 63%; Expert: its own player takes 44% of 75 s; Normal: its own player takes 50% of 60 s
46. **Pull! (speed)**: Easy: a beginner finishes 25%
47. **Three Cups (attention)**: Easy: a beginner finishes 30%
48. **True Colours (speed)**: Easy: a beginner finishes 30%
49. **Lookout (word)**: Easy: good 199, master 200; Normal: good 197, master 200; Easy: beginner 194, good 199; Easy: nearly every good player beats the 40 s par (90%); Normal: its own player takes 45% of 90 s; Easy: its own player takes 47% of 90 s
50. **Swapword (word)**: Hard: a good player finishes 20%; Easy: good 199, master 200; Normal: good 195, master 200
51. **Hundred Metres (speed)**: Easy: a beginner finishes 65%; Expert: a good player finishes 98%; Expert: its own player takes 44% of 25 s
52. **Interlock (word)**: Easy: a beginner finishes 73%; Easy: good 199, master 200
53. **Chroma Lines (pattern)**: Easy: a beginner finishes 68%; Easy: good 197, master 200
54. **Roundabout (word)**: Easy: good 199, master 200; Easy: nearly every good player beats the 55 s par (95%)
55. **One Match (logic)**: Normal: no harder than the level below (-3 points); Expert: no harder than the level below (-3 points); Normal: good 195, master 200
56. **Strikeout (word)**: Easy: good 198, master 199; Easy: nearly every good player beats the 45 s par (83%)
57. **Skid (pattern)**: Easy: good 198, master 199; Expert: its own player takes 36% of 100 s; Easy: its own player takes 42% of 90 s
58. **Matchmaker (attention)**: Easy: good 198, master 200
59. **Ascend (speed)**: Easy: nearly every good player beats the 15 s par (95%); Normal: nearly every good player beats the 30 s par (98%); Easy: its own player takes 44% of 40 s
60. **Lightbender (pattern)**: Easy: good 197, master 200; Easy: its own player takes 45% of 90 s; Expert: its own player takes 47% of 75 s
61. **Tight Fit (pattern)**: Easy: good 195, master 199
62. **Minefield (logic)**: Easy: its own player takes 40% of 93 s; Easy: beginner 187, good 194

## Every level in full

| Puzzle | Level | Clock / par | Beginner | Good | Master | Wrong |
|---|---|---|---|---|---|---|
| Nucleus | easy | 120 s / 55 s | 0% · – · **92** | 80% · 44 s · **184** | 100% · 17 s · **200** | R a beginner finishes 0% |
|  | normal | 100 s / 50 s | 0% · – · **58** | 90% · 46 s · **188** | 98% · 19 s · **198** | C its own player takes 46% of 100 s |
|  | hard | 80 s / 45 s | 0% · – · **61** | 80% · 52 s · **178** | 93% · 20 s · **194** |  |
|  | expert | 75 s / 50 s | 0% · – · **52** | 68% · 55 s · **168** | 93% · 23 s · **194** | S a good player finishes 68%; C its own player takes 31% of 75 s |
| Interlock | easy | 120 s / 45 s | 73% · 103 s · **147** | 100% · 45 s · **199** | 100% · 21 s · **200** | R a beginner finishes 73%; = good 199, master 200 |
|  | normal | 100 s / 50 s | 0% · – · **53** | 100% · 67 s · **190** | 100% · 29 s · **200** |  |
|  | hard | 90 s / 50 s | 0% · – · **36** | 48% · 84 s · **128** | 100% · 41 s · **200** |  |
|  | expert | 70 s / 50 s | 0% · – · **25** | 0% · – · **51** | 100% · 53 s · **194** |  |
| Counterweight | easy | 90 s / 60 s | 100% · 44 s · **199** | 100% · 18 s · **200** | 100% · 10 s · **200** | = good 200, master 200; = beginner 199, good 200; C its own player takes 49% of 90 s; P even a beginner beats the 60 s par (98%) |
|  | normal | 90 s / 60 s | 0% · – · **61** | 100% · 63 s · **194** | 100% · 31 s · **200** |  |
|  | hard | 120 s / 75 s | 0% · – · **5** | 100% · 91 s · **185** | 100% · 41 s · **199** |  |
|  | expert | 120 s / 86 s | 0% · – · **1** | 33% · 102 s · **81** | 100% · 53 s · **199** | C its own player takes 44% of 120 s |
| Exact | easy | 75 s / 30 s | 100% · 29 s · **196** | 100% · 12 s · **200** | 100% · 6 s · **200** | = good 200, master 200; = beginner 196, good 200; C its own player takes 38% of 75 s; P even a beginner beats the 30 s par (50%) |
|  | normal | 75 s / 30 s | 33% · 67 s · **106** | 100% · 34 s · **195** | 100% · 16 s · **200** | = good 195, master 200; C its own player takes 45% of 75 s |
|  | hard | 100 s / 55 s | 0% · – · **71** | 3% · 93 s · **99** | 100% · 67 s · **191** | R a good player finishes 3% |
|  | expert | 120 s / 88 s | 0% · – · **35** | 0% · – · **71** | 40% · 104 s · **139** | R a master finishes 40% |
| Ascend | easy | 40 s / 15 s | 100% · 18 s · **180** | 100% · 12 s · **193** | 100% · 12 s · **199** | C its own player takes 44% of 40 s; P nearly every good player beats the 15 s par (95%) |
|  | normal | 45 s / 30 s | 100% · 30 s · **177** | 100% · 23 s · **188** | 100% · 21 s · **198** | P nearly every good player beats the 30 s par (98%) |
|  | hard | 42 s / 33 s | 15% · 41 s · **107** | 93% · 36 s · **170** | 100% · 33 s · **197** |  |
|  | expert | 55 s / 51 s | 0% · – · **83** | 30% · 53 s · **129** | 100% · 51 s · **193** |  |
| Double Take | easy | 60 s / – | 100% · 27 s · **198** | 100% · 13 s · **200** | 100% · 6 s · **200** | = good 200, master 200; = beginner 198, good 200; C its own player takes 44% of 60 s |
|  | normal | 60 s / – | 0% · – · **82** | 100% · 43 s · **194** | 100% · 21 s · **200** |  |
|  | hard | 75 s / – | 0% · – · **51** | 5% · 70 s · **105** | 100% · 46 s · **200** | R a good player finishes 5% |
|  | expert | 90 s / – | 0% · – · **52** | 5% · 86 s · **111** | 100% · 52 s · **200** |  |
| Forage | easy | 120 s / 50 s | 80% · 97 s · **166** | 100% · 38 s · **200** | 100% · 15 s · **200** | = good 200, master 200; P nearly every good player beats the 50 s par (95%) |
|  | normal | 100 s / 45 s | 38% · 89 s · **133** | 100% · 41 s · **199** | 100% · 15 s · **200** | = good 199, master 200 |
|  | hard | 80 s / 45 s | 3% · 68 s · **87** | 100% · 44 s · **197** | 100% · 17 s · **200** | = good 197, master 200 |
|  | expert | 75 s / 45 s | 8% · 71 s · **87** | 100% · 42 s · **197** | 100% · 16 s · **200** | = good 197, master 200; L no harder than the level below (-0 points) |
| Gridlock | easy | 60 s / 40 s | 75% · 41 s · **167** | 100% · 18 s · **199** | 100% · 9 s · **199** | R a beginner finishes 75%; = good 199, master 199; P nearly every good player beats the 40 s par (100%) |
|  | normal | 60 s / – | 13% · 56 s · **99** | 78% · 33 s · **175** | 78% · 15 s · **178** | R a good player finishes 78%; R a master finishes 78%; = good 175, master 178 |
|  | hard | 70 s / 28 s | 0% · – · **71** | 73% · 49 s · **154** | 95% · 22 s · **193** |  |
|  | expert | 75 s / 38 s | 0% · – · **58** | 63% · 53 s · **145** | 93% · 28 s · **192** | S a good player finishes 63%; C its own player takes 37% of 75 s |
| Tessellate | easy | 60 s / 40 s | 68% · 51 s · **151** | 100% · 24 s · **200** | 100% · 11 s · **200** | R a beginner finishes 68%; = good 200, master 200; P nearly every good player beats the 40 s par (100%) |
|  | normal | 60 s / – | 0% · – · **56** | 55% · 54 s · **148** | 100% · 26 s · **200** | R a good player finishes 55% |
|  | hard | 70 s / 35 s | 0% · – · **55** | 95% · 59 s · **176** | 100% · 28 s · **200** | L no harder than the level below (+9 points) |
|  | expert | 70 s / 37 s | 0% · – · **49** | 57% · 62 s · **151** | 100% · 34 s · **200** | C its own player takes 49% of 70 s |
| Pipeline | easy | 75 s / – | 38% · 66 s · **141** | 100% · 35 s · **192** | 100% · 18 s · **200** | R a beginner finishes 38% |
|  | normal | 75 s / – | 0% · – · **58** | 65% · 67 s · **157** | 100% · 32 s · **200** | R a good player finishes 65% |
|  | hard | 90 s / 70 s | 0% · – · **53** | 28% · 85 s · **136** | 100% · 44 s · **200** | R a good player finishes 28% |
|  | expert | 110 s / 96 s | 0% · – · **52** | 0% · – · **120** | 100% · 57 s · **200** |  |
| Box Six | easy | 120 s / – | 0% · – · **53** | 53% · 109 s · **138** | 100% · 54 s · **197** | R a beginner finishes 0% |
|  | normal | 120 s / – | 0% · – · **47** | 15% · 117 s · **118** | 100% · 61 s · **198** | R a good player finishes 15% |
|  | hard | 120 s / 44 s | 0% · – · **44** | 0% · – · **105** | 100% · 66 s · **197** | R a good player finishes 0%; P nobody beats the 44 s par |
|  | expert | 120 s / 51 s | 0% · – · **44** | 0% · – · **105** | 100% · 67 s · **198** | L no harder than the level below (+0 points); P nobody beats the 51 s par |
| Chroma Lines | easy | 75 s / 21 s | 68% · 53 s · **153** | 100% · 22 s · **197** | 100% · 10 s · **200** | R a beginner finishes 68%; = good 197, master 200 |
|  | normal | 75 s / – | 0% · – · **65** | 85% · 57 s · **167** | 100% · 26 s · **199** |  |
|  | hard | 75 s / 36 s | 0% · – · **47** | 38% · 65 s · **126** | 100% · 33 s · **198** |  |
|  | expert | 70 s / 36 s | 0% · – · **40** | 3% · 63 s · **90** | 100% · 40 s · **194** |  |
| Skid | easy | 90 s / 20 s | 100% · 38 s · **188** | 100% · 16 s · **198** | 100% · 7 s · **199** | = good 198, master 199; C its own player takes 42% of 90 s |
|  | normal | 90 s / – | 3% · 84 s · **81** | 95% · 49 s · **182** | 100% · 23 s · **200** |  |
|  | hard | 100 s / 41 s | 0% · – · **70** | 90% · 68 s · **170** | 100% · 29 s · **200** |  |
|  | expert | 100 s / 50 s | 0% · – · **46** | 57% · 76 s · **129** | 100% · 36 s · **199** | C its own player takes 36% of 100 s |
| Heave | easy | 75 s / 30 s | 0% · – · **20** | 85% · 53 s · **169** | 100% · 28 s · **200** | R a beginner finishes 0% |
|  | normal | 90 s / – | 0% · – · **27** | 40% · 80 s · **117** | 100% · 45 s · **197** | R a good player finishes 40% |
|  | hard | 100 s / 61 s | 0% · – · **35** | 3% · 100 s · **89** | 100% · 67 s · **188** | R a good player finishes 3% |
|  | expert | 110 s / 81 s | 0% · – · **42** | 30% · 103 s · **128** | 93% · 62 s · **182** | L no harder than the level below (+13 points) |
| Lightbender | easy | 90 s / 21 s | 93% · 40 s · **174** | 100% · 20 s · **197** | 100% · 10 s · **200** | = good 197, master 200; C its own player takes 45% of 90 s |
|  | normal | 60 s / – | 18% · 51 s · **48** | 95% · 33 s · **188** | 100% · 17 s · **200** |  |
|  | hard | 60 s / 28 s | 0% · – · **0** | 40% · 36 s · **80** | 100% · 34 s · **191** |  |
|  | expert | 75 s / 38 s | 0% · – · **1** | 55% · 62 s · **105** | 100% · 35 s · **198** | C its own player takes 47% of 75 s |
| Hanoi | easy | 90 s / 45 s | 3% · 89 s · **100** | 100% · 46 s · **195** | 100% · 21 s · **200** | R a beginner finishes 3%; = good 195, master 200 |
|  | normal | 90 s / 45 s | 0% · – · **61** | 88% · 77 s · **169** | 100% · 35 s · **200** |  |
|  | hard | 90 s / 43 s | 0% · – · **51** | 28% · 88 s · **130** | 100% · 43 s · **199** | R a good player finishes 28% |
|  | expert | 120 s / 66 s | 0% · – · **40** | 0% · – · **95** | 100% · 72 s · **196** |  |
| Labyrinth | easy | 60 s / – | 5% · 53 s · **107** | 100% · 30 s · **187** | 100% · 26 s · **195** | R a beginner finishes 5% |
|  | normal | 60 s / – | 0% · – · **55** | 53% · 55 s · **144** | 98% · 50 s · **180** | R a good player finishes 53% |
|  | hard | 100 s / – | 0% · – · **36** | 5% · 91 s · **104** | 100% · 61 s · **197** | R a good player finishes 5% |
|  | expert | 120 s / – | 0% · – · **24** | 0% · – · **65** | 100% · 101 s · **195** |  |
| Polypotions | easy | 90 s / 45 s | 70% · 67 s · **154** | 100% · 33 s · **200** | 100% · 15 s · **200** | R a beginner finishes 70%; = good 200, master 200; P nearly every good player beats the 45 s par (100%) |
|  | normal | 90 s / 45 s | 0% · – · **51** | 98% · 64 s · **186** | 100% · 28 s · **200** |  |
|  | hard | 90 s / 40 s | 0% · – · **36** | 53% · 83 s · **141** | 100% · 38 s · **199** |  |
|  | expert | 120 s / 62 s | 0% · – · **69** | 100% · 76 s · **192** | 100% · 35 s · **200** | S a good player finishes 100%; L no harder than the level below (+28 points); C its own player takes 29% of 120 s |
| Safe Cracker | easy | 75 s / 30 s | 100% · 45 s · **185** | 100% · 21 s · **198** | 100% · 12 s · **200** | = good 198, master 200; P nearly every good player beats the 30 s par (95%) |
|  | normal | 75 s / 30 s | 85% · 59 s · **169** | 100% · 29 s · **197** | 100% · 16 s · **200** | = good 197, master 200; C its own player takes 39% of 75 s |
|  | hard | 90 s / 37 s | 35% · 83 s · **140** | 100% · 46 s · **192** | 100% · 26 s · **200** |  |
|  | expert | 120 s / 52 s | 25% · 111 s · **137** | 100% · 60 s · **195** | 100% · 33 s · **199** | S a good player finishes 100%; = good 195, master 199; C its own player takes 28% of 120 s |
| Bomb Defusal | easy | 90 s / – | 57% · 65 s · **113** | 100% · 28 s · **195** | 100% · 14 s · **200** | R a beginner finishes 57%; = good 195, master 200 |
|  | normal | 75 s / – | 8% · 71 s · **39** | 100% · 44 s · **188** | 100% · 21 s · **200** |  |
|  | hard | 72 s / – | 0% · – · **7** | 80% · 53 s · **154** | 100% · 22 s · **200** |  |
|  | expert | 64 s / – | 0% · – · **2** | 88% · 45 s · **170** | 100% · 23 s · **200** | S a good player finishes 88%; L no harder than the level below (+3 points); C its own player takes 36% of 64 s |
| Topsy-Turvy | easy | 120 s / 20 s | 93% · 39 s · **185** | 100% · 27 s · **198** | 100% · 12 s · **200** | = good 198, master 200; C its own player takes 33% of 120 s |
|  | normal | 120 s / – | 3% · 106 s · **77** | 60% · 106 s · **137** | 90% · 45 s · **188** | R a good player finishes 60%; R a master finishes 90% |
|  | hard | 120 s / 55 s | 0% · – · **62** | 18% · 117 s · **106** | 98% · 53 s · **196** | R a good player finishes 18% |
|  | expert | 120 s / 64 s | 0% · – · **45** | 0% · – · **78** | 95% · 65 s · **193** |  |
| Don’t Break the Chain | easy | 60 s / – | 100% · 41 s · **186** | 100% · 38 s · **192** | 100% · 28 s · **200** | = beginner 186, good 192 |
|  | normal | 45 s / – | 0% · – · **65** | 0% · – · **86** | 28% · 45 s · **138** | R a good player finishes 0%; R a master finishes 28% |
|  | hard | 60 s / – | 0% · – · **51** | 0% · – · **83** | 100% · 53 s · **178** | R a good player finishes 0%; L no harder than the level below (+7 points) |
|  | expert | 70 s / – | 0% · – · **32** | 0% · – · **52** | 78% · 64 s · **158** |  |
| Mosaic | easy | 90 s / 60 s | 38% · 74 s · **124** | 100% · 39 s · **197** | 100% · 18 s · **200** | R a beginner finishes 38%; = good 197, master 200; P nearly every good player beats the 60 s par (100%) |
|  | normal | 120 s / 60 s | 0% · – · **58** | 90% · 96 s · **168** | 100% · 43 s · **199** |  |
|  | hard | 120 s / 60 s | 0% · – · **49** | 60% · 100 s · **147** | 100% · 52 s · **198** |  |
|  | expert | 100 s / 65 s | 0% · – · **29** | 0% · – · **77** | 100% · 71 s · **193** |  |
| Matchmaker | easy | 94 s / – | 98% · 70 s · **174** | 100% · 32 s · **198** | 100% · 20 s · **200** | = good 198, master 200 |
|  | normal | 96 s / – | 0% · – · **65** | 100% · 61 s · **192** | 100% · 32 s · **199** |  |
|  | hard | 98 s / – | 0% · – · **29** | 93% · 88 s · **170** | 100% · 46 s · **197** |  |
|  | expert | 100 s / – | 0% · – · **13** | 0% · – · **87** | 100% · 61 s · **193** |  |
| Colour Flood | easy | 60 s / 30 s | 100% · 38 s · **191** | 100% · 18 s · **200** | 100% · 8 s · **200** | = good 200, master 200; P nearly every good player beats the 30 s par (100%) |
|  | normal | 60 s / 30 s | 18% · 57 s · **107** | 100% · 30 s · **198** | 100% · 14 s · **200** | = good 198, master 200; C its own player takes 50% of 60 s |
|  | hard | 60 s / 30 s | 0% · – · **38** | 65% · 51 s · **152** | 100% · 25 s · **200** |  |
|  | expert | 75 s / 40 s | 0% · – · **38** | 63% · 64 s · **153** | 100% · 33 s · **200** | S a good player finishes 63%; C its own player takes 44% of 75 s |
| Turntable | easy | 60 s / – | 98% · 20 s · **193** | 100% · 8 s · **200** | 100% · 4 s · **200** | = good 200, master 200; = beginner 193, good 200; C its own player takes 34% of 60 s |
|  | normal | 60 s / – | 80% · 31 s · **161** | 100% · 16 s · **196** | 100% · 7 s · **200** | = good 196, master 200; C its own player takes 26% of 60 s |
|  | hard | 60 s / – | 18% · 55 s · **70** | 98% · 29 s · **189** | 100% · 12 s · **200** | C its own player takes 49% of 60 s |
|  | expert | 60 s / – | 0% · – · **38** | 83% · 43 s · **166** | 100% · 20 s · **200** | S a good player finishes 83%; C its own player takes 33% of 60 s |
| Minefield | easy | 93 s / – | 93% · 38 s · **187** | 98% · 29 s · **194** | 100% · 17 s · **200** | = beginner 187, good 194; C its own player takes 40% of 93 s |
|  | normal | 93 s / – | 78% · 62 s · **169** | 88% · 47 s · **184** | 100% · 29 s · **200** |  |
|  | hard | 93 s / – | 3% · 87 s · **100** | 45% · 82 s · **142** | 98% · 54 s · **194** |  |
|  | expert | 108 s / – | 0% · – · **69** | 0% · – · **95** | 95% · 82 s · **184** |  |
| Bonk | easy | 63 s / – | 10% · 63 s · **131** | 100% · 63 s · **175** | 100% · 63 s · **198** | R a beginner finishes 10% |
|  | normal | 63 s / – | 0% · – · **82** | 68% · 63 s · **154** | 100% · 63 s · **188** | R a good player finishes 68% |
|  | hard | 63 s / – | 0% · – · **65** | 15% · 63 s · **142** | 100% · 63 s · **179** | R a good player finishes 15% |
|  | expert | 63 s / – | 0% · – · **40** | 10% · 63 s · **134** | 100% · 63 s · **172** |  |
| Tents and Trees | easy | 90 s / 45 s | 48% · 77 s · **128** | 100% · 37 s · **194** | 100% · 17 s · **199** | R a beginner finishes 48% |
|  | normal | 90 s / 45 s | 0% · – · **53** | 93% · 74 s · **168** | 100% · 32 s · **200** |  |
|  | hard | 120 s / 69 s | 0% · – · **24** | 0% · – · **71** | 100% · 84 s · **189** | R a good player finishes 0%; P nobody beats the 69 s par |
|  | expert | 115 s / 85 s | 0% · – · **16** | 0% · – · **50** | 65% · 106 s · **156** | R a master finishes 65%; P nobody beats the 85 s par |
| Shikaku | easy | 90 s / 45 s | 35% · 83 s · **122** | 100% · 44 s · **193** | 100% · 20 s · **199** | R a beginner finishes 35% |
|  | normal | 90 s / 45 s | 0% · – · **53** | 45% · 83 s · **137** | 100% · 39 s · **199** | R a good player finishes 45% |
|  | hard | 120 s / 67 s | 0% · – · **28** | 0% · – · **78** | 100% · 86 s · **187** | R a good player finishes 0% |
|  | expert | 120 s / 88 s | 0% · – · **19** | 0% · – · **58** | 75% · 108 s · **163** |  |
| Lamplighter | easy | 120 s / 45 s | 13% · 93 s · **106** | 100% · 64 s · **188** | 100% · 28 s · **199** | R a beginner finishes 13% |
|  | normal | 90 s / 45 s | 0% · – · **45** | 10% · 83 s · **105** | 100% · 47 s · **196** | R a good player finishes 10% |
|  | hard | 120 s / 63 s | 0% · – · **56** | 80% · 108 s · **157** | 100% · 50 s · **198** |  |
|  | expert | 120 s / 78 s | 0% · – · **48** | 35% · 110 s · **129** | 100% · 57 s · **198** | C its own player takes 47% of 120 s |
| Ball Tracker | easy | 60 s / – | 100% · 16 s · **197** | 100% · 8 s · **200** | 100% · 4 s · **200** | = good 200, master 200; = beginner 197, good 200; C its own player takes 26% of 60 s |
|  | normal | 60 s / – | 38% · 48 s · **73** | 100% · 21 s · **193** | 100% · 8 s · **200** | C its own player takes 35% of 60 s |
|  | hard | 60 s / – | 0% · – · **11** | 48% · 50 s · **97** | 100% · 20 s · **200** |  |
|  | expert | 60 s / – | 0% · – · **11** | 0% · – · **19** | 73% · 50 s · **129** | R a master finishes 73%; = beginner 11, good 19 |
| Lookout | easy | 90 s / 40 s | 100% · 42 s · **194** | 100% · 27 s · **199** | 100% · 14 s · **200** | = good 199, master 200; = beginner 194, good 199; C its own player takes 47% of 90 s; P nearly every good player beats the 40 s par (90%) |
|  | normal | 90 s / 40 s | 90% · 64 s · **164** | 100% · 40 s · **197** | 100% · 17 s · **200** | = good 197, master 200; C its own player takes 45% of 90 s |
|  | hard | 90 s / 45 s | 3% · 90 s · **81** | 100% · 70 s · **182** | 100% · 33 s · **200** |  |
|  | expert | 90 s / 60 s | 0% · – · **54** | 30% · 79 s · **126** | 100% · 48 s · **200** |  |
| Roundabout | easy | 120 s / 55 s | 98% · 83 s · **184** | 100% · 37 s · **199** | 100% · 18 s · **200** | = good 199, master 200; P nearly every good player beats the 55 s par (95%) |
|  | normal | 100 s / 55 s | 0% · – · **99** | 88% · 73 s · **179** | 100% · 31 s · **200** |  |
|  | hard | 95 s / 63 s | 0% · – · **86** | 75% · 83 s · **165** | 100% · 40 s · **200** |  |
|  | expert | 90 s / 74 s | 0% · – · **68** | 8% · 87 s · **121** | 100% · 49 s · **199** |  |
| Strikeout | easy | 120 s / 45 s | 90% · 75 s · **176** | 100% · 38 s · **198** | 100% · 20 s · **199** | = good 198, master 199; P nearly every good player beats the 45 s par (83%) |
|  | normal | 100 s / 45 s | 18% · 92 s · **100** | 100% · 54 s · **192** | 100% · 26 s · **198** |  |
|  | hard | 100 s / 50 s | 0% · – · **52** | 68% · 83 s · **153** | 95% · 44 s · **189** |  |
|  | expert | 70 s / 50 s | 0% · – · **35** | 0% · – · **76** | 88% · 55 s · **175** |  |
| Swapword | easy | 120 s / 45 s | 85% · 83 s · **168** | 100% · 37 s · **199** | 100% · 19 s · **200** | = good 199, master 200 |
|  | normal | 120 s / 60 s | 20% · 111 s · **108** | 100% · 60 s · **195** | 100% · 29 s · **200** | = good 195, master 200 |
|  | hard | 110 s / 70 s | 0% · – · **39** | 20% · 100 s · **109** | 100% · 58 s · **199** | R a good player finishes 20% |
|  | expert | 110 s / 75 s | 0% · – · **28** | 0% · – · **74** | 100% · 78 s · **194** |  |
| Word Thief | easy | 90 s / 50 s | 68% · 56 s · **157** | 95% · 42 s · **188** | 100% · 32 s · **198** | R a beginner finishes 68%; P nearly every good player beats the 50 s par (85%) |
|  | normal | 90 s / 55 s | 57% · 66 s · **146** | 93% · 49 s · **185** | 100% · 44 s · **197** |  |
|  | hard | 80 s / 55 s | 70% · 69 s · **157** | 88% · 51 s · **184** | 100% · 43 s · **199** | L no harder than the level below (+4 points) |
|  | expert | 75 s / 55 s | 45% · 63 s · **138** | 83% · 52 s · **178** | 100% · 44 s · **198** | S a good player finishes 83% |
| Tenfall | easy | 93 s / – | 100% · 64 s · **195** | 100% · 47 s · **194** | 100% · 46 s · **193** | = good 194, master 193; = beginner 195, good 194 |
|  | normal | 93 s / – | 0% · – · **102** | 98% · 66 s · **182** | 100% · 49 s · **190** |  |
|  | hard | 93 s / – | 0% · – · **59** | 5% · 86 s · **104** | 80% · 79 s · **166** | R a good player finishes 5%; R a master finishes 80% |
|  | expert | 93 s / – | 0% · – · **37** | 3% · 78 s · **69** | 18% · 83 s · **115** | R a master finishes 18% |
| Pull! | easy | 63 s / – | 25% · 63 s · **126** | 100% · 63 s · **184** | 100% · 60 s · **199** | R a beginner finishes 25% |
|  | normal | 63 s / – | 0% · – · **92** | 88% · 63 s · **169** | 100% · 60 s · **197** |  |
|  | hard | 63 s / – | 0% · – · **62** | 38% · 63 s · **143** | 100% · 63 s · **191** |  |
|  | expert | 63 s / – | 0% · – · **54** | 0% · – · **119** | 100% · 63 s · **175** |  |
| Integer Pyramid | easy | 70 s / 40 s | 57% · 64 s · **148** | 100% · 32 s · **200** | 100% · 17 s · **200** | R a beginner finishes 57%; = good 200, master 200; P nearly every good player beats the 40 s par (93%) |
|  | normal | 70 s / 45 s | 0% · – · **65** | 98% · 57 s · **180** | 100% · 27 s · **200** |  |
|  | hard | 70 s / 50 s | 0% · – · **56** | 60% · 65 s · **151** | 100% · 33 s · **200** |  |
|  | expert | 70 s / 50 s | 0% · – · **50** | 43% · 66 s · **140** | 100% · 35 s · **199** | C its own player takes 50% of 70 s |
| Trail | easy | 60 s / 30 s | 0% · – · **55** | 88% · 51 s · **168** | 100% · 23 s · **200** | R a beginner finishes 0% |
|  | normal | 75 s / 40 s | 0% · – · **50** | 75% · 62 s · **159** | 100% · 31 s · **199** | R a good player finishes 75% |
|  | hard | 90 s / 79 s | 0% · – · **21** | 0% · – · **56** | 85% · 81 s · **168** | R a good player finishes 0%; R a master finishes 85% |
|  | expert | 110 s / 103 s | 0% · – · **23** | 0% · – · **54** | 65% · 102 s · **154** | R a master finishes 65% |
| Checkout | easy | 90 s / 60 s | 78% · 53 s · **161** | 100% · 27 s · **199** | 100% · 14 s · **200** | R a beginner finishes 78%; = good 199, master 200; P even a beginner beats the 60 s par (50%) |
|  | normal | 90 s / 60 s | 0% · – · **60** | 88% · 58 s · **180** | 100% · 28 s · **200** |  |
|  | hard | 90 s / 60 s | 0% · – · **27** | 18% · 84 s · **91** | 98% · 48 s · **197** | R a good player finishes 18% |
|  | expert | 90 s / 60 s | 0% · – · **19** | 0% · – · **56** | 100% · 60 s · **196** |  |
| Ballpark | easy | 70 s / 45 s | 0% · – · **86** | 100% · 42 s · **190** | 100% · 23 s · **199** | R a beginner finishes 0%; P nearly every good player beats the 45 s par (83%) |
|  | normal | 70 s / 45 s | 0% · – · **50** | 100% · 58 s · **151** | 100% · 31 s · **199** |  |
|  | hard | 70 s / 45 s | 0% · – · **34** | 23% · 67 s · **102** | 100% · 39 s · **199** | R a good player finishes 23% |
|  | expert | 65 s / 42 s | 0% · – · **33** | 0% · – · **83** | 100% · 41 s · **197** |  |
| Loopline | easy | 90 s / 45 s | 28% · 84 s · **114** | 100% · 42 s · **191** | 100% · 18 s · **198** | R a beginner finishes 28% |
|  | normal | 90 s / 45 s | 0% · – · **72** | 95% · 58 s · **179** | 100% · 28 s · **199** |  |
|  | hard | 120 s / 48 s | 0% · – · **32** | 3% · 114 s · **87** | 100% · 74 s · **186** | R a good player finishes 3% |
|  | expert | 120 s / 74 s | 0% · – · **22** | 0% · – · **57** | 60% · 109 s · **154** | R a master finishes 60%; P nobody beats the 74 s par |
| Regions | easy | 90 s / 45 s | 93% · 76 s · **170** | 100% · 34 s · **198** | 100% · 17 s · **200** | = good 198, master 200; P nearly every good player beats the 45 s par (98%) |
|  | normal | 90 s / 45 s | 0% · – · **84** | 100% · 59 s · **188** | 100% · 28 s · **200** |  |
|  | hard | 120 s / 78 s | 0% · – · **31** | 0% · – · **73** | 100% · 96 s · **187** | R a good player finishes 0%; P nobody beats the 78 s par |
|  | expert | 120 s / 88 s | 0% · – · **23** | 0% · – · **55** | 15% · 113 s · **126** | R a master finishes 15%; P nobody beats the 88 s par |
| Island Link | easy | 90 s / 45 s | 43% · 72 s · **99** | 100% · 32 s · **195** | 100% · 14 s · **199** | R a beginner finishes 43%; = good 195, master 199; P nearly every good player beats the 45 s par (83%) |
|  | normal | 90 s / 45 s | 3% · 80 s · **41** | 95% · 61 s · **176** | 100% · 25 s · **199** |  |
|  | hard | 120 s / 51 s | 0% · – · **8** | 5% · 100 s · **57** | 100% · 65 s · **192** | R a good player finishes 5%; P nobody beats the 51 s par |
|  | expert | 120 s / 83 s | 0% · – · **4** | 0% · – · **22** | 80% · 107 s · **164** | P nobody beats the 83 s par |
| Kakuro | easy | 120 s / 60 s | 33% · 112 s · **118** | 100% · 62 s · **190** | 100% · 29 s · **199** | R a beginner finishes 33% |
|  | normal | 120 s / 60 s | 0% · – · **55** | 38% · 105 s · **130** | 100% · 60 s · **197** | R a good player finishes 38% |
|  | hard | 120 s / 60 s | 0% · – · **48** | 3% · 111 s · **100** | 100% · 72 s · **191** | R a good player finishes 3%; P nobody beats the 60 s par |
|  | expert | 120 s / 77 s | 0% · – · **38** | 0% · – · **78** | 83% · 97 s · **171** | P nobody beats the 77 s par |
| Crowns | easy | 60 s / 20 s | 100% · 39 s · **183** | 100% · 18 s · **198** | 100% · 9 s · **200** | = good 198, master 200 |
|  | normal | 90 s / 40 s | 13% · 82 s · **88** | 100% · 50 s · **192** | 100% · 25 s · **199** |  |
|  | hard | 120 s / 60 s | 0% · – · **30** | 3% · 113 s · **87** | 100% · 75 s · **192** | R a good player finishes 3% |
|  | expert | 120 s / 90 s | 0% · – · **10** | 0% · – · **25** | 0% · – · **59** | R a master finishes 0% |
| Common Ground | easy | 60 s / – | 25% · 60 s · **123** | 100% · 60 s · **194** | 100% · 60 s · **199** | R a beginner finishes 25% |
|  | normal | 60 s / – | 0% · – · **90** | 100% · 60 s · **189** | 100% · 60 s · **200** |  |
|  | hard | 60 s / – | 0% · – · **87** | 100% · 60 s · **193** | 100% · 60 s · **200** | L no harder than the level below (+0 points) |
|  | expert | 60 s / – | 0% · – · **77** | 100% · 60 s · **187** | 100% · 60 s · **200** |  |
| Three Cups | easy | 74 s / – | 30% · 74 s · **100** | 95% · 74 s · **188** | 100% · 74 s · **200** | R a beginner finishes 30% |
|  | normal | 74 s / – | 15% · 74 s · **63** | 80% · 74 s · **166** | 100% · 74 s · **199** |  |
|  | hard | 74 s / – | 0% · – · **22** | 48% · 74 s · **123** | 98% · 74 s · **196** |  |
|  | expert | 74 s / – | 0% · – · **11** | 25% · 74 s · **76** | 90% · 74 s · **184** |  |
| Snap | easy | 70 s / – | 18% · 70 s · **82** | 93% · 70 s · **185** | 100% · 70 s · **199** | R a beginner finishes 18% |
|  | normal | 70 s / – | 5% · 70 s · **69** | 80% · 70 s · **174** | 100% · 70 s · **199** |  |
|  | hard | 70 s / – | 0% · – · **67** | 80% · 70 s · **172** | 100% · 70 s · **199** | L no harder than the level below (-1 points) |
|  | expert | 70 s / – | 5% · 70 s · **68** | 80% · 70 s · **173** | 100% · 70 s · **198** | L no harder than the level below (+1 points) |
| Who Blows First | easy | 90 s / – | 88% · 90 s · **158** | 100% · 90 s · **188** | 100% · 90 s · **200** |  |
|  | normal | 90 s / – | 20% · 90 s · **67** | 95% · 90 s · **180** | 100% · 90 s · **198** |  |
|  | hard | 90 s / – | 13% · 90 s · **57** | 90% · 90 s · **170** | 100% · 90 s · **198** |  |
|  | expert | 90 s / – | 0% · – · **26** | 57% · 90 s · **133** | 100% · 90 s · **196** |  |
| Trio | easy | 90 s / – | 35% · 84 s · **111** | 100% · 40 s · **195** | 100% · 23 s · **200** | R a beginner finishes 35% |
|  | normal | 90 s / – | 0% · – · **59** | 100% · 67 s · **172** | 100% · 39 s · **200** |  |
|  | hard | 90 s / – | 0% · – · **47** | 85% · 79 s · **156** | 100% · 46 s · **200** |  |
|  | expert | 90 s / – | 0% · – · **52** | 95% · 68 s · **178** | 100% · 38 s · **200** | S a good player finishes 95%; L no harder than the level below (+9 points); C its own player takes 43% of 90 s |
| Hundred Metres | easy | 25 s / – | 65% · 20 s · **150** | 100% · 12 s · **194** | 100% · 10 s · **200** | R a beginner finishes 65% |
|  | normal | 25 s / – | 15% · 21 s · **121** | 100% · 13 s · **186** | 100% · 10 s · **200** |  |
|  | hard | 25 s / – | 0% · – · **102** | 100% · 16 s · **170** | 100% · 10 s · **199** |  |
|  | expert | 25 s / – | 0% · – · **94** | 98% · 18 s · **156** | 100% · 11 s · **194** | S a good player finishes 98%; C its own player takes 44% of 25 s |
| Round Trip | easy | 60 s / – | 100% · 28 s · **186** | 100% · 14 s · **198** | 100% · 7 s · **200** | = good 198, master 200; C its own player takes 47% of 60 s |
|  | normal | 75 s / – | 100% · 38 s · **177** | 100% · 19 s · **194** | 100% · 10 s · **198** | = good 194, master 198; C its own player takes 25% of 75 s |
|  | hard | 90 s / – | 100% · 47 s · **174** | 100% · 25 s · **196** | 100% · 12 s · **199** | = good 196, master 199; C its own player takes 27% of 90 s |
|  | expert | 90 s / – | 98% · 61 s · **169** | 100% · 33 s · **191** | 100% · 17 s · **199** | S a good player finishes 100%; C its own player takes 19% of 90 s |
| True Colours | easy | 60 s / – | 30% · 43 s · **124** | 98% · 27 s · **191** | 100% · 18 s · **199** | R a beginner finishes 30% |
|  | normal | 60 s / – | 5% · 42 s · **101** | 95% · 26 s · **188** | 100% · 18 s · **199** |  |
|  | hard | 60 s / – | 0% · – · **31** | 88% · 30 s · **177** | 100% · 20 s · **198** |  |
|  | expert | 60 s / – | 0% · – · **2** | 10% · 29 s · **96** | 100% · 21 s · **196** |  |
| Fragile | easy | 63 s / – | 0% · – · **104** | 100% · 63 s · **196** | 100% · 63 s · **200** | R a beginner finishes 0%; = good 196, master 200 |
|  | normal | 63 s / – | 0% · – · **68** | 80% · 63 s · **172** | 98% · 63 s · **194** |  |
|  | hard | 63 s / – | 0% · – · **46** | 30% · 63 s · **144** | 78% · 63 s · **169** | R a master finishes 78% |
|  | expert | 63 s / – | 0% · – · **37** | 0% · – · **124** | 70% · 63 s · **167** | R a master finishes 70% |
| Codebreaker | easy | 60 s / 20 s | 55% · 49 s · **151** | 98% · 27 s · **184** | 100% · 14 s · **192** | R a beginner finishes 55% |
|  | normal | 75 s / 30 s | 20% · 69 s · **136** | 95% · 37 s · **182** | 95% · 22 s · **186** | = good 182, master 186; C its own player takes 49% of 75 s |
|  | hard | 90 s / 45 s | 0% · – · **86** | 23% · 82 s · **134** | 98% · 48 s · **184** | R a good player finishes 23% |
|  | expert | 110 s / 60 s | 0% · – · **70** | 5% · 100 s · **124** | 100% · 70 s · **185** |  |
| Blueprint | easy | 75 s / 25 s | 100% · 26 s · **198** | 100% · 12 s · **200** | 100% · 6 s · **200** | = good 200, master 200; = beginner 198, good 200; C its own player takes 35% of 75 s; P nearly every good player beats the 25 s par (100%) |
|  | normal | 90 s / 40 s | 100% · 45 s · **197** | 100% · 21 s · **200** | 100% · 11 s · **200** | = good 200, master 200; = beginner 197, good 200; C its own player takes 23% of 90 s; P nearly every good player beats the 40 s par (100%) |
|  | hard | 105 s / 50 s | 93% · 95 s · **171** | 100% · 45 s · **200** | 100% · 22 s · **200** | = good 200, master 200; C its own player takes 43% of 105 s |
|  | expert | 110 s / 55 s | 60% · 100 s · **151** | 100% · 55 s · **200** | 100% · 27 s · **200** | S a good player finishes 100%; = good 200, master 200; C its own player takes 24% of 110 s |
| Untangle | easy | 60 s / 20 s | 100% · 18 s · **196** | 100% · 8 s · **199** | 100% · 4 s · **200** | = good 199, master 200; = beginner 196, good 199; C its own player takes 29% of 60 s; P even a beginner beats the 20 s par (65%) |
|  | normal | 75 s / 30 s | 100% · 29 s · **193** | 100% · 13 s · **197** | 100% · 6 s · **200** | = good 197, master 200; = beginner 193, good 197; C its own player takes 17% of 75 s; P even a beginner beats the 30 s par (50%) |
|  | hard | 90 s / 40 s | 98% · 66 s · **181** | 100% · 26 s · **198** | 100% · 12 s · **200** | = good 198, master 200; C its own player takes 29% of 90 s; P nearly every good player beats the 40 s par (98%) |
|  | expert | 120 s / 55 s | 98% · 93 s · **178** | 100% · 40 s · **197** | 100% · 18 s · **200** | S a good player finishes 100%; = good 197, master 200; C its own player takes 15% of 120 s; P nearly every good player beats the 55 s par (88%) |
| One Match | easy | 117 s / – | 95% · 60 s · **171** | 100% · 38 s · **194** | 100% · 25 s · **200** |  |
|  | normal | 117 s / – | 83% · 63 s · **163** | 100% · 40 s · **195** | 100% · 27 s · **200** | = good 195, master 200; L no harder than the level below (-3 points) |
|  | hard | 117 s / – | 10% · 70 s · **123** | 85% · 61 s · **171** | 100% · 40 s · **197** |  |
|  | expert | 117 s / – | 5% · 70 s · **118** | 83% · 61 s · **166** | 100% · 42 s · **197** | L no harder than the level below (-3 points) |
| Tight Fit | easy | 79 s / – | 100% · 44 s · **181** | 100% · 31 s · **195** | 100% · 28 s · **199** | = good 195, master 199 |
|  | normal | 79 s / – | 78% · 53 s · **152** | 100% · 37 s · **194** | 100% · 33 s · **199** |  |
|  | hard | 79 s / – | 23% · 60 s · **104** | 100% · 41 s · **192** | 100% · 36 s · **200** |  |
|  | expert | 79 s / – | 0% · – · **30** | 100% · 46 s · **191** | 100% · 40 s · **198** |  |
| Landing Lights | easy | 78 s / – | 18% · 75 s · **106** | 78% · 75 s · **163** | 90% · 75 s · **173** | R a beginner finishes 18%; R a master finishes 90% |
|  | normal | 78 s / – | 0% · – · **90** | 48% · 75 s · **144** | 83% · 75 s · **167** | R a good player finishes 48%; R a master finishes 83% |
|  | hard | 78 s / – | 0% · – · **68** | 5% · 75 s · **116** | 35% · 75 s · **141** | R a good player finishes 5%; R a master finishes 35% |
|  | expert | 78 s / – | 0% · – · **59** | 0% · – · **87** | 10% · 75 s · **121** | R a master finishes 10% |

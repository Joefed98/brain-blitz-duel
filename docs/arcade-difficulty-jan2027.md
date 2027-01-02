# The arcade difficulty pass (2 January 2027)

Joe asked for the difficulty levels and the tuning of every live arcade game that no other session was rebuilding to be
measured and put right. This page is the record: how the games were measured, what they scored before and after, and
which stamp each one deals now. What changed in a game is at the top of its own page in `docs/arcade-standard/`.

## What right looks like

On every level a beginner, a good player and a master are clearly apart, each level is a real step up with the same
controls, 200 is something only a master reaches, and a round builds from calm to flat out.

| Level | Beginner | Good player | Master |
| --- | --- | --- | --- |
| Easy | 80 to 130 | 145 to 182 | 188 to 200 |
| Normal | 60 to 100 | 130 to 165 | 185 to 200 |
| Hard | 30 to 85 | 100 to 150 | 175 to 200 |
| Expert | 10 to 65 | 70 to 130 | 160 to 200 |

Joe set the Normal row; the other three are this pass's reading of "harder levels pull the weaker players down more than
the master". A race has its own bands, because an unfinished run pays by distance, and its own rule: a 90 second clock,
a master home with 15 to 20 seconds to spare, a good player with 0 to 10, a beginner most of the way.

## How it is measured

`bun scripts/arcade-difficulty.ts <game> [--level=hard] [--deals=20]` plays three computer players on real dealt rounds
and scores each run with the server's own grade. All three keep to human limits (about 0.25 s to react, 0.15 s to move a
finger). The beginner is slow and gets one decision in six wrong, the good player one in twenty, and the master plans ahead
and almost never slips. They are a guide to the shape of the scores, not a promise about people: nothing here has been
played on a phone.

`scripts/arcade-difficulty-table.ts` prints the table from the saved figures (`docs/arcade-difficulty-jan2027/before.json`
and `after.json`), with every cell outside the bands in bold.

## How older rounds are kept

Every re-tuned game deals a new stamp. `arcade-difficulty-check` replays 248 rounds stored before any change (eight a
game) and compares the server's whole result, proves that the one era pin `arcadePreDifficulty` still deals the stamps
before, and wins the dealt deals at exactly 200 through the server (every deal of every level with `--full`).

## The figures, before and after

The middle score of 20 dealt rounds, **beginner / good player / master**, the games that were furthest out first. Bold is a
score outside the range for its level by more than 4. Out before: 172 of 420 scores. Out now: 15 of 408. Coral Pop was left
to its own session.

| # | Game | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|---|
| 1 | **Blockzone** | before | **23** / **81** / **128** | **27** / **82** / **148** | **10** / **85** / **151** | **1** / 90 / **145** |
| | | now | **54** / 153 / 200 | **48** / 145 / 200 | 27 / 130 / 200 | **4** / 117 / 200 |
| 2 | **Flightpath** | before | **167** / 186 / 200 | **165** / **179** / 185 | **159** / **172** / 173 | **154** / **165** / 167 |
| | | now | 106 / 153 / 195 | 88 / 148 / 190 | 83 / 142 / 175 | 46 / 110 / 158 |
| 3 | **Slipstream** | before | **184** / **200** / 200 | **185** / **195** / 198 | **181** / **189** / 188 | **182** / **183** / 184 |
| | | now | 105 / 180 / 198 | 103 / 163 / 200 | 101 / 164 / 192 | 96 / 152 / 187 |
| 4 | **One Bolt** | before | **194** / **198** / 200 | **187** / **194** / 198 | 54 / **193** / 200 | 9 / **175** / 182 |
| | | now | 134 / 171 / 200 | 101 / 159 / 195 | 35 / 151 / 200 | 30 / 93 / 200 |
| 5 | **Puck Rush** | before | **38** / 164 / 200 | **1** / **79** / 200 | **1** / **46** / 197 | **1** / **45** / **153** |
| | | now | **64** / **120** / 200 | 65 / **121** / 200 | 50 / 113 / 200 | 46 / 95 / 174 |
| 6 | **Gold Rush** | before | **26** / **86** / 200 | **32** / **101** / 191 | 32 / **94** / **160** | 32 / 86 / **155** |
| | | now | 100 / 170 / 200 | 75 / 155 / 200 | 65 / 125 / 200 | 40 / 105 / 200 |
| 7 | **Iron Wall** | before | **190** / **200** / 200 | 93 / **200** / 200 | 61 / **190** / 200 | 38 / **150** / 200 |
| | | now | 85 / 178 / 200 | 63 / 146 / 198 | 31 / 128 / 191 | 35 / 120 / 190 |
| 8 | **Tempo** | before | **142** / 182 / 200 | **117** / **178** / 200 | **104** / **172** / 199 | **95** / **170** / 200 |
| | | now | 104 / 169 / 200 | 79 / 151 / 200 | 69 / 145 / 198 | 47 / 132 / 199 |
| 9 | **Crazy Golf** | before | 107 / 168 / 192 | **112** / **174** / 192 | **112** / **176** / 190 | **102** / **168** / 188 |
| | | now | 91 / 157 / 188 | 87 / 152 / 184 | 84 / 150 / 175 | 65 / 125 / 161 |
| 10 | **Hit Me** | before | **155** / **195** / 200 | **106** / **189** / 200 | **104** / **170** / 200 | 68 / **162** / 190 |
| | | now | 128 / 162 / 200 | 58 / 156 / 200 | **24** / 150 / 200 | 18 / 106 / 197 |
| 11 | **Wavefront** | before | 93 / **198** / 200 | **45** / **199** / 200 | 36 / **200** / 200 | 17 / **155** / 187 |
| | | now | 93 / 163 / 194 | 66 / 156 / 189 | 52 / 117 / 184 | 48 / 101 / 187 |
| 12 | **Curl Champ** | before | 85 / 177 / 193 | **16** / 154 / 194 | **1** / **88** / 183 | **1** / **44** / **149** |
| | | now | 114 / 178 / 195 | 85 / **170** / 195 | 47 / 118 / 189 | 43 / 94 / 184 |
| 13 | **Five Hands** | before | **155** / **200** / 200 | 90 / **193** / 198 | 40 / **180** / 200 | 33 / **153** / 195 |
| | | now | 116 / 166 / 200 | 67 / 161 / 200 | 30 / 149 / 200 | 24 / 128 / 192 |
| 14 | **Tilt** | before | **139** / **200** / 200 | **129** / **170** / 200 | 87 / **185** / 200 | 34 / **154** / 192 |
| | | now | 98 / 168 / 196 | 101 / 160 / 190 | 67 / 145 / 177 | 26 / 132 / 173 |
| 15 | **Moon Climb** | before | **193** / **200** / 200 | **151** / **185** / 200 | 116 / **177** / 200 | 90 / **166** / 200 |
| | | now | 123 / 184 / 200 | 106 / 155 / 200 | 88 / 135 / 200 | 80 / 132 / 200 |
| 16 | **Pinball** | before | **170** / 183 / 200 | 71 / 162 / 199 | 53 / 125 / 178 | 31 / **54** / **105** |
| | | now | 78 / 180 / 200 | 69 / 151 / 200 | 71 / 143 / 195 | 67 / 133 / 195 |
| 17 | **Apex** | before | 127 / 158 / **170** | 127 / 156 / **166** | **126** / 155 / **152** | **122** / 145 / **144** |
| | | now | 135 / 172 / 200 | 129 / 159 / 196 | 122 / 149 / 193 | **119** / 139 / 191 |
| 18 | **Rally** | before | **135** / 165 / 195 | 94 / 143 / **174** | 64 / 122 / **155** | 21 / **61** / **113** |
| | | now | 124 / 155 / 195 | 101 / 160 / 200 | 72 / 148 / 200 | 62 / 96 / 195 |
| 19 | **Fission** | before | **146** / **199** / 200 | **48** / **182** / 196 | 38 / **161** / 173 | 17 / **142** / 163 |
| | | now | 79 / 167 / 192 | 67 / 152 / 190 | 32 / 128 / 183 | 28 / 123 / 195 |
| 20 | **Past Lives** | before | 97 / 181 / 186 | 98 / **172** / 185 | 75 / 114 / **133** | **72** / 111 / **136** |
| | | now | 101 / 176 / 196 | 81 / 166 / 193 | 78 / 152 / 174 | 64 / 99 / 163 |
| 21 | **Night Shift** | before | **165** / 180 / 200 | **121** / **180** / 200 | 30 / 138 / 180 | **1** / 68 / 179 |
| | | now | 110 / 165 / 200 | 90 / 147 / 200 | 60 / 122 / 180 | 30 / 105 / 179 |
| 22 | **Coral Pop** | before | 106 / **194** / 199 | **41** / **181** / 190 | 32 / **180** / 191 | 16 / 86 / 191 |
| | | now | left to its own session | | |  |
| 23 | **Free Cell** | before | **143** / **188** / 194 | **52** / **171** / 187 | 41 / **160** / 184 | 21 / **38** / 170 |
| | | now | 128 / 174 / 200 | 60 / 137 / 200 | 36 / 133 / 200 | 19 / 122 / 194 |
| 24 | **The Storm** | before | **67** / 167 / **179** | **43** / 141 / **177** | 39 / 117 / **168** | 20 / 80 / **144** |
| | | now | 85 / 181 / 194 | 57 / 166 / 191 | 57 / 152 / 185 | 36 / 112 / 163 |
| 25 | **Downhill** | before | 109 / 171 / 194 | 119 / 173 / 190 | **130** / 169 / 191 | **135** / **172** / 186 |
| | | now | 124 / 175 / 196 | 112 / 169 / 195 | 102 / 155 / 191 | 99 / 141 / 178 |
| 26 | **Mahjong Solitaire** | before | **60** / **120** / 200 | 63 / **120** / 200 | 60 / 117 / 200 | 60 / 99 / 200 |
| | | now | 90 / 161 / 200 | 78 / 138 / 200 | 60 / 117 / 200 | 54 / 96 / 200 |
| 27 | **Gemstone** | before | 117 / 167 / 200 | 71 / **118** / 200 | 47 / **92** / **167** | 32 / 73 / **135** |
| | | now | 123 / 168 / 200 | 93 / 149 / 200 | **91** / 142 / 175 | 62 / 119 / **150** |
| 28 | **Breaker** | before | 132 / 181 / 200 | 95 / 152 / **179** | 45 / 145 / **157** | 12 / **140** / **152** |
| | | now | 97 / 174 / 186 | 85 / 148 / 197 | 54 / 139 / 180 | 25 / 134 / 172 |
| 29 | **Vertigo** | before | 130 / 164 / 188 | **135** / 165 / 189 | **128** / 169 / 189 | **131** / 158 / 190 |
| | | now | 135 / 172 / 200 | 130 / 161 / 196 | 115 / 148 / 188 | 110 / 139 / 177 |
| 30 | **Cue Ball** | before | 97 / 165 / 200 | **39** / 127 / 189 | 42 / 109 / 180 | 22 / 87 / **155** |
| | | now | 105 / 179 / 200 | **48** / 149 / 193 | 48 / 123 / 184 | 36 / 113 / 170 |
| 31 | **Summit** | before | 121 / 175 / **178** | 92 / 165 / **172** | 53 / 120 / 176 | 39 / 100 / 165 |
| | | now | **75** / 152 / 200 | 60 / 134 / 200 | 40 / 140 / 200 | 28 / **135** / 200 |
| 32 | **Swerve** | before | **81** / **142** / 188 | 86 / 157 / 186 | 86 / 142 / 184 | 94 / 146 / 178 |
| | | now | 100 / 179 / 193 | 93 / 156 / 199 | 88 / 142 / 177 | 78 / 121 / 166 |
| 33 | **Orbit** | before | 94 / **187** / 200 | 79 / 169 / 200 | **51** / 139 / 200 | **40** / 131 / 200 |
| | | now | 112 / 148 / 191 | 93 / 150 / 200 | 75 / 136 / 200 | 72 / 128 / 185 |
| 34 | **Hover** | before | 110 / 154 / **180** | 108 / 159 / 183 | 116 / 151 / 183 | 114 / **161** / 171 |
| | | now | 119 / 174 / 187 | 107 / 153 / 184 | 99 / 144 / 175 | 94 / 132 / **158** |
| 35 | **Spacewalk** | before | 104 / 166 / 200 | 63 / 160 / 200 | 35 / 152 / 199 | 14 / 97 / 200 |
| | | now | 104 / 166 / 200 | 63 / 160 / 200 | 35 / 152 / 199 | 14 / 97 / 200 |

## The races' time to spare

**Good player / master**: the middle time left on the 90 second clock of the runs that got home, and how many of 20 did.

| Race | | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| **Slipstream** | before | 25 s (20/20) / 25 s (20/20) | 24 s (20/20) / 24 s (20/20) | 25 s (20/20) / 25 s (20/20) | 25 s (20/20) / 25 s (20/20) |
| | now | 10 s (20/20) / 16 s (20/20) | 4 s (19/20) / 17 s (20/20) | 6 s (17/20) / 15 s (20/20) | 5 s (11/20) / 14 s (20/20) |
| **Moon Climb** | before | 32 s (20/20) / 37 s (20/20) | 19 s (20/20) / 30 s (20/20) | 14 s (18/20) / 27 s (20/20) | 9 s (14/20) / 24 s (20/20) |
| | now | 12 s (20/20) / 22 s (20/20) | 8 s (11/20) / 19 s (20/20) | 5 s (4/20) / 20 s (20/20) | 5 s (4/20) / 18 s (19/20) |
| **Apex** | before | 4 s (12/20) / 7 s (13/20) | 4 s (12/20) / 7 s (13/20) | 4 s (12/20) / 3 s (11/20) | 5 s (6/20) / 2 s (2/20) |
| | now | 8 s (20/20) / 18 s (20/20) | 3 s (19/20) / 16 s (20/20) | 2 s (10/20) / 13 s (20/20) | 1 s (3/20) / 12 s (20/20) |
| **Downhill** | before | 8 s (20/20) / 17 s (20/20) | 10 s (20/20) / 17 s (20/20) | 8 s (20/20) / 17 s (20/20) | 9 s (19/20) / 17 s (20/20) |
| | now | 11 s (20/20) / 20 s (20/20) | 7 s (18/20) / 15 s (20/20) | 4 s (13/20) / 11 s (20/20) | 2 s (1/20) / 5 s (20/20) |
| **Vertigo** | before | 8 s (16/20) / 20 s (20/20) | 7 s (20/20) / 19 s (20/20) | 11 s (16/20) / 20 s (20/20) | 5 s (18/20) / 18 s (20/20) |
| | now | 8 s (19/20) / 23 s (20/20) | 5 s (15/20) / 18 s (20/20) | 4 s (8/20) / 12 s (20/20) | 6 s (3/20) / 8 s (18/20) |
| **Swerve** | before | 8 s (6/20) / 17 s (20/20) | 6 s (12/20) / 16 s (20/20) | 7 s (6/20) / 15 s (20/20) | 5 s (7/20) / 12 s (20/20) |
| | now | 19 s (18/20) / 29 s (20/20) | 6 s (13/20) / 22 s (20/20) | 8 s (7/20) / 11 s (20/20) | – / 6 s (15/20) |
| **Orbit** | before | 26 s (20/20) / 54 s (20/20) | 16 s (20/20) / 52 s (20/20) | 19 s (8/20) / 44 s (20/20) | 16 s (5/20) / 41 s (20/20) |
| | now | 6 s (10/20) / 17 s (20/20) | 5 s (12/20) / 22 s (20/20) | 5 s (3/20) / 20 s (19/20) | 3 s (4/20) / 16 s (16/20) |
| **Hover** | before | 10 s (13/20) / 18 s (19/20) | 6 s (19/20) / 21 s (20/20) | 12 s (11/20) / 22 s (20/20) | 8 s (16/20) / 14 s (20/20) |
| | now | 13 s (20/20) / 23 s (20/20) | 9 s (11/20) / 16 s (18/20) | 5 s (8/20) / 11 s (20/20) | 5 s (1/20) / 3 s (17/20) |

Every old and new check line is in [check-lines.md](arcade-difficulty-jan2027/check-lines.md).

# Sound cues: the Word redesign (14 Dec 2026)

The moments Joe's Word galleries (signed off 14 Dec 2026) added. Each slot plays a stand-in from the library until
Joe's recording arrives; once a file is set it replaces the stand-in with no code change (`src/lib/fx/manifest.ts`).

| Slot | Game | Moment | Length |
|---|---|---|---|
| `word.boardWord` | Word | A finish: one word on the board lights gold (a win lights them in turn; stand-in `sfx_spark_chime`). | 0.25 s |
| `word.boardWin` | Word | A finish: the last word lit, with a small burst of particles (stand-in `moment.finish.word-a`). | 1.0 s |
| `word.boardMiss` | Word | The buzzer: one unfinished word marked in the loss colour (stand-in `arc_fair_thud`). | 0.16 s |
| `word.boardLoss` | Word | The buzzer: the last unfinished word marked (stand-in `unblock.blocked`). | 0.11 s |
| `wordslide.drumClick` | Slider | A drum starts reading a word: its brass rings click gold (stand-in `gravity.lock`). | 0.2 s |

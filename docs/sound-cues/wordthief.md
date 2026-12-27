# Word Thief sounds (Word, Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Word Thief's moments, as silent slots: each has a manifest entry with `url: null` until Joe's recording exists. The stage
already dispatches every cue at its moment, so a recording only needs its file named in the manifest
([README.md](README.md) says how). Its music bed is the silent slot `music_word_wordthief`; the round plays
`music_word_2` until then. The finish on the board uses the Word games' shared cues (`word.boardWord`, `word.boardWin`).

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `wordthief.letter` | Word Thief | A new letter drops into the pool from the server: a soft tile click | 120 ms |
| `wordthief.bank` | Word Thief | The server banks a new word: a bright two-note chime | 260 ms |
| `wordthief.grow` | Word Thief | The server banks a grown word in place of its old one: a rising three-note chime | 420 ms |
| `wordthief.refused` | Word Thief | The server refuses a try: a short muted knock, the hint line turns red | 180 ms |
| `wordthief.goal` | Word Thief | Points reach the goal: the figure turns gold | 600 ms |
| `wordthief.finish` | Word Thief | The round is won: the banked words light gold one by one on the board | 700 ms |
| `wordthief.signature` | Word Thief | The game's own short signature: the intro's title and its perfect moment (identity slot) | 800 ms |

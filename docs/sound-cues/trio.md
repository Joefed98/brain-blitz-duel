# Trio sounds (Pattern, Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Trio's moments, as silent slots: each has a manifest entry with `url: null` until Joe's recording exists. The stage
already dispatches every cue, so a recording only needs its file named in the manifest
([README.md](README.md) says how). Its music bed is the silent slot `music_pattern_trio`.

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `trio.pick` | Trio | A card picked or put back: a light card tick | 60 ms |
| `trio.found` | Trio | Three cards make a trio: a bright three-note chime as the cards light gold | 380 ms |
| `trio.wrong` | Trio | Three cards that are not a trio: a dull clack as the table locks for 3 s | 220 ms |
| `trio.goal` | Trio | The goal's last trio: a rising flourish (play carries on) | 520 ms |
| `trio.finish` | Trio | The round ends with the goal reached: every card lights up gold | 900 ms |
| `trio.signature` | Trio | The game's own short signature: the intro's title and its perfect moment (identity slot) | 800 ms |
| `trio.fail` | Trio | The round ends short of the goal: the table dims round a trio still on it | 600 ms |

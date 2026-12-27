# Who Blows First sounds (Number, 27 Dec 2026)

Who Blows First's moments, as silent slots: each has a manifest entry with `url: null` until Joe's recording exists. The stage
already dispatches every cue, so a recording only needs its file named in the manifest ([README.md](README.md) says how).
Its music bed is the silent slot `music_number_blowfirst`; until then it plays under one of its category's beds.

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `blowfirst.beat` | Who Blows First | Each beat of the rack: a dry, soft tick, the same every second | 90 ms |
| `blowfirst.cut` | Who Blows First | A bomb cut in time: a clean snip and a falling hiss, pitched up the later the cut | 180 ms |
| `blowfirst.call` | Who Blows First | Two bombs are ringed: a short two-note alarm, a question | 260 ms |
| `blowfirst.named` | Who Blows First | The right one is named: a latch snapping shut | 240 ms |
| `blowfirst.wrong` | Who Blows First | The wrong bomb cut or named, or a call missed: a dull clunk, a lamp going out | 240 ms |
| `blowfirst.blast` | Who Blows First | A bomb blows: a short, chesty bang inside the wooden crate | 620 ms |
| `blowfirst.finish` | Who Blows First | The rack is clear with a lamp lit: the lamps ring up one after another | 900 ms |
| `blowfirst.fail` | Who Blows First | The last lamp goes out: the rack powers down | 900 ms |
| `blowfirst.signature` | Who Blows First | The game’s own short signature (identity slot) | 800 ms |
| `blowfirst.finish.win` | Who Blows First | The round-end finish, a win: the rack cools and the lamps glow (background slot) | 3000 ms |
| `blowfirst.finish.loss` | Who Blows First | The round-end finish, a loss: smoke and settling metal (background slot) | 3000 ms |
| `blowfirst.box` | Who Blows First | The performance box opens | 600 ms |

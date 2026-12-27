# Snap sounds (Speed, Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Snap's moments, as silent slots: each has a manifest entry with `url: null` until Joe's recording exists. The stage
already dispatches every cue on its frame, so a recording only needs its file named in the manifest
([README.md](README.md) says how). Its music bed is the silent slot `music_speed_snap`.

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `snap.hit` | Snap | A right tap on a match: a crisp card slap, pitched up a step for each match in a row | 90 ms |
| `snap.wrong` | Snap | A tap when the cards don't match: a short muted buzz, the card shakes | 140 ms |
| `snap.miss` | Snap | A match that went by untapped: a soft low thud as the card dims | 160 ms |
| `snap.rule` | Snap | A new rule (colour, then make ten): a short sweep as the rule banner crosses the board | 420 ms |
| `snap.deal` | Snap | A new card lands on the pile: a quiet card flick (at most one every 120 ms) | 40 ms |
| `snap.finish` | Snap | The last card is played and the round is won: the deck lights up gold | 700 ms |
| `snap.signature` | Snap | The game's own short signature: the intro's title and its perfect moment (identity slot) | 800 ms |
| `snap.fail` | Snap | The round ends short of the finish: the deck dims | 600 ms |

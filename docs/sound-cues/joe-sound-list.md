# Joe's sound list (Lane D)

One running list of every sound slot Lane D adds (Sound and motion, stage 11), as the brief for the real recordings Joe makes
after the current waves. Every file today is a **synthesised placeholder** made by `scripts/sound-lane-d/` (sine and noise,
no samples, no third-party audio, so the rights are the project's); each real file goes into the same slot (name the file as
shown and set nothing else), so no code changes. "Size limit" is the most a replacement should weigh. Updated in each PR.

| # | File | What it is for | Where it plays | Length | Mood | Size limit | Slot |
|---|---|---|---|---|---|---|---|
| 1 | `shared.ui.tap.mp3` | A small tap on any button, link, tab, chip or row | Every chrome control without a sound of its own | 40–80 ms | Soft, dry, a light click or tick; never a beep; the one heard most, so the quietest | 3 KB | `shared.ui.tap` |
| 2 | `shared.ui.on.mp3` | A switch turned on | Settings and any row that is a switch | 80–130 ms | A tiny rising two-note flick, bright | 4 KB | `shared.ui.on` |
| 3 | `shared.ui.off.mp3` | A switch turned off | The same switches | 80–130 ms | The same flick falling, a little duller | 4 KB | `shared.ui.off` |
| 4 | `shared.ui.confirm.mp3` | A gold (primary) button: Create a room, Ready, Play | Gold buttons without a sound of their own | 100–160 ms | Warm and sure, a quiet rising interval; the app's "yes" | 4 KB | `shared.ui.confirm` |
| 5 | `shared.ui.error.mp3` | A refusal: an error toast | When an error toast appears | 100–180 ms | Low and soft, a muted double thud; firm, never harsh or alarming | 4 KB | `shared.ui.error` |

All five: mono, 44.1 kHz, peak about -6 dBFS (the slot sets how quiet each plays), trimmed to start within 5 ms, MP3 with the
gapless tag (the library's format). Keep them as a family: the same material, so a tap, a switch and a confirm sound alike.

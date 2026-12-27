# History: Sound

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Sound batches 2–6, level fix-ups, re-themed games, the audio audit, music level and volume sliders.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- **Sound batches 2 and 3** (18 Oct 2026, presentation only): `docs/sound-cues/batch2-mapping.csv` and
  `batch3-mapping.csv` (must-haves wired; the 17 nice-to-have recordings are not made) point manifest slots at
  `public/sounds/`; slots may set play caps (`gapMs`, `voices`) and a `rate`, kept in `playSlotOr` / `playCueSlot`;
  named loops go through `loopCue()` (0.25–0.35, 500 ms fades, one per game); `puzzleReject()` announces
  `shared.reject` unless the move already plays `wrong`; five voice lines (`voice.*`, `playVoice`). sound-manifest-check
  proves every file is used and the caps hold.
- **Sound batch 4** (20 Oct 2026, presentation only; `docs/sound-cues/batch4-sound-polish.md`, `batch4-mapping.csv`):
  49 recordings wired (trimmed, levelled to the library's median loudness); `shared.roundResults` on the Round results
  screen for everyone but the top scorer (who hears `round_won`, never both), `slice.specialIn`, `matchup.jackpotBlast`
  (in place of `arc_rainbow`; the bomb is unchanged), no generic combo on Gemstone cascades, Roofbound's speed-up sounded
  on every third step only. Tempo's `music_beat` is tick-locked (`syncBeatTrack` in `src/lib/sound.ts`: since 27 Oct 2026 from tick 0, looping
  seconds 8–56, preloaded during the intro; before that from tick 120 on its downbeat, re-synced past 40 ms, never in `roundMusicFor`), the synth beat its fallback until it decodes.
- **Sound batch 6** (31 Oct 2026, presentation only, no stamps; `docs/sound-cues/batch6-sports-cards.md`,
  `batch6-mapping.csv`): Joe's 86 ElevenLabs recordings for the Sports and Cards & Board games, trimmed (under 3 ms of
  lead, each effect within its budget plus 150 ms), looped (seamless joins, checked as `detectLoopPoints` loops them),
  levelled (effects -1 dBFS peaks, capped at the library's median loudness + 2 dB; beds -18 LUFS) and encoded (44.1 kHz,
  mono 96k; beds, crowd and engines stereo 128k) into `public/sounds/<slot>.mp3`, about 10 MB. The observers live in
  `gameSounds.ts` (cardSounds.ts re-exports): a moment that played a shared sound plays its own file in its place
  (arcade.md), new moments and loops stay silent without one (`effectCue` / `loopCue`; the eight that played a
  celebrations recording through `ownCue`); each game's bed is `music_<gameId>`. Racing's engine loop follows speed
  (`setCueLoopRate` in `src/lib/sound.ts`), its five start lights and lights out (racingRev 2) play `racing_light` and
  `racing_go` on T2's `racing.light` / `racing.go`; TriPeaks' run card rises a semitone a card. sound-batch6-check (~1 s)
  proves every slot's file, length budget, loop flag and format from the MP3 frames. The upload branch was
  `Joefed98-patch-1`; the originals are not in the repo.
- **Sound levels fix-up** (3 Nov 2026; presentation only, no stamps; `docs/sound-cues/levels-nov-2026.md`): Joe's
  November files (Moon Climb, Iron Wall, Blockzone and Ringer effects, the five beds, round8–round11 and the five
  moment voice lines) re-cut from his uploads (`sounds-nov-2026`, commit f19a6876) by `scripts/sound-nov-2026/process.py`
  (measured by `measure.py`): the first wiring had cut the attack off several effects and left them 10–35 dB under the
  library, and four beds 4–7 dB over the library's. Effects now trim only digital silence (10 ms kept before the
  attack), levelled to the library median for their length (peaks ≤ -1 dBFS, a transparent fast limiter on the opening
  spike; 14 click-heavy ones stay 1.5–8 dB short rather than be squashed), loops to the library loops' median, beds to
  -18.45 LUFS (the three that end on a fade cut to loop on a matching bar), voices to -23.8 LUFS; manifest `ms` updated.
  sound-nov-2026-check (~17 s) proves the formats and lengths, plays each game's skill-band bots through its real sound
  observer (every new slot fires, counted moments match the sim's counters), the beds loop and the voices play.
  arcade-fx-check runs in thirds on CI (`--part=k/3`, shards f, b, g). `docs/demo-replay-audit.md` "Re-record list"
  lists every intro demo to record and its stamp (Strikeout's and Mixed Signals' stop rules need their constants
  updated when they are recorded).
- **Sounds for the re-themed games** (6 Nov 2026; sound only, no stamps; `docs/sound-cues/retheme-nov-2026.md`,
  `mapping-retheme-nov-2026.csv`): Joe's 24 uploads (branch `sounds-retheme-nov-2026`) cut and levelled by
  `scripts/sound-retheme-nov-2026/process.py` on levels-nov-2026.md's method. Spacewalk: `cross.hop`, `cross.lifeLost`,
  `cross.crossed`, `cross.pastBikes`, `cross.pastRoadworks`, `music_cross` and new `cross.closeCall`, `cross.streakUp`
  (`cross.streak` is a replay cue), `cross.freighter`; Rainbow Bridge's cloud bounce keeps the old footstep
  (`inkbridge.cloudBounce.mp3`). Grappler's jungle (swingRev 17 only): `swing.vineCreak`, `swing.splash`,
  `swing.pterodactyl`, new `swing.release`, `swing.land`, `swing.streak`, `swing.gate` (in place of the assault zap: a
  moment row may carry `when`, `momentCues.ts`) and loops `swing.wings`, `swing.slideVine`. Ambience beds `swing.jungle`,
  `bintoss.ambience`, `bullseye.ambience` (`ambienceCue`: effects channel, held off while the music is muted or at zero);
  `bintoss.wind`, `slice.chilli` (sliceRev 12, in place of the fuse), `symscan.eagle` (with the take-off).
  sound-retheme-check (~1 min) proves the files and every cue firing in play through the skill-band bots.
- **Audio audit fixes** (7 Nov 2026; sound files and decoding only, no stamps; `docs/audit-nov-2026/audio-fixes.md`,
  from `docs/audit-nov-2026/audio.md`): 205 files in `public/sounds/` re-made by `scripts/sound-audit-nov-2026/fix.py`
  (deterministic; `measure.py` gives the audit's measures, `table.py` the before/after table): four effect loops re-cut on
  a crossfade (`swing.lava`, `wavefront.danger`, `racing_idle_loop`, `curling_sweep_loop`; manifest `ms` updated), four
  beds' last bar crossfaded into their first, every loop and bed encoded with a frame of its own wrap-around audio either
  side under a widened LAME delay/padding (so MP3 adds no tick at the join), every changed file at -1 dBFS true peak or
  under, the 40 cut tails faded, 99 loudness outliers levelled to levels-nov-2026.md's targets (judged as the file and as
  its slots' `volume` plays it; quiet ones only as far as the transparent limiter allows; 31 remain, listed), 102 narrow
  stereo effects made mono (-11.7 MiB decoded). The app trims every MP3 by its own LAME tag (`src/lib/mp3Gapless.ts`,
  `decodeExact` in sound.ts, the one decode site), so effects start on time and loops have no gap whether or not the
  browser reads the tag; our exactly decoded files loop whole (no -60 dB edge trim). mp3-gapless-check (~1 s).
  8 Nov 2026: the 135 copied from Lovable (#310) through the same pipeline (`REENCODE_ALL=1`: every one re-encoded, 40
  untagged ones cut to what the app played and tagged; 107 loudness outliers to 3); `sources.json` keeps each download's
  SHA-256 as its source and pins the served bytes under `levelled` (sound-manifest-check). Many of those beds end on a
  fade or open from silence (listed in the doc, not re-cut). **Re-measure with measure.py after changing a file in
  `public/sounds/`.**
- **Music level and two volume sliders** (8 Nov 2026, Joe's phone test; sound and presentation only, no stamps): the
  screen beds' bus `MUSIC_BED_LEVEL` 0.35 → 0.5 and round music lifted by the same `ROUND_MUSIC_LIFT` (0.5 / 0.35,
  +3.1 dB, capped at a gain of 1; `roundMusicRamp` unchanged; Tempo's beat track unchanged), in `src/lib/sound.ts`, no
  file re-encoded. The settings sheet and the game menu draw "Sound effects" and "Music" sliders (`VolumeSliders`,
  `src/components/app/VolumeSliders.tsx`, the shared Slider) under the unchanged on/off switches, in place of the one
  Volume slider that set both; the stored per-channel values are the ones that slider wrote.
- **Joe's picks from six sound waves** (27 Dec 2026; sound only, no stamps): 183 slots play a sound (168 new files in
  `public/sounds/`, 15 on a file the app had), `scripts/sound-wiring-dec27/` (`picks.json`, `wire.ts --check`); where each
  came from and what is still silent, `docs/sound-cues/gaps-wired-dec27.md`. New slots: `rated.search` (a loop),
  `rated.match.won` / `lost` / `draw` and a promotion for each of six tiers. `playGameCue` (sound.ts) plays a puzzle's cue at its
  own volume in place of the shared sounds it names. Lightbender's gem is one sound (`laser.gem`, rising), no longer two.
- **The promotion bursts on its sound** (27 Dec 2026; presentation only, no stamps): `components/moments/stage/promotion.ts` holds
  how far into each tier's sound its hit is; the forge (`forgeSceneFor(tier)`) and its cues are timed from it, so the sound builds
  first (Top 500's moment is 0.72 s longer; a repeat promotion is 0.15 s longer for Volt, 0.19 s for Lightning, 1.24 s for Top 500). The old emblem
  shakes harder up to the hit, the new one lands and settles; Reduce Motion and Battery saver show two still pictures
  (`stillOnSaver`). A new file for a tier needs its hit measured again: promotion-hit-check.
- **Thirteen games have their own music** (27 Dec 2026; no stamps): Joe's picks, ten files for The Storm and The Reactor (shared),
  Charge & Bank, Circuit Duel and The Divide (shared), Touchdown, Outpost, Downhill, Slipstream, Swerve,
  Vertigo, Puck Rush and Gold Rush. New slots `music_reactor`, `music_outpost`, `music_vertigo` and `music_puckrush`. Before, they
  borrowed Iron Wall's, Blockzone's, Orbit's, Rainbow Bridge's, Junction's and Spacewalk's. Table in
  `docs/sound-cues/gaps-wired-dec27.md`.

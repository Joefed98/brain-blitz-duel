# Sound cues: the final round

Lane D, stage 11 (30 Nov 2026). On the **final round** of a room or the Daily, the round's music is a faster, more intense bed and
the crowd's big layer stays up for the whole round. The file is a **synthesised placeholder**
(`bun scripts/sound-lane-d/make-final.ts`: 152 BPM, four-on-the-floor kick, driving bass, a 16th-note arpeggio, hats, claps and
a snare-roll riser; no samples, no third-party audio); Joe makes or licenses a real one later and it goes into the same slot
(the brief is [joe-sound-list.md](joe-sound-list.md), row 38).

The one input is "is this the final round" (`useFinalRoundSound(isFinalRound)`, `src/lib/sound/useFinalRoundSound.ts`). Today
the room route works it out as `round >= round_count` while the room is in progress and the Daily's run as its round number
reaching its round count; when lane B names the shared signal, it drops in as that one argument.

The rules:

- **Music.** `music_final_round` plays in place of the game's own round bed (`roundMusicFor`) from the 3-2-1 to the end of the
  round, on the music channel: the music slider and mute apply as they do to every round bed, and it follows the same
  ramp-up in the last 15 s. A round with no bed of its own (Tempo's tick-locked track) stays as it is, and a round already
  under way keeps the bed it began with.
- **Crowd.** Both crowd beds ([crowd.md](crowd.md)) play for the whole round at their final levels (murmur 40 %, big 50 %,
  against 35 % and 30 %), and a live puzzle phase keeps three quarters of that instead of half. It is on the effects channel and
  held off while the music is muted or at zero, as before. The Daily has no crowd of its own, so its final round brings one.
- **Never reads scores.** The flag is the round's position only.

Its cue row is `music.finalRound` in [music.md](music.md) (slot `music_final_round`, a 12.6 s loop); the crowd's cues are in [crowd.md](crowd.md).

Where it fires: `src/lib/sound.ts` (`setFinalRoundBed`, read when a round's music is prepared and started), `src/lib/sound/crowd.ts`
(`setCrowdFinal`), the hook above (mounted once by `src/routes/duel.$code.tsx` and `src/components/async/AsyncRun.tsx`).
Heard on `/dev-design` under Sounds, "Final round".

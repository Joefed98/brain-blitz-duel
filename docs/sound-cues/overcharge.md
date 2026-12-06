# Sound cues: Overcharge

Lane D (29 Nov 2026), asked for by lane C: the two sounds of Overcharge's 2× window. The files are **synthesised placeholders**
(`scripts/sound-lane-d/make-overcharge.ts (deleted 5 Dec 2026, when Joe's picks replaced its files)`: a sine sweep and a little noise, no samples, no third-party audio); Joe makes
the real ones later and they go into the same slots (rows 36–37 of [joe-sound-list.md](joe-sound-list.md)). They sit in the
`core` group, so the first tap fetches them (about 10 KB). Playback is lane C's: announce a cue with
`soundCue("shared.overchargeStart")` / `soundCue("shared.overchargeEnd")` (`src/lib/fx/soundCues.ts`; the root's cue bridge plays
the slot) or call `playCueSlot` with the same name. Mute, the sound-effects volume and the demo hush apply as to any effect;
a slot whose file isn't decoded yet (or is missing) stays silent and is fetched, never a beep, so a call is always safe.

| Cue | Trigger | Length |
|---|---|---|
| `shared.overchargeStart` | Overcharge's 2× window opens: a short rising charge. Nothing fires it yet (lane C wires the call). | 0.6 s |
| `shared.overchargeEnd` | The 2× window closes: a soft power-down. Nothing fires it yet (lane C wires the call). | 0.5 s |

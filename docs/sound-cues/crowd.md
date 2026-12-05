# Sound cues: crowd beds

Lane D, stage 11 (29 Nov 2026). A low crowd ambience under a room, a busier layer for the big moments and a one-shot cheer,
from `src/lib/sound/crowd.ts` (mounted by the room route with `useCrowdBed`). The files are **synthesised placeholders**
(`scripts/sound-lane-d/make-crowd.ts (deleted 5 Dec 2026, when Joe's picks replaced its files)`: filtered noise, no samples, no third-party audio) and sound like soft air with a
babble in it; Joe makes or licenses real ones later and they go into the same slots (the brief is
[joe-sound-list.md](joe-sound-list.md)). The slots belong to the `room` group, so a room loads them (about 150 KB in all)
when it opens, never on the first tap.

The rules:

- **Low in the mix.** The murmur plays at 35 % and the big layer at 30 % of their files (each levelled to about -22 LUFS),
  both halved during a live puzzle phase, so a game's own music and sounds always lead.
- **The existing ambience rule** (`ambienceCue` in `gameSounds.ts`): the bed is on the effects channel (its volume and mute)
  and is held off while the music is muted or at zero, so either setting silences it.
- **Never reacts to scores.** The levels follow the room's phase and format only, so nothing leaks in a rated match, where
  the opponent's score is hidden.
- Faded in and out over 1.2 s; level changes take 0.9 s; a bed whose file isn't decoded yet starts when it is.
- On while a room is in progress or finished; off in the lobby (the lobby has its own bed) and when the room is left.

| Cue | Trigger | Length |
|---|---|---|
| `crowd.murmur` | The room is under way (started or finished): a loop under every screen of it, from Prepare to Duel to the podium; half level during a live puzzle phase. | 8 s loop |
| `crowd.big` | Layered over the murmur in a rated match, in the final round and once the room has finished. | 8 s loop |
| `crowd.swell` | The final round is announced (`room.finalRound`) and the podium's fanfare lands (`podium_fanfare`); at most once in 4 s, only while the bed is on and audible. | 2.2 s |

Where they fire: `src/lib/sound/useCrowdBed.ts` (the room route, `src/routes/duel.$code.tsx`, one hook call: `on` while the
room is started or finished, `big` for a rated match, the final round or the finish, `live` during a puzzle phase). Heard
on `/dev-design` under Sounds, "Crowd beds".

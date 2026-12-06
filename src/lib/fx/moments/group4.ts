/**
 * Lane D's moments, group 4 (game finishes and shared in-game moments; 5 Dec 2026, docs/sound-picks-dec-2026/moments.md): the sounds Joe picked for moments that had
 * no manifest slot, each `moment.<area>.<name>` with its file in public/sounds. Spread into the manifest by ./index.ts.
 *
 * This group also gave 61 existing slots Joe's pick (the moments whose sound was a borrowed or shared file): their manifest.ts
 * lines point at the pick's file (a duplicate key here would be a type error), keeping each slot's volume and caps; the seven slots
 * the new-game-sound table (newGameSounds.data.ts) sets are changed there. docs/sound-cues/moments-group4.md lists every slot.
 */
import type { SoundEntry } from "../manifest";

export const GROUP4_MOMENTS = {
  // N137: GO's pick of group 4. In the Lane D stack (6 Dec 2026) it is NOT wired: group 2's N061 `shared.celebrate.go` holds goStrike() until
  // Joe decides between the two picks (S/stack/collisions.md); wiring it back is `playCueSlot("moment.go.strike")` in goStrike().
  "moment.go.strike": { channel: "effects", frequency: 0, ms: 1200, url: "/sounds/moment.go.strike.mp3", volume: 0.9, gapMs: 400 },
  // N142: a tick as either volume slider moves (VolumeSliders), so the effects level can be judged.
  "moment.menu.slider": { channel: "effects", frequency: 0, ms: 480, url: "/sounds/moment.menu.slider.mp3", volume: 0.6, gapMs: 70, voices: 1 },
  // N144: a word check that comes back valid (FeedbackStage), in place of the generic `correct`.
  "moment.word.valid": { channel: "effects", frequency: 0, ms: 600, url: "/sounds/moment.word.valid.mp3", gapMs: 60 },
  // N168: the answer reveal's verdict when solved (AnswerReveal), in place of the generic `correct`.
  "moment.reveal.solved": { channel: "effects", frequency: 0, ms: 800, url: "/sounds/moment.reveal.solved.mp3" },
  // N185 (the Overcharge build-up, `moment.overcharge.build`): in the Lane D stack the slot is group 1's N001 (group1.ts, 2222 ms, its own
  // file); this group's definition (2400 ms, volume 0.7, gapMs 1000) is dropped until Joe decides between the two picks. His N185 file is
  // docs/sound-picks-dec-2026/effects/N185.mp3 on claude/lane-d-10-sound-picks (S/stack/collisions.md).
} satisfies Record<string, SoundEntry>;

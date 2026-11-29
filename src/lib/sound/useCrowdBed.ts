/**
 * Mounts the crowd bed for a room (Lane D; src/lib/sound/crowd.ts): the room route calls it once with what it already
 * knows. While `on` it follows the state, re-checks when the sound settings change or a file finishes decoding, and
 * swells on the final-round announcement and the podium's fanfare. It fades everything out when `on` turns off or the
 * screen unmounts.
 */
import { useEffect } from "react";

import { onSoundSettingsChange, onSoundsLoaded } from "../sound";
import { SOUND_CUE_EVENT, type SoundCueDetail } from "../fx/soundCues";
import { applyCrowd, CROWD_OFF, crowdSwell, SWELL_PLAY_CUES, SWELL_ROOM_CUES, type CrowdState } from "./crowd";

export function useCrowdBed({ on, big, live }: CrowdState): void {
  useEffect(() => {
    applyCrowd({ on, big, live });
  }, [on, big, live]);

  useEffect(() => {
    if (!on || typeof window === "undefined") return;
    // Mute, the music slider and a file arriving all change what the bed may do.
    const offSettings = onSoundSettingsChange(() => applyCrowd());
    const offLoaded = onSoundsLoaded(() => applyCrowd());
    const onRoomCue = (event: Event) => {
      const cue = (event as CustomEvent<SoundCueDetail>).detail?.cue;
      if (typeof cue === "string" && SWELL_ROOM_CUES.includes(cue)) crowdSwell();
    };
    const onPlayCue = (event: Event) => {
      const cue = (event as CustomEvent<string>).detail;
      if (typeof cue === "string" && SWELL_PLAY_CUES.includes(cue)) crowdSwell();
    };
    window.addEventListener(SOUND_CUE_EVENT, onRoomCue);
    window.addEventListener("duelz-cue", onPlayCue);
    return () => {
      offSettings();
      offLoaded();
      window.removeEventListener(SOUND_CUE_EVENT, onRoomCue);
      window.removeEventListener("duelz-cue", onPlayCue);
    };
  }, [on]);

  // Leaving the room: fade out.
  useEffect(() => () => applyCrowd(CROWD_OFF), []);
}

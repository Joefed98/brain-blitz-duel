import { useMemo } from "react";

import { Button, SectionHeader } from "@/design/components";
import { NEW_GAME_SOUNDS } from "@/config/soundConfig";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleType } from "@/lib/duel/types";
import { NEW_GAME_SOUND_RECORDINGS } from "@/lib/fx/newGameSounds";
import { previewSoundFile } from "@/lib/sound";
import { COMMENTARY_LINES, COMMENTARY_MOMENTS } from "@/lib/sound/commentaryLines";
import { LANE_D_SOUNDS } from "@/lib/sound/laneDSounds";

/**
 * /dev-design's Sounds (development only): every new game sound from the November reviews
 * (scripts/sound-review-nov-2026/make.py, docs/sound-cues/review-nov-2026.md), grouped by game, each played straight
 * from its file whatever NEW_GAME_SOUNDS says (src/config/soundConfig.ts), so Joe can hear them before switching them on.
 */
interface SoundLine {
  slot: string;
  file: string;
  what: string;
  ms: number;
}

function byGame(): { game: string; lines: SoundLine[] }[] {
  const groups = new Map<string, SoundLine[]>();
  for (const r of NEW_GAME_SOUND_RECORDINGS) {
    for (const slot of r.slots) {
      const type = slot.slice(0, slot.indexOf(".")) as PuzzleType;
      const game = gameDisplayName(type);
      const list = groups.get(game) ?? [];
      list.push({ slot, file: r.file, what: r.what, ms: r.ms });
      groups.set(game, list);
    }
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([game, lines]) => ({ game, lines }));
}

export function SoundsGallery() {
  const games = useMemo(byGame, []);
  return (
    <section className="flex flex-col gap-3" data-dev-sounds>
      <SectionHeader
        title="Sounds"
        right={<span>{NEW_GAME_SOUNDS ? "In the games (NEW_GAME_SOUNDS on)" : "Not in the games yet (NEW_GAME_SOUNDS off)"}</span>}
      />
      <LaneDGallery />
      <CommentaryGallery />
      {games.map(({ game, lines }) => (
        <div key={game} className="flex flex-col gap-2" data-dev-sound-game={game}>
          <span className="jz-heading">{game}</span>
          {lines.map((line) => (
            <div key={line.slot} className="flex items-center gap-3">
              <Button
                variant="secondary"
                size={44}
                onClick={() => void previewSoundFile(`/sounds/${line.file}`)}
                data-dev-sound={line.slot}
                aria-label={`Play ${line.slot}`}
              >
                <span aria-hidden>▶</span> {line.slot.slice(line.slot.indexOf(".") + 1)}
              </Button>
              <span className="jz-gallery-label">
                {line.what} · {line.ms} ms · {line.file}
              </span>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

/**
 * Lane D's placeholder sounds (stage 11; docs/sound-cues/joe-sound-list.md), each played straight from its file whatever
 * the app's sound settings say, with its length and size, so Joe can judge them before a merge.
 */
function LaneDGallery() {
  const groups = useMemo(() => {
    const out = new Map<string, typeof LANE_D_SOUNDS>();
    for (const sound of LANE_D_SOUNDS) out.set(sound.group, [...(out.get(sound.group) ?? []), sound]);
    return [...out];
  }, []);
  return (
    <>
      {groups.map(([group, sounds]) => (
        <div key={group} className="flex flex-col gap-2" data-dev-sound-group={group}>
          <span className="jz-heading">{group}</span>
          {sounds.map((sound) => (
            <div key={sound.slot} className="flex items-center gap-3">
              <Button
                variant="secondary"
                size={44}
                onClick={() => void previewSoundFile(`/sounds/${sound.file}`)}
                data-dev-sound={sound.slot}
                aria-label={`Play ${sound.slot}`}
              >
                <span aria-hidden>▶</span> {sound.label}
              </Button>
              <span className="jz-gallery-label">
                {sound.what} · {sound.ms} ms · {sound.bytes} B · {sound.file}
              </span>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/**
 * The commentator's lines (Lane D, stage 11; docs/sound-cues/commentary.md): text and moment only. No line has a recording
 * yet (every slot is silent), so there is nothing to play; this is the script Joe records from.
 */
function CommentaryGallery() {
  const moments = useMemo(() => {
    const out = new Map<string, typeof COMMENTARY_LINES[number][]>();
    for (const line of COMMENTARY_LINES) out.set(line.moment, [...(out.get(line.moment) ?? []), line]);
    return [...out];
  }, []);
  return (
    <div className="flex flex-col gap-2" data-dev-sound-group="Commentator lines">
      <span className="jz-heading">Commentator lines (text only, silent until recorded)</span>
      {moments.map(([moment, lines]) => (
        <div key={moment} className="flex flex-col gap-1" data-dev-commentary-moment={moment}>
          <span className="jz-gallery-label">
            {COMMENTARY_MOMENTS[moment as keyof typeof COMMENTARY_MOMENTS].when}
          </span>
          {lines.map((line) => (
            <span key={line.id} className="jz-gallery-label" data-dev-commentary-line={line.id}>
              “{line.text}” · ~{(line.ms / 1000).toFixed(1)} s · {line.id}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

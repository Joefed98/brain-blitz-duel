import { SONG_LIST, type SongKey } from "@/lib/arcade/beatSongTuning";

/** Tempo's track in Practice (beatRev 16): one of the tracks, or a shuffle. The levels' own row, reused as it is. */
export function TrackRow({ track, onTrack }: { track: SongKey | null; onTrack: (track: SongKey | null) => void }) {
  return (
    <div role="radiogroup" aria-label="Track" data-game-page-tracks="" className="gm-poster-pips" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
      {[null, ...SONG_LIST].map((song) => {
        const on = (song?.key ?? null) === track;
        return (
          <button key={song?.key ?? "shuffle"} type="button" role="radio" aria-checked={on} data-track-option={song?.key ?? "shuffle"} onClick={() => onTrack(song?.key ?? null)} className="gm-poster-pip press">
            <i className="gm-poster-pip-bar" aria-hidden="true" />
            <span className="gm-poster-pip-name">{song?.name ?? "Shuffle"}</span>
          </button>
        );
      })}
    </div>
  );
}

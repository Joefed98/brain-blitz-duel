/** What a shared moment's link shows anyone (30 Dec 2026; docs/rated/story.md): the moment and the name on it, nothing else. */
import { PlateDisc } from "@/components/career/CareerParts";
import { Button } from "@/design/components";
import type { NameplatePlayer } from "@/design/identity/nameplate";
import { captionWords, momentLine, momentMatchLine, momentTitle, sameDealWords, wonTheMatch, type SharedMoment } from "@/lib/rated/story";

import { Bug, Cap } from "./MomentArt";
import { useClip } from "./MomentClip";
import { ResultCard } from "./Moments";
import { StoryFoot, StoryPage, StoryName } from "./StoryParts";

const guest = (name: string, colour: number | null, avatarId: string | null): NameplatePlayer =>
  colour === null || !avatarId ? { kind: "plain", name, colour } : { kind: "card", name, card: { avatarId, colour, gem: null, cardArt: null, frame: null, nameColour: null, badges: [], title: null } };
export function SharedMomentPage({ shared, onPlay }: { shared: SharedMoment; onPlay: () => void }) {
  const { moment: m, standing } = shared;
  const me = guest(shared.name, shared.colour, shared.avatar);
  const them = shared.opponent ? guest(shared.opponent, null, null) : null;
  const clip = useClip(shared.run, m.score, shared.pick, false);
  const drawn = m.clip && clip.clips?.length !== 0;
  const at = clip.clips?.[Math.min(shared.pick, clip.clips.length - 1)];
  const caption = at && at.moment.category !== "finish" ? captionWords(at.moment.caption) : null;
  const words = sameDealWords(m.type);
  return (
    <StoryPage
      // The page's own light, not the player's tier: that is theirs.
      tier="volt"
      name="shared"
      className="sy-shared"
      foot={
        <StoryFoot>
          <Button variant="gold" size={52} block onClick={onPlay} data-story-play>
            {shared.challenge ? words.button : "Play Joulz"}
          </Button>
        </StoryFoot>
      }
    >
      {drawn ? (
        <>
          <div className="sy-land" data-playing={clip.playing ? "" : undefined}>
            {clip.stage}
            <Bug me={me} them={them} standing={standing} game={m.game} games={m.games} />
            <Cap type={m.type} title={momentTitle(m)} line={caption ? `${caption}${wonTheMatch(m) ? ", and it won the match" : ""}` : momentLine(m)} />
          </div>
          <div className="sy-land-by">
            <PlateDisc player={me} size={48} />
            <div>
              <h2>
                <StoryName player={me} />
              </h2>
              <p>{momentMatchLine(m)}</p>
            </div>
          </div>
        </>
      ) : (
        <ResultCard moment={m} me={me} tier={null} />
      )}
      <p className="sy-lead">{shared.challenge ? words.line : "Free to play. No account needed."}</p>
    </StoryPage>
  );
}

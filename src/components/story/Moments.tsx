/**
 * Best moment (30 Dec 2026; docs/rated/story.md): the clip with why it mattered first, a result card for a game with no
 * replay, everything kept, and what a shared link shows. An opponent's name is never on one until the sharer turns it on.
 */
import { useState } from "react";

import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { PlateDisc } from "@/components/career/CareerParts";
import { Button, Icon, SectionHeader } from "@/design/components";
import { SwitchKnob } from "@/design/components/Switch";
import type { NameplatePlayer } from "@/design/identity/nameplate";
import type { TierId } from "@/lib/data/ratings";
import { countWord } from "@/lib/rated/career";
import {
  captionWords,
  filterMoments,
  gameName,
  isSolved,
  momentLine,
  momentMatchLine,
  momentReportLine,
  momentTitle,
  momentWhen,
  sameDealWords,
  wonTheMatch,
  type Moment,
  type MomentDetail,
  type MomentFilter,
  type SharedMoment,
} from "@/lib/rated/story";

import { Bug, Cap, GameWord, MomentPicture, PlayMark } from "./MomentArt";
import { useClip } from "./MomentClip";
import { Emb, StoryFoot, StoryPage, StoryName } from "./StoryParts";

const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const clipTime = (s: number) => clock(Math.round(s) * 1000);

export interface MomentPageProps {
  detail: MomentDetail;
  nowMs: number;
  saved: boolean;
  onSave: () => void;
  /** Makes the link and opens the phone's share sheet; the word is the button's for two seconds. */
  onShare: (q: { showName: boolean; pick: number }) => void;
  busy?: boolean;
  word?: string | null;
  onBack: () => void;
}
export function MomentPage(p: MomentPageProps) {
  return p.detail.moment.clip && p.detail.run ? <ClipPage {...p} /> : <ResultPage {...p} />;
}
function Actions({ saved, onSave, onShare, busy, word, what }: { saved: boolean; onSave: () => void; onShare: () => void; busy?: boolean | undefined; word?: string | null | undefined; what: string }) {
  return (
    <>
      <Button variant="secondary" size={52} block onClick={onSave} aria-pressed={saved} data-story-save={saved ? "on" : "off"}>
        {saved ? "Saved" : "Save"}
      </Button>
      <Button variant="gold" size={52} block onClick={onShare} disabled={busy} data-story-share>
        {word ?? `Share ${what}`}
      </Button>
    </>
  );
}

function ClipPage({ detail, saved, onSave, onShare, busy, word, onBack }: MomentPageProps) {
  const { moment: m, me, them, standing, run } = detail;
  const [pick, setPick] = useState(0);
  const [named, setNamed] = useState(false);
  const clip = useClip(run, m.score, pick, true);
  // Too old to draw, or a round the engine no longer plays: the same moment as its card.
  if (clip.clips?.length === 0) return <ResultPage {...{ detail, nowMs: m.atMs, saved, onSave, onShare, onBack }} busy={busy ?? false} word={word ?? null} />;
  const at = clip.clips?.[pick];
  const caption = at && at.moment.category !== "finish" ? captionWords(at.moment.caption) : null;
  return (
    <StoryPage tier={detail.tier} name="clip" className="sy-clip">
      <div className="sy-clip-bg">{clip.stage}</div>
      <header className="sy-clip-head">
        <button type="button" className="sy-close press" aria-label="Close" onClick={onBack} data-story-close>
          <Icon name="close" size={24} />
        </button>
        <h2>Best moment</h2>
      </header>
      <Bug me={me} them={named ? them : null} standing={standing} game={m.game} games={m.games} />
      <div className="sy-clip-gap" />
      <Cap type={m.type} title={momentTitle(m)} line={caption ? `${caption}${wonTheMatch(m) ? ", and it won the match" : ""}` : momentLine(m)} />
      <div className="sy-scrub">
        <i aria-hidden="true">
          <u style={{ width: `${at ? Math.min(100, (clip.seconds / at.seconds) * 100) : 0}%` }} />
        </i>
        <span>{at ? `${clipTime(clip.seconds)} of ${clipTime(at.seconds)}` : "Loading"}</span>
      </div>
      {clip.clips && clip.clips.length > 1 ? (
        <div className="sy-picks" role="group" aria-label="Choose the clip">
          {clip.clips.map((c, i) => (
            <button key={c.moment.tick} type="button" className="press" aria-pressed={i === pick} aria-label={`Clip ${i + 1}: ${c.moment.caption}`} onClick={() => setPick(i)} data-story-pick={i}>
              {clip.thumb(i)}
            </button>
          ))}
          <p>{clip.clips.length === 3 ? "Three to choose from" : "Two to choose from"}</p>
        </div>
      ) : null}
      {them ? (
        <button type="button" role="switch" aria-checked={named} className="sy-hide" onClick={() => setNamed(!named)} data-story-name={named ? "shown" : "hidden"}>
          <span>
            <b>{named ? "Opponent shown" : "Opponent hidden"}</b>
            <small>{named ? "Both names are on the clip" : "Only your name is on the clip"}</small>
          </span>
          <SwitchKnob on={named} />
        </button>
      ) : null}
      <div className="sy-two">
        <Actions saved={saved} onSave={onSave} onShare={() => onShare({ showName: named, pick })} busy={busy} word={word} what="clip" />
      </div>
    </StoryPage>
  );
}

/** "Solved in 0:41, six seconds quicker than before". */
export function resultLine(m: Pick<Moment, "kind" | "timeMs" | "before"> & Parameters<typeof momentLine>[0]): string {
  if (m.kind !== "fastest" || !m.timeMs || !m.before) return momentLine(m);
  const n = Math.floor(m.before / 1000) - Math.floor(m.timeMs / 1000);
  return n < 1 ? `Solved in ${clock(m.timeMs)}, quicker than before` : `Solved in ${clock(m.timeMs)}, ${countWord(n)} ${n === 1 ? "second" : "seconds"} quicker than before`;
}
export type CardMoment = Parameters<typeof resultLine>[0];
export function ResultCard({ moment: m, me, tier }: { moment: CardMoment; me: NameplatePlayer; tier: TierId | null }) {
  const cells: [string, string][] = [
    [String(Math.round(m.score)), "Score"],
    ...(m.timeMs && isSolved(m.type) ? [[clock(m.timeMs), "Time"] as [string, string]] : []),
    [`${m.gamesWon}–${m.gamesLost}`, m.won ? "Match won" : "Match"],
  ];
  return (
    <div className="sy-result jz-lit">
      <div className="sy-result-art">
        <MomentPicture type={m.type} />
        <GameWord type={m.type} />
      </div>
      <div className="sy-result-body">
        <h1 data-wrap-ok="">{m.kind === "fastest" ? "Your fastest yet" : momentTitle(m)}</h1>
        <p>{resultLine(m)}</p>
        <div className="sy-three">
          {cells.map(([a, b]) => (
            <div key={b}>
              <b>{a}</b>
              <small>{b}</small>
            </div>
          ))}
        </div>
        <div className="sy-by">
          <PlateDisc player={me} size={36} />
          <StoryName player={me} />
          {tier ? <Emb tier={tier} size={36} /> : null}
        </div>
      </div>
    </div>
  );
}
function ResultPage({ detail, nowMs, saved, onSave, onShare, busy, word, onBack }: MomentPageProps) {
  const { moment: m } = detail;
  return (
    <StoryPage
      tier={detail.tier}
      at="50% 26%"
      name="result"
      title="Best moment"
      right={momentWhen(m.atMs, nowMs)}
      onBack={onBack}
      foot={
        <StoryFoot two>
          <Actions saved={saved} onSave={onSave} onShare={() => onShare({ showName: false, pick: 0 })} busy={busy} word={word} what="card" />
        </StoryFoot>
      }
    >
      <ResultCard moment={m} me={detail.me} tier={detail.tier} />
      <p className="sy-lead">{m.clip ? "This one can’t be played again, so it’s a card, not a clip." : `${gameName(m.type)} has no replay, so this is a card, not a clip.`}</p>
    </StoryPage>
  );
}

/* ------------------------------------------------------------------ the collection */

const PAGE = 24;
export interface MomentsPageProps {
  moments: readonly Moment[];
  tier: TierId | null;
  season: { name: string; startMs: number } | null;
  nowMs: number;
  onOpen: (id: string) => void;
  onBack: () => void;
}
export function MomentsPage({ moments, tier, season, nowMs, onOpen, onBack }: MomentsPageProps) {
  const [by, setBy] = useState<MomentFilter>("newest");
  const [shown, setShown] = useState(PAGE);
  const all = filterMoments(moments, by, season?.startMs ?? null);
  const chips: [MomentFilter, string][] = [["newest", "Newest"], ["pinned", "Pinned"], ...(season ? [["season", season.name] as [MomentFilter, string]] : []), ["firsts", "Firsts"]];
  return (
    <StoryPage tier={tier} name="moments" title="Moments" right={`${moments.length} kept`} onBack={onBack}>
      <div className="sy-chips" role="group" aria-label="Show">
        {chips.map(([id, label]) => (
          <button key={id} type="button" className="jz-lit press" aria-pressed={by === id} onClick={() => (setBy(id), setShown(PAGE))} data-story-chip={id}>
            {label}
          </button>
        ))}
      </div>
      {all.length ? (
        <ul className="sy-album" data-story-album={all.length}>
          {all.slice(0, shown).map((m) => (
            <li key={m.id}>
              <button type="button" className="sy-mini press" data-best={m.score >= 200 && m.kind === "first200" ? "" : undefined} onClick={() => onOpen(m.id)} data-story-moment={m.id}>
                <span className="sy-mini-in">
                  <MomentPicture type={m.type} />
                  <span className="sy-mini-top">
                    <FitText>{gameName(m.type)}</FitText>
                    <b>{Math.round(m.score)}</b>
                  </span>
                  {m.clip ? <PlayMark size={42} /> : <span className="sy-tag">Result</span>}
                  <span className="sy-mini-foot">
                    <span className="sy-mini-title" data-wrap-ok="">{momentTitle(m)}</span>
                    <span className="sy-mini-when">{momentWhen(m.atMs, nowMs)}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cr-note jz-lit">{by === "pinned" ? "Save a moment to keep it here." : moments.length ? "None yet." : "Your best Ranked moments are kept here."}</p>
      )}
      {all.length > shown ? (
        <Button variant="secondary" size={52} block onClick={() => setShown(shown + PAGE)} data-story-more="moments">
          Show more
        </Button>
      ) : null}
    </StoryPage>
  );
}

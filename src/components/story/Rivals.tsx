/** Rivals (30 Dec 2026; docs/rated/story.md): the record after a match, the career page's biggest rival, the report's band. */
import type { CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { GameArt, PlateDisc, useShortScreen } from "@/components/career/CareerParts";
import { Button } from "@/design/components";
import type { TierId } from "@/lib/data/ratings";
import type { RatedResult } from "@/lib/rated/backend";
import { bestOfLabel, pickLabel, rematchSecondsLeft } from "@/lib/rated/rules";
import { gameName, leadText, swingLine, swingOf, type RivalRecord, type Tally } from "@/lib/rated/story";

import { Faces, LastFive, LastRow, plateColour, Score, SeasonRecords, StoryFoot, StoryPage } from "./StoryParts";

const pair = (r: RivalRecord) => ({ "--a": plateColour(r.me, "var(--jz-cyan)"), "--b": plateColour(r.them) }) as CSSProperties;

function Own({ title, games, colour, max }: { title: string; games: readonly (Tally & { type: string })[]; colour: string; max: number }) {
  return (
    <div className="jz-lit" style={{ "--c": colour } as CSSProperties}>
      <h3>{title}</h3>
      {games.length ? (
        <ul>
          {games.slice(0, max).map((g) => (
            <li key={g.type}>
              <GameArt type={g.type} size={34} />
              <FitText>{gameName(g.type)}</FitText>
              <b>
                {g.wins}–{g.losses}
              </b>
            </li>
          ))}
        </ul>
      ) : (
        <p>No game yet</p>
      )}
    </div>
  );
}

export interface RivalRecordPageProps {
  record: RivalRecord;
  result: RatedResult;
  tier: TierId | null;
  nowMs: number;
  onBack: () => void;
  onReport: () => void;
  onNext?: (() => void) | undefined;
  onRematch?: (() => void) | undefined;
}
/** After a rival match: the record as it now stands, the game that swung the match, and who owns which games. */
export function RivalRecordPage({ record, result, tier, nowMs, onBack, onReport, onNext, onRematch }: RivalRecordPageProps) {
  const short = useShortScreen();
  const swing = swingOf(result);
  const left = onRematch ? rematchSecondsLeft(result.rematchUntil, nowMs) : 0;
  const won = result.outcome === "won";
  return (
    <StoryPage
      tier={tier}
      at="22% 20%"
      name="rival-record"
      title="Your rival"
      right={`${pickLabel(result.match.pick)}, ${bestOfLabel(result.match.bestOf)}`}
      className="sy-rec"
      onBack={onBack}
      foot={
        <StoryFoot two={left > 0 || !!onNext}>
          {left > 0 ? (
            <Button variant="secondary" size={52} block onClick={onRematch} data-story-rematch>
              Rematch, {left} s
            </Button>
          ) : (
            <Button variant="secondary" size={52} block onClick={onReport} data-story-report>
              Match report
            </Button>
          )}
          {onNext ? (
            <Button variant="gold" size={52} block onClick={onNext} data-story-next>
              Next match
            </Button>
          ) : null}
        </StoryFoot>
      }
    >
      <Faces me={record.me} them={record.them} size={short ? 74 : 92} wins={record.wins} losses={record.losses} under="All seasons" />
      <h1 className="sy-huge">{swing === null ? (won ? "You win" : result.outcome === "lost" ? "They win" : "A draw") : `${gameName(result.games[swing]!.type)} swung it`}</h1>
      {swing === null ? null : <p className="sy-lead">{swingLine(result)}</p>}
      {result.games.length ? (
        <button type="button" className="sy-games sy-pressable press" onClick={onReport} aria-label="Match report" data-story-games>
          <span className="sy-swing" role="list">
            {result.games.map((g, i) => (
              <span role="listitem" key={i} className="sy-swing-game jz-lit" data-swing={i === swing ? "" : undefined}>
                <GameArt type={g.type} size={result.games.length > 3 || short ? 34 : 44} />
                <b>
                  {g.myScore}–{g.theirScore}
                </b>
                <FitText as="small">{gameName(g.type)}</FitText>
              </span>
            ))}
          </span>
        </button>
      ) : null}
      <SeasonRecords seasons={record.seasons} />
      <div className="sy-own">
        <Own title="You win" games={record.mine} colour={plateColour(record.me, "var(--jz-cyan)")} max={short ? 2 : 3} />
        <Own title="They win" games={record.theirs} colour={plateColour(record.them)} max={short ? 2 : 3} />
      </div>
      {short ? null : <LastRow latest={record.latest} className="jz-lit" />}
    </StoryPage>
  );
}

/** The career page's Rivals tab: who you have met most. */
export function BiggestRival({ record, onOpen }: { record: RivalRecord; onOpen?: (() => void) | undefined }) {
  return (
    <div className="sy-main" style={pair(record)} data-story-biggest={`${record.wins}-${record.losses}`}>
      <small>Your biggest rival</small>
      <Faces me={record.me} them={record.them} size={64} wins={record.wins} losses={record.losses} under="All seasons" onThem={onOpen} />
      <SeasonRecords seasons={record.seasons} className="" />
      <LastRow latest={record.latest} />
    </div>
  );
}

/** The match report's band: the record, and the game that swung this one. */
export function RivalBand({ record, result, onOpen }: { record: RivalRecord; result: RatedResult; onOpen: () => void }) {
  const swing = swingOf(result);
  return (
    <button type="button" className="sy-band sy-pressable press" style={pair(record)} onClick={onOpen} data-story-band={`${record.wins}-${record.losses}`}>
      <PlateDisc player={record.them} size={40} />
      <span className="sy-list-text">
        <FitText as="span" className="sy-band-lead">{leadText(record)}</FitText>
        <FitText as="small">{swing === null ? "Your rival" : `${gameName(result.games[swing]!.type)} swung it`}</FitText>
      </span>
      <LastFive latest={record.latest} />
    </button>
  );
}
export { Score };

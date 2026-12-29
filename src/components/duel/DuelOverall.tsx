import { useMomentEnter } from "@/components/fx/useMomentEnter";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { Standing } from "@/lib/duel/scoring";
import { placedOf, shownTotal } from "@/lib/duel/resultPresentation";
import { tieMarks } from "@/lib/duel/tieDisplay";
import { TOTAL_ROUNDS } from "@/lib/duel/types";
import { ContinueFooter, type ContinueState } from "./ContinueFooter";
import { MetaChips } from "@/components/app/MetaChips";
import { FitText } from "@/components/app/FitText";
import { ColumnHeads, DuelPlace, GainLine, ResultsHead, RoundProgress } from "@/components/results/ResultsHead";
import { ordinal } from "@/lib/duel/ordinal";
import { bestOfRound, duelLine, tieWord } from "@/lib/duel/resultsCopy";
import { NextRoundCard, youStyle, type StandingsExtras } from "./Standings";
import { StandingsRow } from "./StandingsRow";
import { useCelebrationsOn } from "@/components/fx/useCelebration";

interface DuelOverallProps {
  round: number;
  /** The room's own round count; older rooms default to six. */
  totalRounds?: number;
  rows: Standing[];
  /** Everyone's colour and icon. */
  looks?: PlayerLooks;
  mySlot: number;
  autoSeconds: number;
  continueState: ContinueState;
  /** The round's winner and the next round's game, above Continue. */
  extras?: StandingsExtras | undefined;
}

/** The two-player standings between rounds: the head to head (24 Dec 2026, the signed mockup): your
 * place and the margin, two tall rows on the bigger rooms' row, the share of the score, and the next round. */
export function DuelOverall({
  round,
  totalRounds = TOTAL_ROUNDS,
  rows,
  looks,
  mySlot,
  autoSeconds,
  continueState,
  extras,
}: DuelOverallProps) {
  const enter = useMomentEnter("rise");
  // Stage 4 PR 4.5 (no place line), with celebrations on: arrows only on a move. Off: as before.
  const broadcast = useCelebrationsOn();
  const ordered = [...rows].sort((a, b) => a.position - b.position || a.slot - b.slot);
  const marks = tieMarks(ordered.map(placedOf));
  const placings = rows.some((row) => row.points !== undefined);
  const best = bestOfRound(rows);
  const mine = ordered.find((row) => row.slot === mySlot) ?? ordered[0]!;
  const other = ordered.find((row) => row !== mine) ?? mine;
  const line = duelLine(mine, other, round, totalRounds);
  return (
    <div className="rsx rsx-duel flex min-h-0 flex-1 flex-col text-left" data-motion-settle="" {...enter}>
      <div className="rsx-top">
        <ResultsHead title="Standings" tag={`Round ${round} of ${totalRounds}`} />
        <RoundProgress round={round} totalRounds={totalRounds} />
      </div>
      <DuelPlace label={marks.get(mine.slot)?.shared ? `=${mine.position}` : ordinal(mine.position)} headline={line.headline} sub={line.sub}>
        {/* The room's scoring when it isn't the default: a chip, as Standings. */}
        {placings ? <MetaChips data-standings-scoring facts={["Placings"]} /> : null}
      </DuelPlace>
      <div className="rsx-duel-table">
        <ColumnHeads label="Head to head" />
        <ul className="rs-list rsx-list">
          {ordered.map((row) => {
            const isMe = row.slot === mySlot;
            const look = looks?.get(row.slot);
            return (
              <li key={row.slot} data-you={isMe ? "" : undefined} style={youStyle(look)} data-left={row.status === "inactive" ? "" : undefined} className="rs-row room-row">
                <StandingsRow row={row} isMe={isMe} look={look} mark={marks.get(row.slot)} placings={placings} shown={null} broadcast={broadcast} best={best.has(row.slot)} tie={tieWord(row, rows)}>
                  <GainLine score={row.roundScore} />
                </StandingsRow>
              </li>
            );
          })}
        </ul>
      </div>
      <ShareOfTotal left={ordered[0]!} right={ordered[1] ?? ordered[0]!} looks={looks} placings={placings} />
      {/* Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.5, option A): no winner card under the list. */}
      {extras?.next ? (
        <div className="rsx-next-dock">
          <NextRoundCard round={round} totalRounds={totalRounds} next={extras.next} />
        </div>
      ) : null}
      <ContinueFooter next="Next round" autoSeconds={autoSeconds} state={continueState} />
    </div>
  );
}

/** The two totals as one bar in the players' colours, their figures over it. */
function ShareOfTotal({ left, right, looks, placings }: { left: Standing; right: Standing; looks: PlayerLooks | undefined; placings: boolean }) {
  const a = shownTotal(left);
  const b = shownTotal(right);
  const unit = placings ? "placing points" : "points";
  return (
    <div className="rsx-share" data-results-share="">
      <span className="rsx-share-figure">{a === b ? `${a} ${unit} each` : `${a} to ${b}`}</span>
      <span className="rsx-share-bar" aria-hidden="true">
        <span style={{ ...youStyle(looks?.get(left.slot)), flexGrow: a + b > 0 ? a : 1 }} />
        <span style={{ ...youStyle(looks?.get(right.slot)), flexGrow: a + b > 0 ? b : 1 }} />
      </span>
      <span className="rsx-share-names">
        <FitText>{left.name}</FitText>
        <span>{placings ? "Share of placing points" : "Share of total score"}</span>
        <FitText>{right.name}</FitText>
      </span>
    </div>
  );
}

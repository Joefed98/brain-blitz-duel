/**
 * You's Brain profile and Game profile (stage 10 PR 10.6; docs/stage10-tab-pages/README.md, Joe's change 6 and his
 * review of 5 Dec 2026): the Brain profile for the six puzzle categories and the Game profile for the five arcade
 * groups, each its own radar (first) and compare bars, both in each family's colour (Joe's colour exception, recorded
 * in DESIGN.md by PR 10.10). On a phone or tablet one panel with a Puzzles | Arcade switch, the choice remembered on
 * the device; on a computer both side by side. Never one combined radar.
 *
 * A family's score is the mean of the player's best Normal scores over its games they have played (two at least),
 * against the UK median from the server's hourly snapshot (shown only with 20 or more players behind it). You and the
 * median differ by shape (filled shape against dashed line; bar against tick), never by colour alone. Bars sort by
 * score, best first. Nothing until the server's progress answers, or while no family on either side has a score (Get
 * started covers a new player).
 */
import { useMemo, useState, type ReactNode } from "react";

import { homeShelves, shelfSide } from "@/components/games/gameMeta";
import { SectionHeader, Segmented } from "@/design/components";
import { useLayoutMode, type LayoutMode } from "@/lib/layoutMode";
import type { PracticeProgressView } from "@/lib/practice/progress";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import {
  BRAIN_MAX,
  BRAIN_MEDIAN_MIN_PLAYERS,
  BRAIN_MIN_GAMES,
  brainRowText,
  brainRows,
  firstProfileSide,
  hasBrainProfile,
  PROFILE_SIDE_ORDER,
  PROFILE_SIDES,
  sortForBars,
  type BrainRow,
  type ProfileSide,
} from "@/lib/you/brainProfile";
import { rememberedProfileSide, rememberProfileSide } from "@/lib/you/profileSide";
import { useBrainMedians } from "@/lib/you/useBrainMedians";

import { BrainRadar } from "./BrainRadar";

export function BrainProfile() {
  const progress = usePracticeProgress();
  const medians = useBrainMedians();
  const layout = useLayoutMode();
  const [chosen, setChosen] = useState<ProfileSide | null>(() => rememberedProfileSide());
  if (!progress) return null;
  return (
    <BrainProfileView
      progress={progress}
      medians={medians}
      layout={layout}
      chosen={chosen}
      onChoose={(side) => {
        setChosen(side);
        rememberProfileSide(side);
      }}
    />
  );
}

/** The rows of both profiles: each side's families in the Games page's order. */
export function profileRows(progress: PracticeProgressView, medians: Record<string, number>): Record<ProfileSide, BrainRow[]> {
  const shelves = homeShelves();
  return {
    puzzles: brainRows(shelves.filter((s) => shelfSide(s.id) === "puzzles"), progress, medians),
    arcade: brainRows(shelves.filter((s) => shelfSide(s.id) === "arcade"), progress, medians),
  };
}

/** The profiles themselves (brain-profile-check draws them): one switched panel, or both on a computer. */
export function BrainProfileView({
  progress,
  medians,
  layout,
  chosen,
  onChoose,
}: {
  progress: PracticeProgressView;
  medians: Record<string, number>;
  layout: LayoutMode;
  chosen: ProfileSide | null;
  onChoose: (side: ProfileSide) => void;
}) {
  const bySide = useMemo(() => profileRows(progress, medians), [progress, medians]);
  if (!hasBrainProfile(bySide.puzzles) && !hasBrainProfile(bySide.arcade)) return null;
  if (layout === "desktop")
    return (
      <div className="yu-profiles" data-profiles="both">
        {PROFILE_SIDE_ORDER.map((side) => (
          <ProfileSection key={side} side={side} rows={bySide[side]} />
        ))}
      </div>
    );
  const side = firstProfileSide(chosen, bySide);
  const switcher = (
    <Segmented
      radio
      label="Profile"
      className="yu-profile-switch"
      value={side}
      onChange={onChoose}
      options={PROFILE_SIDE_ORDER.map((s) => ({ value: s, label: PROFILE_SIDES[s].switchLabel, data: { "data-profile-option": s } }))}
    />
  );
  return (
    <div className="yu-profiles" data-profiles="switch">
      <ProfileSection side={side} rows={bySide[side]} switcher={switcher} />
    </div>
  );
}

function ProfileSection({ side, rows, switcher }: { side: ProfileSide; rows: readonly BrainRow[]; switcher?: ReactNode }) {
  const { title } = PROFILE_SIDES[side];
  const withMedian = rows.some((row) => row.median !== null);
  const scored = hasBrainProfile(rows);
  const key = !scored
    ? `Play ${BRAIN_MIN_GAMES} games in a family to start your ${title.toLowerCase()}.`
    : withMedian
      ? "Shape: you. Dashed: the UK median."
      : `Shape: you. The UK median shows once ${BRAIN_MEDIAN_MIN_PLAYERS} players have played a family.`;
  return (
    <section aria-label={title} className="pf-section yu-brain" data-brain-profile={side}>
      <SectionHeader title={title} right={withMedian ? <span className="yu-brain-cap">You and the UK median</span> : undefined} />
      {switcher}
      <div className="jz-panel yu-brain-panel">
        <div className="yu-brain-radar">
          <BrainRadar rows={rows} title={title} />
          <p className="yu-brain-key" data-wrap-ok>
            {key}
          </p>
        </div>
        <BrainBars rows={sortForBars(rows)} title={title} />
      </div>
    </section>
  );
}

function BrainBars({ rows, title }: { rows: readonly BrainRow[]; title: string }) {
  return (
    <ul className="yu-brain-bars" aria-label={`${title}: your score by family`}>
      {rows.map((row) => (
        <li
          key={row.id}
          className="yu-brain-row"
          data-cat={row.id}
          data-brain-row={row.id}
          data-brain-score={row.score ?? undefined}
          data-brain-median={row.median ?? undefined}
          aria-label={brainRowText(row)}
        >
          <span className="yu-brain-label" aria-hidden>
            <i className="yu-brain-diamond" />
            {row.label}
          </span>
          {row.score === null ? (
            <span className="yu-brain-empty" aria-hidden>
              Play {BRAIN_MIN_GAMES} to show
            </span>
          ) : (
            <>
              <span className="yu-brain-track" aria-hidden>
                <i className="yu-brain-fill" style={{ width: `${(100 * row.score) / BRAIN_MAX}%` }} />
                {row.median === null ? null : <span className="yu-brain-tick" style={{ left: `${(100 * row.median) / BRAIN_MAX}%` }} />}
              </span>
              <b className="yu-brain-value" aria-hidden>
                {row.score}
              </b>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

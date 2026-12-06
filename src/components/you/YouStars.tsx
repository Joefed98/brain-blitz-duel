/**
 * You's Stars by game (stage 10 PR 10.5; the gallery's You band and Joe's answer to its question: the families you've
 * started, one at a time on a chip row): each of the family's games as its tile art (no name in the art below 100 px),
 * its name, its three stars (Easy, Normal, Hard at 175+) and Expert's crown; a row opens the game's page. The total
 * ("74 of 249") opens Games. From the server's practice progress only; nothing before it answers or with no game started.
 */
import { useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { goToTab } from "@/components/app/AppTabBar";
import { Chip, Icon, LevelCrown, SectionHeader, Stars } from "@/design/components";
import { PUZZLE_REGISTRY } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { gamePageLink } from "@/lib/nav/gamePage";
import type { PracticeProgressView } from "@/lib/practice/progress";
import { STAR_TOTAL_MAX } from "@/lib/practice/progressRules";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { firstFamily, gameStars, startedFamilies } from "@/lib/you/you";

export function YouStars() {
  const router = useRouter();
  const progress = usePracticeProgress();
  const [chosen, setChosen] = useState<string | null>(null);
  if (!progress) return null;
  return (
    <YouStarsView
      progress={progress}
      chosen={chosen}
      onChoose={setChosen}
      onOpenGames={() => goToTab(router, "profile", "practice")}
      onOpenGame={(type) => void router.navigate({ ...gamePageLink(type), state: { fromPlayTab: true } as never } as never)}
    />
  );
}

/** The section itself, from the server's progress and the chosen family (you-page-check draws it). */
export function YouStarsView({
  progress,
  chosen,
  onChoose,
  onOpenGames,
  onOpenGame,
}: {
  progress: PracticeProgressView;
  chosen: string | null;
  onChoose: (family: string) => void;
  onOpenGames: () => void;
  onOpenGame: (type: PuzzleType) => void;
}) {
  const families = useMemo(() => startedFamilies(progress), [progress]);
  if (families.length === 0) return null;
  const family = families.find((f) => f.id === chosen) ?? families.find((f) => f.id === firstFamily(families))!;
  const total = `${progress.stars} of ${STAR_TOTAL_MAX}`;
  return (
    <section aria-label="Stars by game" className="pf-section yu-stars" data-you-stars={family.id}>
      <SectionHeader
        title="Stars by game"
        right={
          <button type="button" className="pf-see press" onClick={onOpenGames} data-you-stars-open aria-label={`Stars, ${total}. Open Games`}>
            {total}
            <Icon name="chevron-right" size={18} />
          </button>
        }
      />
      {/* One chip a started family, even when there is one: the chip names the family the list holds. */}
      <div className="yu-chips" role="radiogroup" aria-label="Family" data-scroll-x>
        {families.map((f) => (
          <Chip key={f.id} role="radio" selected={f.id === family.id} cat={f.id} onClick={() => onChoose(f.id)} data-you-family={f.id}>
            {f.label}
          </Chip>
        ))}
      </div>
      <ul className="jz-panel yu-star-list">
        {family.games.map((type) => {
          const g = gameStars(progress, type);
          return (
            <li key={type}>
              <button
                type="button"
                className="jz-row press yu-star-row"
                data-you-star-game={type}
                data-started={g.started ? "" : undefined}
                onClick={() => onOpenGame(type)}
              >
                <GameIcon type={type} size={44} />
                <span className="jz-row-text">
                  <span className="jz-row-title" data-wrap-ok>
                    {PUZZLE_REGISTRY[type].name}
                  </span>
                </span>
                <span className="yu-star-marks">
                  <Stars levels={g.levels} size="m" />
                  <span role="img" aria-label={g.crown ? "Expert crown" : "No Expert crown yet"} data-you-crown={g.crown ? "on" : "off"}>
                    <LevelCrown on={g.crown} size={18} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

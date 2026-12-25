/**
 * You's Badges (stage 10 PR 10.5; the gallery's You band): earned badges first, four across, at most two rows, the last
 * row filled with the badges nearest to being earned (dimmed, locked); the count ("5 of 54") opens the collection
 * (/badges). Accounts only, from the server's badges answer; nothing for a guest or before the answer, or with no badge
 * earned (Get started covers a new player).
 */
import { useRouter } from "@tanstack/react-router";

import { Icon, SectionHeader } from "@/design/components";
import { useMyBadges } from "@/lib/badges/badgesApi";
import { useShownBadges } from "@/components/badges/shownBadges";
import { BADGE_BY_SLUG, badgeArtUrl, type BadgeDef } from "@/lib/badges/catalogue";
import type { EarnedBadge } from "@/lib/badges/types";
import { badgeCountLine, shownBadges } from "@/lib/you/you";

const NONE: readonly EarnedBadge[] = [];

export function YouBadges() {
  const router = useRouter();
  const { live, badges } = useMyBadges();
  const all = useShownBadges(badges?.account ? badges.earned : NONE);
  if (!live || !badges?.account) return null;
  const open = () => void router.navigate({ to: "/badges", state: { fromPlayTab: true } as never } as never);
  return <YouBadgesView earned={badges.earned} progress={badges.progress} all={all} onOpen={open} />;
}

/** The section itself, from the server's answer (you-page-check draws it). */
export function YouBadgesView({
  earned,
  progress,
  all,
  onOpen,
}: {
  earned: readonly EarnedBadge[];
  progress: Readonly<Record<string, number>>;
  /** The badges this player is shown (all 54 when left out). */
  all?: readonly BadgeDef[];
  onOpen: () => void;
}) {
  const shown = shownBadges(earned, progress, all);
  if (shown.length === 0) return null;
  const count = badgeCountLine(earned, all);
  return (
    <section aria-label="Badges" className="pf-section yu-badges" data-you-badges={shown.filter((b) => b.earned).length}>
      <SectionHeader
        title="Badges"
        right={
          <button type="button" className="pf-see press" onClick={onOpen} data-you-badges-open aria-label={`Badges, ${count}. See all`}>
            {count}
            <Icon name="chevron-right" size={18} />
          </button>
        }
      />
      <ul className="yu-badge-grid jz-panel">
        {shown.map((b) => (
          <li key={b.slug} className="yu-badge" data-you-badge={b.slug} data-locked={b.earned ? undefined : ""}>
            <img src={badgeArtUrl(b.slug)} alt="" width={52} height={52} draggable={false} />
            <span className="yu-badge-name" data-wrap-ok>
              {BADGE_BY_SLUG.get(b.slug)?.name}
            </span>
            {b.earned ? null : <span className="sr-only">, not earned yet</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

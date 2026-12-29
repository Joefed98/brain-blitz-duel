/**
 * The Badges page's collection (/badges since the Profile session, phase 2 step 3, 14 Nov 2026; was on Profile). Profile's badge collection (wave 2, train C, session C2): the badges in their six groups, earned ones lit with
 * their rarity (and the Founding Player's number), locked ones dimmed with their rule and, for a counted badge the
 * server checks, progress ("4 of 7 days"). A badge nobody could earn today is
 * left out until it can be (shownBadges.ts, Joe, 25 Dec 2026).
 * Accounts only, once the server has answered (a guest has no badges; nothing is drawn until there is data).
 */
import { FitText } from "@/components/app/FitText";
import {
  BADGE_GROUP_LABEL,
  BADGE_GROUPS,
  BADGE_RARITY_LABEL,
  badgeArtUrl,
  badgeHowLine,
  badgeProgressLine,
} from "@/lib/badges/catalogue";
import { useShownBadges } from "./shownBadges";
import { useMyBadges } from "@/lib/badges/badgesApi";
import { SectionHeader } from "@/design/components";

const NONE: readonly { slug: string }[] = [];

export function BadgeCollection() {
  const { live, badges } = useMyBadges();
  const all = useShownBadges(badges?.account ? badges.earned : NONE);
  if (!live || !badges?.account) return null;
  const earned = new Map(badges.earned.map((b) => [b.slug, b]));
  return (
    <section aria-label="All badges" data-profile-badges className="pf-section bd-collection">
      <SectionHeader
        title="All badges"
        right={
          <>
            <span className="jz-meta-line" data-badge-count>
              {all.filter((b) => earned.has(b.slug)).length} of {all.length}
            </span>
          </>
        }
      />
      {BADGE_GROUPS.filter((group) => all.some((b) => b.group === group)).map((group) => (
        <div key={group} className="bd-group" data-badge-group={group}>
          <h3 className="bd-group-title">
            <FitText>{BADGE_GROUP_LABEL[group]}</FitText>
            <span className="bd-group-count">
              {all.filter((b) => b.group === group && earned.has(b.slug)).length} of {all.filter((b) => b.group === group).length}
            </span>
          </h3>
          <ul className="bd-grid">
            {all.filter((b) => b.group === group).map((b) => {
              const mine = earned.get(b.slug);
              return (
                <li key={b.slug} className="bd-tile" data-badge={b.slug} data-locked={mine ? undefined : ""} data-status={b.status}>
                  <img src={badgeArtUrl(b.slug)} alt="" width={56} height={56} draggable={false} />
                  <FitText className="bd-name">{b.name}</FitText>
                  <span className="bd-rarity">{BADGE_RARITY_LABEL[b.rarity]}</span>
                  <span className="bd-how" data-badge-how>
                    {mine ? (mine.number !== null ? `Earned · #${String(mine.number).padStart(4, "0")}` : "Earned") : badgeHowLine(b)}
                  </span>
                  {!mine && badgeProgressLine(b, badges.progress[b.slug]) ? (
                    <span className="bd-progress" data-badge-progress>
                      {badgeProgressLine(b, badges.progress[b.slug])}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

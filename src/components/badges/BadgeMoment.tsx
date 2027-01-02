import { FitText } from "@/components/app/FitText";
import { useAppMoment } from "@/components/fx/useMomentEnter";
/**
 * The badge-earned moment (wave 2, train C, session C2): a small toast with the badge, its name and, for a
 * Legendary, its 250 coins. Drawn only by PhoneShell on the tab pages (Play, Practice, Tournaments, Shop, Profile),
 * like "Save your progress", so it never covers a round, its intro or reveal, or any result, podium, standings or
 * share screen. Shows one badge at a time for 4 s (a tap closes it sooner), then marks it shown; still under reduced
 * motion (no animation at all). Accounts only; nothing is drawn while there is nothing new.
 */
import { useEffect, useState } from "react";

import { Toast } from "@/design/components";
import { BADGE_BY_SLUG, badgeArtUrl } from "@/lib/badges/catalogue";
import { markBadgesShown, useMyBadges } from "@/lib/badges/badgesApi";

export const BADGE_MOMENT_MS = 4000;

/** How long the badge now showing has been on screen, kept across the tab pages (each draws its own toast). */
let seen: { slug: string; ms: number } | null = null;

export function BadgeMoment() {
  const { live, badges } = useMyBadges();
  const next = live && badges?.account ? badges.unseen.find((slug) => BADGE_BY_SLUG.has(slug)) ?? null : null;
  const [up, setUp] = useState<string | null>(null);
  // 2 Jan 2027 (the fault hunt): a player who moved on inside the 4 s met the same badge again, whole, on every tab page. The
  // next page carries on from where it was, without its entrance or its sound.
  const [carriedOn, setCarriedOn] = useState(false);

  useEffect(() => {
    if (!next || up) return;
    setCarriedOn(seen?.slug === next);
    setUp(next);
  }, [next, up]);

  useEffect(() => {
    if (!up) return;
    const before = seen?.slug === up ? seen.ms : 0;
    const from = performance.now();
    const t = window.setTimeout(() => close(up), Math.max(0, BADGE_MOMENT_MS - before));
    return () => {
      window.clearTimeout(t);
      seen = { slug: up, ms: before + performance.now() - from };
    };
  }, [up]);

  const close = (slug: string) => {
    setUp(null);
    void markBadgesShown([slug]);
  };

  // Only a badge that is new on the screen has its moment.
  const shown = carriedOn ? null : up;
  // The badge's moment (15 Nov 2026, the effects pass): the kit's new-best drop and its card sound.
  useAppMoment("newBest", "[data-badge-moment]", shown);
  const def = up ? BADGE_BY_SLUG.get(up) : undefined;
  if (!def) return null;
  return (
    <Toast as="button" tone="live" className="bd-moment" data-badge-moment={def.slug} onClick={() => close(def.slug)}>
      <img src={badgeArtUrl(def.slug)} alt="" width={40} height={40} draggable={false} />
      <span className="bd-moment-text">
        <span className="bd-moment-kicker">{def.coins ? `Badge earned · +${def.coins} coins` : "Badge earned"}</span>
        <FitText className="bd-moment-name">{def.name}</FitText>
      </span>
    </Toast>
  );
}

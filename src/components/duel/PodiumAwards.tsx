import { FitText } from "@/components/app/FitText";
import { useEffect, useRef } from "react";

import { awardRender } from "@/design/art/trophyArt";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { soundCue } from "@/lib/fx/soundCues";
import { prefersReducedMotion } from "@/lib/motion";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { PodiumAward } from "@/lib/duel/podiumAwards";

import { RoomMiniCard } from "./RoomPlayer";
import { FitName } from "@/design/identity/card/FitName";

/** The first card appears once the podium totals have counted up (Podium's COUNT_UP_MS). */
const FIRST_MS = 1300;
const STAGGER_MS = 220;

/**
 * The final screen's awards (podiumAwards.ts): a title, the player's badge and name, and one line
 * saying why. Cards rise in one after another with the `room.award` cue on the first; with reduced
 * motion or reduced effects they show in place, silently.
 */
export function PodiumAwards({
  awards,
  looks,
  names,
  mySlot,
}: {
  awards: PodiumAward[];
  looks: PlayerLooks;
  names: ReadonlyMap<number, string>;
  mySlot: number;
}) {
  const cued = useRef(false);
  const calm = useRef<boolean | null>(null);
  if (calm.current === null) calm.current = prefersReducedMotion() || arcadeReducedEffects();

  useEffect(() => {
    if (cued.current || !awards.length || calm.current) return;
    cued.current = true;
    const timer = window.setTimeout(() => soundCue("room.award"), FIRST_MS);
    return () => window.clearTimeout(timer);
  }, [awards.length]);

  if (!awards.length) return null;
  return (
    <section data-podium-awards aria-label="Awards" className="flex flex-col gap-1.5">
      <p className="jz-kicker text-center text-primary">Awards</p>
      <ul className="grid grid-cols-2 gap-1.5">
        {awards.map((award, index) => {
          const name = names.get(award.slot) ?? "Player";
          const art = awardRender(award.id);
          return (
            <li
              key={award.id}
              data-award={award.id}
              data-tint={award.slot === mySlot ? "me" : undefined}
              className={`jz-card flex min-w-0 flex-col gap-1 rounded-xl border px-2.5 py-2 ${
                award.slot === mySlot ? "border-primary/70 bg-primary/10" : "border-border bg-card"
              } ${awards.length % 2 === 1 && index === awards.length - 1 ? "col-span-2" : ""} ${
                calm.current ? "" : "podium-award-in"
              }`}
              style={calm.current ? undefined : { animationDelay: `${FIRST_MS + index * STAGGER_MS}ms` }}
            >
              <span className="flex min-w-0 items-center gap-2">
                {/* S5 PR C: the award's medallion (a Blender render, Joe's picks of 29 Nov 2026), where there is one. */}
                {art && <img src={art} alt="" aria-hidden="true" width={36} height={36} decoding="async" draggable={false} data-award-art="" className="shrink-0" />}
                <span className="min-w-0 flex-1 text-left">
                  <FitText className="font-display jz-text-caption font-bold uppercase tracking-wide text-primary">
                    {award.title}
                  </FitText>
                  {/* One identity everywhere (13 Nov 2026): the player's mini card (a guest's colour and initial). */}
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="shrink-0">
                      <RoomMiniCard slot={award.slot} look={looks.get(award.slot)} name={name} size={art ? 22 : 28} />
                    </span>
                    <FitName text={name} min={12} className="jz-name block min-w-0 flex-1 jz-text-label text-foreground" />
                  </span>
                </span>
              </span>
              <span className="podium-award-line text-left text-foreground/75">{award.line}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

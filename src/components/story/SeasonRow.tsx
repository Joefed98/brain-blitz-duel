/** Seasons inside other pages (30 Dec 2026; docs/rated/story.md): the career page's cabinet and the match report's row. */
import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { SectionHeader } from "@/design/components";
import { nameplateName } from "@/design/identity/nameplate";
import { leftText, seasonGoals, seasonTarget, type SeasonFinish, type SeasonNow } from "@/lib/rated/story";

import { DivisionLights, Emb } from "./StoryParts";

type Shown = { key: string; tier: SeasonFinish["tier"]; label: string; line: string; under: string; open: () => void };
export function shownSeasons(season: SeasonNow | null, finishes: readonly SeasonFinish[], onNow: () => void, onFinish: (f: SeasonFinish) => void): Shown[] {
  const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;
  return [
    ...(season?.tier ? [{ key: "now", tier: season.tier.tier, label: season.tier.label, line: `${season.name}, now`, under: wins(season.won), open: onNow }] : []),
    ...finishes.map((f) => ({ key: `${f.id}-${f.startMs}`, tier: f.tier, label: f.label, line: f.name, under: wins(f.won), open: () => onFinish(f) })),
  ];
}
export function Cabinet({ seasons }: { seasons: readonly Shown[] }) {
  return (
    <ul className="sy-cab jz-lit" data-story-cabinet={seasons.length}>
      {seasons.map((s) => (
        <li key={s.key} className="sy-tint" data-tier={s.tier}>
          <button type="button" className="sy-pressable press" onClick={s.open}>
            <Emb tier={s.tier} size={84} />
            <DivisionLights label={s.label} size={11} />
            <b>{s.label}</b>
            <FitText as="small">{s.line}</FitText>
            <small>{s.under}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}
export interface CabinetProps {
  season: SeasonNow | null;
  finishes: readonly SeasonFinish[];
  onNow: () => void;
  onFinish: (f: SeasonFinish) => void;
}
/** The career page's Seasons: this one and the last two. */
export function SeasonsSection({ onAll, ...p }: CabinetProps & { onAll: () => void }) {
  const all = shownSeasons(p.season, p.finishes, p.onNow, p.onFinish);
  if (!all.length) return null;
  return (
    <section aria-label="Seasons" className="cr-section" data-story-section="seasons">
      <SectionHeader title="Seasons" right={all.length > 1 ? <MoreLink onClick={onAll} data-story-more="seasons">{`All ${all.length}`}</MoreLink> : null} />
      <Cabinet seasons={all.slice(0, 3)} />
    </section>
  );
}
/** The report's row under the rating: the season's days left and its nearest target. */
export function SeasonRow({ season, nowMs }: { season: SeasonNow; nowMs: number }) {
  const left = leftText(season, nowMs);
  const target = seasonTarget(seasonGoals(season, nameplateName), true);
  return (
    <div className="sy-season-row" data-story-season-row>
      <span>{left ? `${season.name}, ${left.toLowerCase()}` : season.name}</span>
      {target ? <span>{target}</span> : null}
    </div>
  );
}

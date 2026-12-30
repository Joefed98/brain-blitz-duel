/** Best moment inside other pages (30 Dec 2026; docs/rated/story.md): the match report's panel and the career page's shelf. */
import { MoreLink } from "@/components/app/MoreLink";
import { Button, SectionHeader } from "@/design/components";
import { gameName, momentLine, momentReportLine, momentTitle, type Moment } from "@/lib/rated/story";

import { MomentPicture, PlayMark } from "./MomentArt";

/** The match report's panel. */
export function ReportMoment({ moment: m, onOpen }: { moment: Moment; onOpen: (id: string) => void }) {
  return (
    <section className="sy-replay" aria-label="Best moment" data-story-replay={m.id}>
      <MomentPicture type={m.type} />
      <button type="button" className="sy-replay-open" onClick={() => onOpen(m.id)} aria-label={`Best moment: ${momentReportLine(m)}. ${m.clip ? "Play it" : "Open it"}`}>
        {m.clip ? <PlayMark size={54} /> : null}
      </button>
      <div className="sy-replay-text">
        <div>
          <small>Best moment</small>
          <h2 data-wrap-ok="">{momentTitle(m)}</h2>
          <p>{momentLine(m)}</p>
        </div>
        <Button variant="secondary" size={44} onClick={() => onOpen(m.id)} data-story-replay-share>
          Share
        </Button>
      </div>
    </section>
  );
}

/** The career page's shelf: saved first, then the newest. */
export function MomentsSection({ moments, onOpen, onAll }: { moments: readonly Moment[]; onOpen: (id: string) => void; onAll: () => void }) {
  if (!moments.length) return null;
  const shelf = [...moments].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 3);
  return (
    <section aria-label="Moments" className="cr-section" data-story-section="moments">
      <SectionHeader title="Moments" right={<MoreLink onClick={onAll} data-story-more="moments">{`All ${moments.length}`}</MoreLink>} />
      <ul className="sy-shelf">
        {shelf.map((m) => (
          <li key={m.id}>
            <button type="button" className="press" onClick={() => onOpen(m.id)} data-story-moment={m.id}>
              <span className="sy-shelf-art">
                <MomentPicture type={m.type} />
                {m.clip ? <PlayMark size={22} /> : null}
              </span>
              <b data-wrap-ok="">{momentTitle(m)}</b>
              <small>{gameName(m.type)}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

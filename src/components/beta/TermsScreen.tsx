import { useState } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { betaValue } from "@/lib/beta/betaValues";
import { agreeToTerms, termsAgreement } from "@/lib/beta/terms";
import { APP_NAME } from "@/lib/brand";
import { unlockAudio } from "@/lib/sound";
import { Button, Icon } from "@/design/components";

/** "22 Oct 2026" in UK time. */
function agreedDay(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Europe/London",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="tm-section">
      <h2 className="tm-section-title">{title}</h2>
      <div className="tm-section-body">{children}</div>
    </section>
  );
}

/** Who runs the beta: the operator the terms name ("Joulz ('we', 'us')"). */
const OPERATOR = "Joulz";

/**
 * The beta terms in plain English (/terms; shown once before a device's first room, daily or
 * challenge). Not legal advice: Joe's adviser reviews the wording before the beta. The contact line
 * shows only once CONTACT_EMAIL (src/config/betaConfig.ts) is set.
 */
export function TermsContent() {
  const contact = betaValue("CONTACT_EMAIL");
  return (
    <div data-terms-content className="tm-content">
      <Section title="An early-access beta">
        <p>
          {`${OPERATOR} (“we”, “us”) runs this early-access beta of ${APP_NAME}. It’s free to play. Games, scores and features may change, break or be reset while we test.`}
        </p>
      </Section>
      <Section title="For ages 18 and over">
        <p>You must be 18 or over to play the beta.</p>
      </Section>
      <Section title="Our games stay ours">
        <p>
          {`The games, puzzles, art, sounds and code belong to ${OPERATOR}. Please don’t copy, reverse engineer, scrape or redistribute them.`}
        </p>
      </Section>
      <Section title="What other players see">
        <p>
          Your nickname and scores appear on leaderboards, and on the result cards players choose to
          share.
        </p>
      </Section>
      <Section title="What we record, and why">
        <p>
          A device ID, the nicknames you use, your scores and play events, chat messages you send in
          a room, and crash reports. We use them to run the game and make it better.
        </p>
      </Section>
      <Section title="Deleting your data">
        <p>Ask us and we’ll delete your data.</p>
        {contact ? (
          <p data-terms-contact>
            Contact:{" "}
            <a
              href={`mailto:${contact}`}
              className="tm-link"
            >
              {contact}
            </a>
          </p>
        ) : null}
      </Section>
    </div>
  );
}

/**
 * The terms as a screen. Not yet agreed: I AGREE at the bottom (kept on the device with its date and
 * recorded with the beta events), then `onAgree`. Agreed: the date, and Back when given.
 */
/**
 * The short form (P3, 22 Nov 2026; plan decision 9: about 60 words in three lines and a link to the full text). The
 * wording is Joe's adviser's call, so it stays null until Joe supplies it; while null the screen shows the full terms
 * as before. Set, the screen shows these lines and "Read the full terms", which opens the full text in place.
 */
export const TERMS_SUMMARY: readonly string[] | null = null;

export function TermsScreen({
  onAgree,
  onBack,
  onDecline,
}: {
  onAgree?: () => void;
  onBack?: () => void;
  /** "Not now" (journeys B3): a way out that keeps the player where they were; shown only when given. */
  onDecline?: () => void;
}) {
  const [agreement, setAgreement] = useState(() => termsAgreement());
  const [full, setFull] = useState(TERMS_SUMMARY === null);
  return (
    // The style guide's look (the Settings session, 14 Nov 2026): Back and the title, the sections in one panel, the
    // action pinned at the bottom; a centred column on tablets and computers (polish-layout/settings.css).
    <PhoneShell skin="profile" bare>
      <div data-terms className="tm-page">
        <header className="st-head">
          {onBack ? (
            <Button variant="icon" aria-label="Back" onClick={onBack} className="-ml-2.5">
              <Icon name="back" size={22} />
            </Button>
          ) : null}
          <div className="min-w-0">
            <h1 className="st-title">Beta terms</h1>
          </div>
        </header>
        <p className="tm-lede">Before you play: the short version, in plain English.</p>
        {full ? (
          <TermsContent />
        ) : (
          <div data-terms-summary className="tm-content">
            <ul className="tm-summary">
              {(TERMS_SUMMARY ?? []).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <Button variant="quiet" size={48} onClick={() => setFull(true)} data-terms-full>
              Read the full terms
            </Button>
          </div>
        )}
        <div data-terms-actions className="tm-actions">
          {agreement ? (
            <>
              <p data-terms-agreed className="tm-agreed">
                You agreed on {agreedDay(agreement.agreedAt)}
              </p>
              {onBack ? (
                <Button variant="secondary" size={52} block onClick={onBack}>
                  Back
                </Button>
              ) : null}
            </>
          ) : (
            <Button
              variant="gold"
              size={52}
              block
              data-terms-agree
              onClick={() => {
                unlockAudio();
                setAgreement(agreeToTerms());
                onAgree?.();
              }}
            >
              I agree
            </Button>
          )}
          {!agreement && onDecline ? (
            <Button variant="secondary" size={50} block data-terms-decline onClick={onDecline}>
              Not now
            </Button>
          ) : null}
        </div>
      </div>
    </PhoneShell>
  );
}

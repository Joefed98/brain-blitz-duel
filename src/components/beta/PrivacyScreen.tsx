/**
 * The privacy page (/privacy, 27 Dec 2026), in plain English and taken from what the code does: what is collected, who sees
 * it, how long it is kept and how deletion works. A DRAFT for Joe's adviser, and it says so at the top; not legal advice.
 * A change to what is stored, shown, kept or deleted changes the matching line here (the source of each is in
 * docs/privacy-draft.md, and scripts/stranger-fixes-check.ts holds the periods to the code).
 */
import type { ReactNode } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { Button, Icon } from "@/design/components";
import { betaValue } from "@/lib/beta/betaValues";
import { APP_NAME } from "@/lib/brand";

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="tm-section" data-privacy-part={id}>
      <h2 className="tm-section-title">{title}</h2>
      <div className="tm-section-body tm-section-long">{children}</div>
    </section>
  );
}

/** The periods the page states, each held to the code by stranger-fixes-check. */
export const PRIVACY_PERIODS = {
  chat: "90 days",
  reports: "2 years",
  analytics: "13 months",
  idleGuest: "13 months",
  deletion: "30 days",
  networkHash: "2 days",
} as const;

export function PrivacyContent() {
  const contact = betaValue("CONTACT_EMAIL");
  const mail = contact ? (
    <a href={`mailto:${contact}`} className="tm-link">
      {contact}
    </a>
  ) : null;
  const P = PRIVACY_PERIODS;
  return (
    <div data-privacy-content className="tm-content">
      <Part id="who" title="Who we are">
        <p>{`${APP_NAME} (“we”, “us”) runs this early-access beta. It’s for people aged 18 or over.`}</p>
        {mail ? <p>Questions, or want your data deleted? Email {mail}</p> : null}
      </Part>
      <Part id="everyone" title="What we collect from everyone">
        <p>You can play without an account. Your phone is given a random ID, and we keep these with it:</p>
        <ul>
          <li>the nickname and colour you pick, the rooms you join and when</li>
          <li>your answers, moves, scores and times</li>
          <li>chat messages you send in a room</li>
          <li>how you came to a room or challenge, and when you tap Share</li>
          <li>when you agreed to the beta terms</li>
          <li>play counts, such as which game was opened and how long it took</li>
          <li>reports made by you or about you, and any mute or ban</li>
        </ul>
      </Part>
      <Part id="account" title="What an account adds">
        <ul>
          <li>your email address, to sign you in with a code. There’s no password</li>
          <li>your date of birth, to check you’re 18 or over. It’s stored with your account. If you’re refused, no account is made and we don’t keep the date</li>
          <li>your username, player number and card</li>
          <li>your country, first guessed from your phone’s region setting. You can change it or leave it blank</li>
          <li>friends, friend requests, blocks and when you were last online</li>
          <li>ratings, coins, items, badges and settings</li>
        </ul>
      </Part>
      <Part id="network" title="Your internet address">
        <p>{`Our own database keeps a scrambled form of your internet address, to stop floods of requests, for about ${P.networkHash}. If a player is banned, their network’s scrambled address can be kept for up to 7 days.`}</p>
        <p>The companies that run our servers also see your address when your phone connects, and keep their own logs.</p>
      </Part>
      <Part id="see" title="Who can see what">
        <p>
          <b>Anyone in a room with you</b> sees your nickname, colour, scores and typed chat. Anyone with a room’s link can join until the host locks it. A room shown on a TV can be watched by whoever has its TV code.
        </p>
        <p>
          <b>Other players</b> can see your username, card, rating and badges. Leaderboards show your username unless you turn that off in Settings. A country leaderboard shows the players from that country, so being on one shows yours.
        </p>
        <p>
          <b>Anyone with a challenge link</b> sees the nickname and score of the person who made it, and of those who have played it.
        </p>
        <p>
          <b>Friends</b> can also see when you’re online or were last online. You can turn that off.
        </p>
        <p>
          <b>We</b> can read reported messages and the records above to run the game and deal with reports. Other players never see your email address or date of birth.
        </p>
      </Part>
      <Part id="companies" title="Companies that help us run it">
        <ul>
          <li>Supabase holds the database and sign-in, in London</li>
          <li>Cloudflare delivers the app and checks that new players aren’t bots</li>
          <li>Resend sends the sign-in emails</li>
        </ul>
        <p>If you turn on notifications, your phone’s own notification service delivers them. We show no ads and don’t sell your data.</p>
      </Part>
      <Part id="keep" title="How long we keep it">
        <ul>
          <li>{`Room chat: ${P.chat}. A reported message is kept with its report`}</li>
          <li>{`Reports and what was done about them: ${P.reports}`}</li>
          <li>{`Play counts: ${P.analytics}`}</li>
          <li>{`A guest who stops playing: removed after about ${P.idleGuest}`}</li>
          <li>An account: until you delete it</li>
          <li>Rooms, results, answers and challenge scores: no end date is set yet. They stay after a deletion without your name</li>
        </ul>
        <p>These clear-outs run daily, so something may stay a little past its date. Copies in database backups last a while longer.</p>
      </Part>
      <Part id="delete" title="Deleting your account">
        <p>Go to Settings, then Delete account. Your name is hidden from other players and you’re signed out straight away.</p>
        <p>{`For ${P.deletion} you can still change your mind: sign in with the same email, then tap Keep my account. Signing in on its own doesn’t keep it.`}</p>
        <p>
          <b>After that we remove</b> your email, date of birth, country, username, chat, friends, blocks, coins, items, ratings, progress and settings.
        </p>
        <p>
          <b>What stays:</b> the rooms and challenges you played, with your answers and scores, shown as “Deleted player”; play counts that no longer point to you; and reports, for up to {P.reports}. Your old account ID can stay inside stored ranked results.
        </p>
      </Part>
      <Part id="guest" title="If you play as a guest">
        <p>
          There’s no delete button for a guest yet. {mail ? <>Email {mail} with your nickname and a recent room code and we’ll try to find your games. </> : null}
          {`Otherwise they’re removed after about ${P.idleGuest} without playing.`}
        </p>
      </Part>
      <Part id="phone" title="What stays on your phone">
        <p>Your sign-in, nickname, recent games, best scores, settings and saved games for playing offline. Settings has Clear this phone, which removes them from the phone but not from our servers.</p>
      </Part>
    </div>
  );
}

/** The page, opened from its own address or in place over the screen that linked to it (`onBack` closes it). */
export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <PhoneShell skin="profile" bare>
      <div data-privacy className="tm-page">
        <header className="st-head">
          <Button variant="icon" aria-label="Back" onClick={onBack} className="-ml-2.5">
            <Icon name="back" size={22} />
          </Button>
          <div className="min-w-0">
            <h1 className="st-title">Your privacy</h1>
          </div>
        </header>
        <p className="tm-draft" data-privacy-draft>
          Draft for our adviser to check, 27 December 2026. It says what the app does today. It isn’t legal advice, and the wording may change.
        </p>
        <PrivacyContent />
        <div className="tm-actions">
          <Button variant="secondary" size={52} block onClick={onBack}>
            Back
          </Button>
        </div>
      </div>
    </PhoneShell>
  );
}

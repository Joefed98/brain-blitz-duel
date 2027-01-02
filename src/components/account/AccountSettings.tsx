/**
 * Settings → Account (wave 1 sign-up screens): the username (change it, and when the next change is allowed), the
 * email, the country (a picker; set quietly from the phone's region at sign-up), sign out, and delete account (a
 * two-step confirm that says what goes, what stays and the date; within 30 days, signing in and tapping "Keep my
 * account" cancels it, and signing in alone does not). An account waiting to be deleted says so here, with that button.
 * Every rule is the server's (account.functions.ts); the country goes through the phone's RLS write
 * (profileReads.ts updateOwnProfileSettings).
 */
import { FitText } from "@/components/app/FitText";
import { useMemo, useState } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { BoardVisibilitySetting } from "@/components/leaderboards/LeaderboardScreens";
import { Captain } from "@/design/art";
import { Button, Icon, Input, Panel, Row } from "@/design/components";
import type { AccountView } from "@/lib/account/account.server";
import { keepAccount, NOT_KEPT, setAccount, signOutAccount } from "@/lib/account/accountApi";
import { COUNTRY_CODES } from "@/lib/account/country";
import { renameWaitMessage, type RenameAllowance } from "@/lib/account/usernameRules";
import { USERNAME_MAX } from "@/lib/names/username";
import { useCueWhen } from "@/lib/sound/momentCue";

import { AccountHead, FOUNDING_BADGE_URL, NameSuggestions, playerNumberText, UsernameState, useUsernameCheck } from "./AccountParts";
import { dayText } from "./SignUpFlow";

const NOT_SIGNED_OUT = "Couldn’t sign out on this phone. Try again.";
/** The server's own wait (account.server.ts DELETION_GRACE_DAYS), for the date shown before anything is asked for. */
export const DELETION_DAYS = 30;
const deletionDay = () => dayText(new Date(Date.now() + DELETION_DAYS * 86_400_000).toISOString());

function renameLine(rename: RenameAllowance): string {
  if ("nextAt" in rename) return renameWaitMessage(rename.nextAt);
  if (rename.kind === "free") return "You can change it once for free in your first week.";
  return "You can change it now. After that, once every 90 days.";
}

/** Every assigned country, named in British English, A to Z. */
function countryOptions(): [string, string][] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["en-GB"], { type: "region" });
  } catch {
    names = null;
  }
  return [...COUNTRY_CODES]
    .map((code): [string, string] => [code, names?.of(code) ?? code])
    .sort((a, b) => a[1].localeCompare(b[1], "en-GB"));
}

/**
 * The account's own settings as rows (the Settings session, phase 2 step 3, 14 Nov 2026): the player line, the
 * username (with Change and when the next change is allowed), the email, the country, "Show me on leaderboards",
 * then Sign out and Delete account (the two-step confirm). Drawn as Settings' Account section (/settings) and on
 * /account for a signed-in player; every rule is the server's, as before. `onDeleted` takes the purge date once the
 * deletion is requested (the player is signed out at once, so the caller shows the message).
 */
export function AccountSection({
  account,
  onSignedOut,
  onDeleted,
}: {
  account: AccountView & { email: string | null };
  onSignedOut: () => void;
  onDeleted: (purgeAt: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(account.username);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // N108 (Lane D, group 3): an inline error line appearing.
  useCueWhen(error, "moment.ui.error");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [country, setCountry] = useState(account.country ?? "");
  const [countrySaved, setCountrySaved] = useState(false);
  const [confirm, setConfirm] = useState<0 | 1 | 2>(0);
  // It was waiting to be deleted when this opened, and isn't any more.
  const [wasLeaving] = useState(!!account.deletion);
  const kept = wasLeaving && !account.deletion;
  const check = useUsernameCheck(draft, account.username);
  const countries = useMemo(countryOptions, []);

  const saveName = async () => {
    setBusy(true);
    setError(null);
    try {
      const { changeUsernameFn } = await import("@/lib/account/account.functions");
      const res = (await changeUsernameFn({ data: { username: draft.trim() } })) as
        | AccountView
        | { ok: false; message: string; suggestions?: string[] };
      if ("ok" in res) {
        setError(res.message);
        setSuggestions(res.suggestions ?? []);
        return;
      }
      setAccount(res, account.email);
      setEditing(false);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const saveCountry = async (code: string) => {
    setCountry(code);
    setCountrySaved(false);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { updateOwnProfileSettings } = await import("@/lib/data/profileReads");
      const { error: e } = await updateOwnProfileSettings(supabase, account.userId, { country: code || null });
      if (e) setError("Couldn’t save your country. Try again.");
      else {
        setAccount({ ...account, country: code || null }, account.email);
        setCountrySaved(true);
      }
    } catch {
      setError("Couldn’t save your country. Try again.");
    }
  };

  const [leaving, setLeaving] = useState(false);

  const deleteAccount = async () => {
    setBusy(true);
    setError(null);
    try {
      const { requestAccountDeletionFn } = await import("@/lib/account/account.functions");
      const res = (await requestAccountDeletionFn()) as { ok: true; purgeAt: string } | { ok: false; message: string };
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (!(await signOutAccount())) {
        // Booked all the same: the account says so, with the way to keep it.
        setConfirm(0);
        setAccount({ ...account, deletion: { requestedAt: new Date().toISOString(), purgeAt: res.purgeAt } }, account.email);
        return setError(`Your account will be deleted on ${dayText(res.purgeAt)}, but this phone couldn’t sign out. Try Sign out again.`);
      }
      onDeleted(res.purgeAt);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="st-stack" data-account-section>
      {account.deletion ? <DeletionPanel username={account.username} purgeAt={account.deletion.purgeAt} /> : null}
      {kept ? (
        <p className="acct-lede" role="status" data-account-kept>
          Your account won’t be deleted. Nothing was removed.
        </p>
      ) : null}
      <Panel>
        <Row
          data-account-row="player"
          leading={account.founding ? <img src={FOUNDING_BADGE_URL} alt="" aria-hidden="true" width={40} height={40} className="acct-founder" /> : <Icon name="profile" size={24} tone="gold" />}
          title={account.founding ? "Founding Player" : "Player"}
        >
          <span className="acct-number">{playerNumberText(account.playerNumber)}</span>
        </Row>
        {editing ? (
          <div className="jz-row st-edit" data-account-rename>
            <div className="acct-field w-full">
              <label htmlFor="account-rename" className="acct-label">
                <span>New username</span>
                <span />
              </label>
              <div className="acct-input-wrap">
                <Input
                  id="account-rename"
                  aria-label="New username"
                  value={draft}
                  maxLength={USERNAME_MAX}
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => {
                    setError(null);
                    setSuggestions([]);
                    setDraft(e.target.value.replace(/\s/g, ""));
                  }}
                />
                <UsernameState check={draft === account.username ? { state: "idle" } : check} />
              </div>
              {check.state === "refused" ? <p className="acct-error">{check.message}</p> : error ? <p className="acct-error">{error}</p> : null}
              <NameSuggestions names={check.state === "refused" ? check.suggestions : suggestions} onPick={setDraft} />
              <div className="acct-popup-row">
                <Button variant="secondary" size={52} onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button variant="gold" size={52} disabled={busy || check.state !== "ok" || draft === account.username} onClick={() => void saveName()}>
                  Save
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Row data-account-row="username">
            <span className="jz-row-text">
              <FitText className="jz-row-title acct-row-value">{account.username}</FitText>
              <span className="jz-row-sub st-sub-wrap" data-wrap-ok>
                {renameLine(account.rename)}
              </span>
            </span>
            {account.rename.kind !== "wait" ? (
              <Button variant="secondary" size={44} data-account-change-name onClick={() => setEditing(true)}>
                Change
              </Button>
            ) : null}
          </Row>
        )}
        <Row data-account-row="email" title="Email">
          <FitText className="st-value">{account.email ?? "Not set"}</FitText>
        </Row>
        <label htmlFor="account-country" className="jz-row st-select-row" data-account-row="country">
          <span className="jz-row-text">
            <span className="jz-row-title">Country</span>
            <FitText className="jz-row-sub">{countrySaved ? "Saved" : "For country boards"}</FitText>
          </span>
          <select id="account-country" className="st-select" value={country} onChange={(e) => void saveCountry(e.target.value)}>
            <option value="">Not set</option>
            {countries.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </Panel>

      {/* Wave 4 W4a (docs/leaderboards.md): adults shown by default, under-18s hidden by default. */}
      <div data-account-boards>
        <BoardVisibilitySetting key={account.deletion ? "leaving" : "staying"} />
      </div>

      {error && !editing ? <p className="acct-error" role="alert">{error}</p> : null}

      <Panel>
        <Row
          as="button"
          data-account-signout
          title={leaving ? "Signing out" : "Sign out"}
          disabled={leaving}
          onClick={async () => {
            setLeaving(true);
            setError(null);
            const gone = await signOutAccount().catch(() => false);
            setLeaving(false);
            if (gone) onSignedOut();
            else setError(NOT_SIGNED_OUT);
          }}
        />
        {account.deletion ? null : confirm === 0 ? (
          <Row as="button" data-account-delete className="st-danger" title="Delete account" onClick={() => setConfirm(1)} />
        ) : (
          <div className="jz-row st-edit" data-account-delete-confirm={confirm}>
            <div className="acct-field w-full">
              <p className="jz-row-title">{confirm === 1 ? "Delete your account?" : "Are you sure?"}</p>
              <p className="jz-row-sub" data-wrap-ok>
                {confirm === 1
                  ? "You’ll be signed out everywhere and hidden from other players straight away. After 30 days your email, birthday, username, player number, friends, chat, coins, items, ratings and progress are removed for good. Rooms you played keep their scores, under “Deleted player”."
                  : `${account.username} will be deleted on ${deletionDay()}. To keep it, sign in with this email before then and tap Keep my account. Signing in on its own doesn’t stop it.`}
              </p>
              <div className="acct-popup-row">
                <Button variant="secondary" size={52} onClick={() => setConfirm(0)}>
                  Cancel
                </Button>
                <Button
                  variant="secondary"
                  size={52}
                  className="acct-danger"
                  disabled={busy}
                  data-account-delete-next
                  onClick={() => (confirm === 1 ? setConfirm(2) : void deleteAccount())}
                >
                  {confirm === 1 ? "Continue" : "Delete account"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}

/** An account waiting to be deleted: when, and the one button that stops it. */
export function DeletionPanel({ username, purgeAt, gold = true }: { username: string; purgeAt: string; /** Off where the screen has its own gold button. */ gold?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <Panel pad className="acct-field" data-account-deletion>
      <p className="jz-row-title" data-wrap-ok>{`${username} will be deleted on ${dayText(purgeAt)}`}</p>
      <p className="acct-hint">Being signed in doesn’t stop it. Keep it, and nothing is removed.</p>
      {failed ? (
        <p className="acct-error" role="alert">
          {NOT_KEPT}
        </p>
      ) : null}
      <Button
        variant={gold ? "gold" : "secondary"}
        size={52}
        block
        loading={busy}
        data-account-keep
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          setFailed(!(await keepAccount()));
          setBusy(false);
        }}
      >
        Keep my account
      </Button>
    </Panel>
  );
}

/** "Your account will be deleted": shown once the deletion is requested (the player is a guest again). */
export function AccountDeleted({ purgeAt, onBack }: { purgeAt: string; onBack: () => void }) {
  return (
    <PhoneShell bare skin="profile">
      <div className="acct-page" data-account-screen="deleted">
        <AccountHead onBack={onBack} />
        <div className="acct-grow" />
        <div className="acct-centre">
          <Captain pose="ready" size={96} />
          <h1 className="acct-h1" data-wrap-ok>Your account will be deleted</h1>
          <p className="acct-lede">{`It’s removed for good on ${dayText(purgeAt)}. Changed your mind? Before then, sign in with the same email and tap Keep my account. You’re playing as a guest now.`}</p>
        </div>
        <div className="acct-grow" />
        <Button variant="gold" size={60} block onClick={onBack}>
          Back to playing
        </Button>
      </div>
    </PhoneShell>
  );
}

/** /account for a signed-in player: the Account section on its own page (Settings draws the same section). */
export function AccountSettings({ account, onBack, onDeleted }: { account: AccountView & { email: string | null }; onBack: () => void; /** The page keeps the date: this screen goes with the sign-out. */ onDeleted: (purgeAt: string) => void }) {
  return (
    <PhoneShell bare skin="profile">
      <div className="acct-page" data-account-screen="settings">
        <AccountHead quiet={false} title="Account" onBack={onBack} />
        <AccountSection account={account} onSignedOut={() => window.location.replace("/settings")} onDeleted={onDeleted} />
      </div>
    </PhoneShell>
  );
}

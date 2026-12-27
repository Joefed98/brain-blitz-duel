# The stranger fixes (27 Dec 2026)

Codex played Joulz as a stranger from the first tap to day ten (`docs/audit-dec27/ready-for-strangers.md` on `codex/strangers-audit-dec27`). This is what was done about its ten required changes. No stored data was changed and there is no migration.

| Required change | Finding | What happens now | Where |
|---|---|---|---|
| One age rule | 1 | 18 or over: terms, first game, links, sign-up, server | `src/lib/account/age.ts`, `src/lib/beta/terms.ts` |
| A privacy notice | 2, 25 | A draft at `/privacy`, linked from the terms, Settings, the email and birthday steps | `PrivacyScreen.tsx`, `docs/privacy-draft.md` |
| Join or skip at once | 3, 7 | "Join a room" and Skip on the first screen; a dead link leaves the first game owed | `src/lib/firstOpen.ts`, `docs/welcome.md` |
| Guest progress | 4, 12 | Signing in over a guest keeps them; signing out brings them back | `src/lib/account/keptGuest.ts` |
| Forwarded rooms | 5, 16 | "Anyone with the link can join", with Lock; mute, report and block each say what they do | `RoomLobby.tsx`, `src/lib/safety/reports.ts` |
| Honest Home | 6 | "Not finished yet" and Try again until a game has really ended | `src/lib/duel/practiceRecent.ts`, `PlayerBanner.tsx` |
| Returning players | 8 | "No player uses this email" before a new one is made | `SignUpFlow.tsx` |
| Deletion | 9 | What goes, what stays, the date, and Keep my account on every tab page until it is kept | `AccountSettings.tsx`, `DeletionNotice.tsx` |
| Something to play alone | 10, 17, 18 | Compete leads with the Daily; a Ranked search always ends | `StandingPanel.tsx`, `src/lib/rated/searchLoop.ts` |
| Links and terms | 11, 13 | Each kind of link says what it is; the terms act the same everywhere, with Not now | `src/lib/share/linkHead.ts`, `TermsGate.tsx` |

## The guest left behind

Nothing moves between players, as before. What was lost was the way back: a guest is only the sign-in on the phone, and signing in replaced it. `keptGuest.ts` keeps that sign-in, on the phone only, and `devicePerson.ts` puts the guest's records away under their id.

- **By the code:** the guest is read before the sign-in and kept once it has worked.
- **By the email's link:** Supabase reads the link the moment its client is made, so the root keeps the guest first.
- **Signing out:** the guest's records and name come back at once and their sign-in at the next `ensureSession`. If the server can't be reached it says so and tries again later; it never makes a new guest in their place.
- **Clear this phone** drops them.

## The checks

`scripts/stranger-fixes-check.ts` holds the rules; `scripts/screens/stranger-fixes.ts` puts the new screens through theme-check and no-wrap-check. The lines waiting for Joe's yes are in `check-lines.md`.

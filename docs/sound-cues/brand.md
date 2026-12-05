# Sound cues: brand sounds

Lane D, stage 11 (29 Nov 2026). The Joulz sonic logo and its small version, from `src/lib/sound/brand.ts`. The files are
**synthesised placeholders** (`scripts/sound-lane-d/make-brand.ts (deleted 5 Dec 2026, when Joe's picks replaced its files)`: sine waves and a little noise, no samples, no
third-party audio); Joe makes the real ones after the current waves and they go into the same slots (the brief is
[joe-sound-list.md](joe-sound-list.md)). They sit in the `core` group, so the first tap fetches them (about 13 KB in all).

A cold open is silent: phones block sound before the first tap, so the launch logo is heard when sound is already
unlocked (a re-open), as the launch screen's charge sound is. Mute, the sound-effects volume and the demo hush apply as to
any effect; a slot not decoded yet stays silent.

| Cue | Trigger | Length |
|---|---|---|
| `brand.logo` | The launch screen, 650 ms in as the bolt finishes charging (`LaunchSplash`, sound unlocked only); and a new account's "You’re in" screen (`SignUpFlow`, once as it appears). | 1.1 s |
| `brand.chime` | Signing back in: the "Signed in" screen (`SignUpFlow`, once as it appears). | 0.4 s |

Where they fire: `src/components/nav/LaunchSplash.tsx` and `src/components/account/SignUpFlow.tsx` (each a few lines, calling
`playBrandLogo()` / `playBrandChime()`). Heard on `/dev-design` under Sounds, "Brand sounds".

# Sound cues: UI sounds

Lane D, stage 11 (29 Nov 2026). A very short, quiet sound for a completed tap on app chrome, from `src/lib/sound/uiSounds.ts`
(installed by `installSoundCueBridge`). The files are **synthesised placeholders** (`scripts/sound-lane-d/make-ui.ts (deleted 5 Dec 2026, when Joe's picks replaced its files)`:
sine waves, no samples, no third-party audio); Joe makes the real ones after the current waves and they go into the same
slots (the brief is [joe-sound-list.md](joe-sound-list.md)). They sit in the `core` group, so the first tap fetches them
(about 6.5 KB in all); a tap before they decode is silent.

The rules:

- The targets are the press haptic's (`pressTarget`, `src/lib/pressFeel.ts`): buttons, links, tabs, switches, rows and menu
  items in app and game chrome. Never inside game art or a game's play area, never a disabled control, and only for a
  pointer tap (a click from the keyboard or a script plays nothing).
- **Never doubled.** The sound is decided just after the press has been handled and dropped if any other effect started
  (`effectStartedSince`, `src/lib/sound.ts`): a sheet's open sound, Ready's `lock`, a game's own cue. Anything that has its
  own sound keeps it alone.
- `data-no-ui-sound` on a control or an ancestor opts it out.
- Mute, the sound-effects volume and the demo hush apply as to any effect. Quiet: each file peaks at -6 dBFS and its slot
  plays at 45-55 %.

| Cue | Trigger | Length |
|---|---|---|
| `shared.ui.tap` | A tap on a button, link, tab, chip, segment or row that has no sound of its own. | 0.06 s |
| `shared.ui.on` | A tap that turns a switch (`role="switch"` or `"checkbox"`) on. | 0.11 s |
| `shared.ui.off` | A tap that turns a switch off. | 0.11 s |
| `shared.ui.confirm` | A tap on a gold button (`data-variant="gold"`: Create a room, Ready, Play) that has no sound of its own. | 0.13 s |
| `shared.ui.error` | An error toast appears (`Toast` with `tone="error"`, `src/design/components/Toast.tsx`). | 0.13 s |

Where they fire: `src/lib/sound/uiSounds.ts` (the tap listener, `playUiSound`) and `src/design/components/Toast.tsx` (the
error). Heard on `/dev-design` under Sounds, "UI sounds".

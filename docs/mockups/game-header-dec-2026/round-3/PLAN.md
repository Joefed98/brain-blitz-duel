# Hybrid A · Catalogue rollout assessment

**[Signed direction · Hybrid A with red countdown](../final/README.md)** · [Proposed check replacements](../final/CHECKS.md)

Earlier recommendations below are historical. The animated comparison’s red Option B supersedes the white and gold stills. Settings and check changes remain open.

[Gallery](README.md) · [Verbatim check review](CHECKS.md)

**Use one shared live header for the catalogue.** Keep the existing single timer mount on larger layouts. Standardise the timer presentation there too before retiring the device preference. White digits are the recommended treatment. This document proposes an order of work only.

## Reach and exceptions

At main `546142874`, the catalogue exports **83 active games** across 51 puzzle-category and 32 arcade-category entries. Of the 83, 36 use the arcade clock. None explicitly sets `showTimer` false. Check both the screen type and the clock path. Category alone does not describe all the engine games.

Practice, live rooms and async play already supply a clock to the same `GameLayout` in `PhoneShell.tsx`. Keep their existing eligibility, start time, pause, submission, end and rejoin logic. A missing timer gets the motif alone. Introductions, results, TV and replay controls have separate requirements. Keep the generic 60 px frame rule separate from the live 52 px override.

Desktop and sideways-tablet arena mode deliberately omits the phone header. The timer goes to the side panel, the Cabinet’s left panel or the corner tools when panels are hidden. Keep exactly one mounted timer, one warning sequence and one accessible label in every mode. A second header would cost world space and could duplicate audio.

**Bomb Defusal needs a deliberate exception.** The Attention branch’s case displays the clock itself. `useOwnClock(!!cards)` hides the header timer through `data-own-clock`. Preserve the case as the only visible clock while it owns the display. Keep the motif and reserved geometry, avoid hiding the accessible time, and check that the case exposes the same seconds. The arena panel stays independent. If a ring in every header is mandatory, reconcile the in-world display first to avoid two clocks.

## Retiring Bar, Ring and Chip

Today the local reader checks the non-production override, accepts a valid stored value from `duelz-game-timer:v1`, then falls back to Bar. The hook listens to storage events across tabs and `duelz-game-timer-change` in the current tab. The server snapshot uses the default. This is a device choice, with no account migration.

| Existing state | Consequence of a single design |
| --- | --- |
| Bar or no saved value | The long horizontal cue moves to the left. Players lose the full-width indication. Announce the change and the ten-second number in release notes. |
| Ring | Familiar shape, larger motif, new position and a numeric finish. |
| Chip | The small quiet indicator disappears. Avoid extra motion and respect reduced effects. |
| Invalid, blocked or missing storage | Render the same standard design on server and client without depending on a successful read. |
| Older tab or rollback | Leave the legacy key untouched, including valid preferences. The new renderer ignores it. Older clients can still read and write it without changing the new layout. |

Changing only `DEFAULT_GAME_TIMER` would leave saved Bar and Chip choices in force. For a single design, stop consuming the choice in both placements, retire the Appearance control and its development-only setter together, then remove unused listeners, override and exports only after all consumers and checks are accounted for. Keep the placement context. Avoid silently leaving a setting that no longer changes the screen. If panel work must land later, explicitly scope the remaining preference to the panel until then. Roll back by restoring the old renderer and control together.

## Timing and accessibility

- Keep `timerStep` and the original elapsed clock. Before the threshold the four steps divide the round minus 10 seconds. At 10,000 ms or below, show the ceiling of nonnegative remaining milliseconds divided by 1,000. At 10,001 ms keep the motif. At 9,001 ms still show 10. At 9,000 ms show 9. At 1 ms show 1. At actual expiry show 0 if still mounted. An early finish does not imply zero.
- The ring preserves the fraction of the full round remaining through the colour change. Keep the current smooth arcade and whole-second puzzle paths. Clamp the display to an empty arc at zero, including the round cap. A late join should immediately show the current fraction. No new interval, input delay, grading change, or replay timing change.
- Preserve the single `role="timer"` and its current `N seconds remaining` label. The arcade sampler matches the literal suffix, and SurgePulse observes the label. Hide duplicate decorative SVG and visible digits from accessibility APIs. Avoid a live announcement every second. Keep the warning ticks, 10 and 5 second cues, stop-on-submit, time-up voice and early run-over sound under the existing clock owner.
- Keep the digits steady at full contrast. Respect the app’s reduced-motion choice and the OS preference. Step the arc without pulse, tween or zoom in reduced motion. Preserve low-power puzzle updates. Validate at high text scaling, in light app mode with dark game chrome, and with VoiceOver and TalkBack. Keep the 44 × 44 px menu, its name, focus return, help and sound actions.
- Maintain true progress and rank for each racer. Resolve collisions only for display. Keep tied players in stable ID order, separate overlapping dots, connect exact ties with an equals sign, and clamp the group inside the track before the flag. Announce a shared place when permitted. Hide tie decorations from assistive technology. Filter private racers before measuring groups, including the final and rated or tournament quiet period. Never infer a tie from rounded screen coordinates. Test 2, 6 and 16 racers and both endpoints. Sixteen markers may require a denser treatment than the six-player example.

## Shared file map

All paths in this table are relative to `src/`. They identify owners and things to preserve. No source edits are included.

| Area | Files and responsibility |
| --- | --- |
| Entry points | `routes/practice.tsx`, `routes/duel.$code.tsx`, `components/async/AsyncRun.tsx` supply the existing stage, timer and score. Preserve `lib/duel/catalogue.ts`, `lib/duel/catalogue.data.ts` and the round clocks. |
| Shared frame | `components/duel/PhoneShell.tsx` owns GameLayout, layout choice and providers. `components/duel/GameFrame.tsx` owns FrameScore and puzzle goal helpers. Scope the layout to the live override in `components/frame/header-line.css`. Inspect shared rules in `polish-layout/game-frame.css` and `polish-layout/game-fx.css`. |
| Name and icon | `components/frame/FrameLabel.tsx`, `components/app/FitText.tsx`, `design/components/GameMotif.tsx`, `lib/gameFrame/motif.ts`, `design/game-motifs/motifs.data.ts`, `design/tokens.css`. Extend the allowed motif size to 28 for this slot. Use the existing artwork and family fallback. Preserve full names and the fit floor. |
| Clock | `components/duel/TimerBar.tsx`, `components/frame/timer.css`, `lib/gameFrame/timerColour.ts`, `lib/motion.ts`, `components/fx/SurgePulse.tsx`, `lib/feel/surge.ts`. Render motif or seconds from the same clock and retain the five token boundaries. |
| Settings | `config/gameFrameConfig.ts`, `lib/gameFrame/headerStyle.ts`, `lib/checkOverride.ts`, `components/settings/SettingsPage.tsx`, `design/HeaderStylesShowcase.tsx`, `design/ScoreBugShowcase.tsx`, `routes/dev-design.tsx`. Review stored choice, context, default, labels and demos together. The legacy clock formatter is checked. Rated screens use a separate formatter in `lib/rated/rules.ts`. |
| Score and controls | `components/frame/ScoreBug.tsx`, `components/frame/score-bug.css`, `lib/gameFrame/scoreBug.ts`, `components/rated/RatedFrameScore.tsx`, `components/duel/GameMenu.tsx`, `components/duel/FinishedPings.tsx`. Keep score sources and private states. Remove the header’s Overcharge attribute and glow. Prevent finish pings from hiding the clock or covering controls. |
| Race | `components/frame/HeaderLine.tsx`, `components/frame/RaceStrip.tsx`, `components/frame/race-strip.css`, `components/moments/FinalRoundTag.tsx`, `components/moments/roundStrip.css`, `design/RaceStripShowcase.tsx`. Preserve `lib/gameFrame/raceStrip.ts`, `lib/gameFrame/raceStripFeed.ts`, `lib/live/raceFeed.ts` and `lib/live/finalRound.ts` for rank, feed and privacy. Bypass the header’s hold, hidden state and return glide. |
| Bonus | `lib/feel/overcharge.ts` and `lib/feel/useOvercharge.ts` expose the existing state. `components/fx/ScreenEdge.tsx`, `components/fx/ComboCharge.tsx`, `components/fx/CalloutWord.tsx` and `lib/feel/feel.css` are adjacent effects to coordinate. Keep the optional panel behaviour separate from the phone header. |
| Large layouts | `lib/gameFrame/arena.ts`, `lib/gameFrame/screenMode.ts`, `components/duel/ArenaGamePanel.tsx` and `components/duel/ArenaScreenTools.tsx` own placement and the focus portal. Preserve the panel’s score, menu and standings. |

**Event strip dependency.** I found no shared game-event strip in this base that guarantees a safe slot across all worlds. Identify or add that presentation host in future work before removing the existing message. It must have priority and collision rules for finish notices, combo callouts and HUD content. It should consume the existing state once, outside the header, without changing the arena box. Give the temporary ×2 cue a game-approved clear region and suppress it when occupied or unknown. Neither layer takes taps. Announce the bonus once, with no duplicate from the decorative cue. Coordinates in a still are not a universal safe area.

## Branch dependencies and integration order

[Foundation PR #729](https://github.com/Joefed98/brain-blitz-duel/pull/729) at `f2d73cc27` combines #727’s puzzle frame with #726’s 3D work. The gallery branch is based on `546142874`, before those merges. All six puzzle branch heads below contain #729 by Git ancestry. They are integration targets, not prerequisites for drawing the ring. No individual game renderer needs to own the shared countdown.

| Puzzle branch at review | Integration concern |
| --- | --- |
| `claude/redesign-attention-dec-2026-szfaga` · `23349332c` | Direct overlap in PhoneShell and the shared frame CSS. Reconcile `src/lib/gameFrame/frameTimer.ts`, `src/puzzles/bombDefusal.tsx`, its case display, nullable goal progress and puzzle figures first. |
| `claude/redesign-word-dec-2026` · `daf438871` | Preserve the row-style figure, side figures and caution tone in PuzzleFrame and its CSS. |
| `claude/redesign-logic-dec-2026-k8nkrl` · `59f00ecec` | Keep GameFrame’s revised goal wording and tray placement. |
| `claude/redesign-pattern-dec-2026-wvb5kv` · `a52e20b0b` | Check stage-owned finishes and updated puzzle-frame coverage. |
| `claude/redesign-number-dec-2026` · `e13615991` | Exercise the centred figure and tight keypad layouts with the real goal line. |
| `claude/redesign-speed-dec-2026-ypo8pm` · `86f2923d3` | Exercise the longest name, stages and engine-backed rounds. |

1. **Start from the integrated foundation.** Reconfirm heads, capture a baseline and review [the exact check lines](CHECKS.md) with the owner before changing any expectations. Preserve `src/components/frame/PuzzleFrame.tsx`, `src/lib/frame/puzzleFrame.ts`, `src/lib/frame/boardFinish.ts` and `src/polish-layout/puzzle-frame.css` below the header. Resolve Attention and Word overlaps before other families.
2. **Prove the shared mount and clock in isolation.** Retain the generic intro, one accessible timer and existing sounds. Check start, every threshold, short rounds, rejoin, early submit, lock, expiry, reduced motion and the case-owned clock. Keep old preferences functional until all destinations are ready.
3. **Prove rooms and bonus delivery together.** Verify the event strip and its fallback before retiring header messaging. Test tied packs, stale rivals, private finals, finished pings and rated scores. Compare the worlds with the strip fed and empty, bonus on and off.
4. **Validate the full catalogue and panel modes.** Run room/practice parity, safe areas, every arcade world, branch puzzle-frame and phone-gap checks, desktop, focus, tablet and async coverage. Test both phone sizes, notches, toolbars and larger text. Preserve simulator, score, replay and input checks.
5. **Retire the preference last.** Ship the standard presentation and settings cleanup together after the check decisions and accessibility review. Keep rollback possible without modifying anyone’s stored choice.

The static gallery verifies example geometry only. This plan does not approve implementation, settings migration, new expectations or test edits.

# What the welcome replaced (for Joe's eyes before the merge)

Everything here was switched off; no player ever saw any of it. All of it stays in the git history.

## Deleted files

| File | What it was |
| --- | --- |
| `src/components/app/FirstOpen.tsx` | The three swipeable first-open screens (hello, how it works, first match), wave 1, behind `FIRST_OPEN_ONBOARDING` |
| `src/polish-layout/first-open.css` | Their styles |
| `src/components/games/FirstGameWin.tsx` | The special win screen after the 22 November straight-into-Ascend first game |

## Taken out of files that stay

| Where | What |
| --- | --- |
| `src/config/betaConfig.ts` | The switch `FIRST_OPEN_ONBOARDING`. `FIRST_GAME_ON_OPEN` stays and is now the welcome's switch, **on** |
| `src/lib/firstOpen.ts` | The two old deciders; rewritten as the welcome's rules |
| `src/components/practice/MakingPuzzle.tsx` | `FirstRunStart`, which skipped the intro for that first game |
| `src/routes/practice.tsx` | The coach line and the first-game branches |
| `src/polish-layout/games.css` | 60 lines for the coach line and the win screen |

## Folded in

- `FIRST_GAME_ON_OPEN`, the device key `duelz-first-game:v1` and the address `?first=1` carry on, now for the welcome.
- The sound `moment.onboarding.swipe` plays on picking a card and on keeping the name.

## Left as it is

- The "How it works" panels (`src/lib/onboarding.ts`), the Add to Home Screen hint, and the names rooms ask for.
- The 18+ beta terms: still asked before a room, the Daily or a challenge. A new player who taps Friends or Daily on "What
  next?" agrees to them first, as anyone does today. The first game doesn't ask.

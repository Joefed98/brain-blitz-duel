# New game ideas: solo mockup galleries (Dec 2026)

Mockups only. No game code, no registry change, no stamp, nothing under `src/` or `supabase/`.
Nine ideas from Master Plan V2.1 section 8, each drawn as a **solo, identical-deal** game (no live, Versus or Party parts).

Each game has 18 pictures (9 states × 375×667 and 390×844), one contact sheet, and a short design page.

| Game | Kind / group | Contact sheet | Design page | Pictures |
| - | - | - | - | - |
| Codebreaker | Puzzle · Logic | [sheet](../../../screenshots/new-games-dec-2026/codebreaker-sheet.png) | [page](games/codebreaker.md) | `screenshots/new-games-dec-2026/codebreaker/` |
| Blueprint | Puzzle · Pattern | [sheet](../../../screenshots/new-games-dec-2026/blueprint-sheet.png) | [page](games/blueprint.md) | `…/blueprint/` |
| The Vault | Puzzle · Attention (proposed) | [sheet](../../../screenshots/new-games-dec-2026/vault-sheet.png) | [page](games/vault.md) | `…/vault/` |
| Vertigo | Arcade · Action | [sheet](../../../screenshots/new-games-dec-2026/vertigo-sheet.png) | [page](games/vertigo.md) | `…/vertigo/` |
| Air Strike | Arcade · Sports | [sheet](../../../screenshots/new-games-dec-2026/airstrike-sheet.png) | [page](games/airstrike.md) | `…/airstrike/` |
| Gold Rush | Arcade · Retro (proposed) | [sheet](../../../screenshots/new-games-dec-2026/goldrush-sheet.png) | [page](games/goldrush.md) | `…/goldrush/` |
| The Reactor | Arcade · Joulz group (assumed) | [sheet](../../../screenshots/new-games-dec-2026/reactor-sheet.png) | [page](games/reactor.md) | `…/reactor/` |
| The Divide | Arcade · Joulz group, flagship | [sheet](../../../screenshots/new-games-dec-2026/divide-sheet.png) | [page](games/divide.md) | `…/divide/` |
| Outpost (section 8's "Bastion") | Arcade · Strategy | [sheet](../../../screenshots/new-games-dec-2026/outpost-sheet.png) | [page](games/outpost.md) | `…/outpost/` |

States per game: start, play 1, play 2, win, loss, then one picture per level (easy, normal, hard, expert) showing what gets harder.
`index.html` lists every picture; open the per-game `<id>.html` with `?s=<state>` to see a state live.

## Ranking by fun and skill

1. **The Divide.** The clearest "one more go" idea of the nine: greedy-versus-safe is a real decision every second, and nothing in the app plays like it.
2. **Gold Rush.** Planning the dig plus beetle timing, and "exit or go deeper" is a genuine choice, if the oracle shows it stays one.
3. **The Reactor.** Fresh and skilful (read the gauges, answer the alarm in order), but busy; Hard and Expert are tight for two thumbs.
4. **Vertigo.** Looks great and feels fast; keep only with auto-forward steering and hop, because it is close to Tilt.
5. **Air Strike.** Easy to read and satisfying, with real aim skill from the pads; closer to Rally than to a new sport, and the name needs changing.
6. **Outpost.** Pretty and calm, but it is a planning game with one reflex (Send early); the build must give real tower choices.
7. **Codebreaker.** Real deduction and clearly different from Safe Cracker, but a smaller, quieter game than the arcade ones.
8. **Blueprint.** A good spatial skill, but on Easy and Normal the live-match preview does most of the work; Hard and Expert are where the skill is.
9. **The Vault.** The most overlap-risky: the bank-or-risk shape is Charge & Bank's. Worth one test, not a commitment.

## How close to games we already have

| Pair | Verdict |
| - | - |
| Codebreaker vs Safe Cracker | Different skill (deducing from clues vs probing a lock). Keep. |
| Vertigo vs Tilt | **Closest pair of the nine.** Keep only with auto-forward lane steering plus hop. If it becomes "roll a ball anywhere", it is Tilt in 3D: drop it. |
| The Divide vs Live Wire | Live Wire and Paint Wars are not in the repo (Live Wire is only a cosmetic reaction pack), so this needs Joe's notes. Nearest live game is The Storm. Keep. |
| The Vault vs Charge & Bank | Same bank-or-risk shape. The locks (dial, echo, tumblers) are the difference. **Not too close to draw, close enough that it needs a test before any build.** |
| Air Strike vs Rally | Plays like Rally with barriers; keep only if the pads and barriers make it a different game. |
| Outpost vs Iron Wall | Same theme (defend vs waves), different play (planning vs aiming). Keep, with a different look. |

None is judged too close to keep outright. Vertigo and The Vault are the two to watch.

## Things Joe should know

- **Section 8 was not visible at first.** The first drawings were redone to match it once it was pasted. All nine follow section 8's wording.
- **Codebreaker name clash.** `docs/challenges/catalogue.md` and `src/lib/duel/practiceChallenges.data.ts` already call a Cryptogrid (`codeword`) challenge "Codebreaker". Retitle one before use.
- **Bastion.** `bastion` is Iron Wall's id and `tower` is Hanoi's, so the tower-defence game is drawn as **Outpost** (`outpost` is free). I found no draft, PR or doc for a tower-defence game in the repo, so who owns it, and whether it is really scheduled, needs reconfirming.
- **Air Strike's name** does not say air hockey and reads military. Suggested: Puck Rush or Air Hockey Rush.
- **Group choices** are proposals: The Vault in Attention (could be Speed), Gold Rush in Retro, The Reactor and The Divide in the Joulz group (the Reactor could be Action).
- **Circuit** is in section 8 but not among the nine asked for; not drawn.
- **Gold Rush loss** scores almost nothing (only escaped gems count); a small carried-gem credit may be wanted.
- Every game's page ends with **one question and a stop rule**, as section 8 asks.

## Checks run

Per game, `src/shoot.mjs`: 18 pictures each, no console errors, no network requests, no text under 10 px, no "…" cut text, nothing drawn past the screen edge. (Codebreaker, Blueprint, The Vault, The Reactor, The Divide, Gold Rush, Outpost, Vertigo and Air Strike: all clean as reported by the run.)
No app checks were run, because no app file changed. Nothing here has been tried on a phone; Joe does device testing.
Soft spots, not check failures: Reactor's spark lines cross the "POWER" label in Play 2 and Loss; Blueprint Expert cubes are about 26 px at 375×667; Codebreaker Expert pegs are about 22 px at 375×667.

## Rebuild

```bash
node docs/mockups/new-games-dec-2026/src/build.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/shoot.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/sheet.mjs <id>
node docs/mockups/new-games-dec-2026/src/index.mjs
```

`<id>` is one of `codebreaker blueprint vault vertigo airstrike goldrush reactor divide outpost`.
The kit (`src/kit.css`, `src/kit.js`) is adapted from the signed Logic gallery; fonts are Archivo and Press Start 2P (OFL licences in `assets/`).

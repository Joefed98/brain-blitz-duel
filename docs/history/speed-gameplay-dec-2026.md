# History: the Speed games' agreed gameplay changes (22 Dec 2026)

The rules are the pages in `docs/gameplay/games/`; this is the record of what was built and each stamp. Gameplay only: the
look is a later build. Every older stamp deals, replays and scores as before (`speedPreAgreed` in `DEAL_PINS`, pinned with
`pinSpeedPreAgreed` from `src/lib/duel/speedGameplay.ts`). Trial values are named constants in the file given for each game.

- **Snap `snapRev 2`** (`src/lib/duel/snapLevels.ts`, `standard/snapRules.ts`): four levels (Easy two rules over 40 cards,
  Hard bunched matches and more look-alikes of the rule just left, Expert six blocks of ten that come back to each rule);
  after a change an old-rule look-alike comes within four cards; one scored tap a card, and drumming can no longer hide
  wrong taps behind the bounce rule; full speed at 450 ms on average, held to the share of matches caught; mistakes by rule
  in the reveal; also listed in Cards & Board. snap-agreed-check (every level, 200 on every deal, snapRev 1 against
  `scripts/fixtures/snap-rev1-legacy.json`).

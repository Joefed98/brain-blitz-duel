# Signed app screens

## Where the copies came from

- `front-door/` (22 files): PR 844, branch `codex/front-door-dec23`, commit `012b0e5cd92381c42d5096c0cd2a879d3c4a677d`, original path `docs/design/mockups-dec-2026/front-door/final/`
- `round-moments/` (9 files): PR 843, branch `codex/round-moments-dec23`, commit `a6757d3096a09937e452646763d4a8625a0e05af`, original path `docs/design/mockups-dec-2026/round-moments/final/`

## The section from `docs/build-dec-2026/arcade-finals.md`, word for word

## App screens handled in this thread

**Signed**
- **Front door** (app icon, opening page, loading mark): branch `codex/front-door-dec23` (PR 844, 012b0e5c), `front-door/final/`. Icon C3 (glowing gold on black, slim bolt) is the main icon; A3 is an alternative players can choose (`final/C3/`, `final/A3/`). Opening: the bolt fills, shakes and sparks, then settles into Home (`opening-full.mp4`, `opening-calm.mp4` for reduced motion). One loading mark: the bolt filling with the cyan arc round it. The in-app Charge bolt follows the chosen icon shape.
- **Round intro and countdown:** branch `codex/round-moments-dec23` (PR 843, a6757d30), `round-moments/final/`. Both ENHANCE the live screens (`src/components/duel/RoundIntro.tsx`, `src/components/moments/CountdownCharge.tsx`), they do not replace them. Intro: the Medium version, with the light level pill (no background), no background on the chat button and none on the points parts under the demo. Countdown: Bold, with B's bolt in the middle, and the game screen visible behind at 10% strength. The game stays frozen until GO.
- **No time's up card.** The time-out loss finish is that moment.
- **Game header** (Hybrid A, red countdown) and **answer reveal** (option B, score at top) stay as already signed and built.

**Parked by Joe until other things are final (do not build)**
- Rooms and lobby: PR 845, `codex/rooms-lobby-dec23`. Leanings only: create or join A but sharper, lobby C seat ring, match found too dark.
- Results, standings and leaderboards: PR 846, `codex/results-final-dec23`. Not reviewed.
- Home and tabs: PR 847, `codex/platform-final-dec23`. Not shown to Joe.

`round-moments/final/` holds still pictures only; the clips are in `front-door/` (`opening-full.mp4`, `opening-calm.mp4`). Nothing from the parked PRs 845, 846 and 847 is here.

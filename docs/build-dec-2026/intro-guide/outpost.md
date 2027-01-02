# Outpost (`outpost`)

Strategy · 120 s clock · Easy, Normal, Hard, Expert · written for `outpostRev` 3, the forked valleys (2 Jan 2027)

## 1. How to play

**Goal:** Hold the base through six waves.

**Intro line:** Tap a spot, then pick a tower.

The full help is in `src/lib/duel/instructions.ts` and the level notes in `src/lib/levels/levelNotes.ts`.

**Scoring:** Base health up to 100. Enemies stopped up to 60, more for the tougher kinds. Coins left up to 20, if the last wave is
held. Sent early up to 20, for the seconds given up in waves that then do no harm.

**On a computer:** 1 to 5 pick a tower, 1 and 2 an upgrade, Space works the big button, Backspace sells and Escape lets go.

## 2. Intro demo

Normal deal, about 20 s, then loops (`scripts/staged-demos/games/outpost.ts`).

| Stage | What the demo does | What the player learns (caption) |
|---|---|---|
| 1. Build | A spot is tapped, then a card. The tower goes up | Tap a spot, then a tower |
| 2. Ways | The wave is sent, and each kind follows its coloured line | Each colour shows a way in |
| 3. Bridge | The bridge goes up with a pack still short of it. They turn back to the ford | Raise the bridge: they turn back |
| 4. Upgrade | A tower is tapped, then one of its two paths | Tap a tower to upgrade it |

## 3. Rules page lines (`docs/gameplay/games/outpost.md`)

None.

## For Joe

Nothing.

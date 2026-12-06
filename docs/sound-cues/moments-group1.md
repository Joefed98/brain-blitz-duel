# Sound cues: Lane D moments, group 1 (reveals, tiers and scores counting up)

Lane D, 5 Dec 2026. Joe's picks (`docs/sound-picks-dec-2026/effects/N0xx.mp3`, the whole-app audit's "N" rows) for moments that
had no manifest slot. Each is a `moment.<area>.<name>` slot in `src/lib/fx/moments/group1.ts`, played with `playCueSlot` where the
moment is drawn (mute, the sound-effects volume and the demo hush apply as to any effect; a slot not decoded yet stays silent).
They sit in the `core` group. The table of every N of the group, with the held ones and why, is `docs/sound-picks-dec-2026/moments.md`.

| Cue | Trigger | Length |
|---|---|---|
| `moment.overcharge.build` | N001: Overcharge's build-up, the 2.4 s before its 2× window opens (`overchargeFrame`, phase `warn`, live board only). | 2.2 s |
| `moment.overcharge.tick` | N002: the header line "Double points · Ns" showing a new second, while the window is on (not as it opens, not in its ending). | 0.25 s |
| `moment.overcharge.ending` | N004: the window's last 2.4 s begin, the edge's three pulses (`overchargeFrame`, phase `ending`). | 1.5 s |
| `moment.overcharge.breakdown` | N006: the reveal breakdown's gold Overcharge row, as its bar starts to fill (`RevealBreakdown`; at once where bars are drawn full). | 0.7 s |
| `moment.reveal.shimmer` | N014: the solved board's shimmer on a puzzle's answer reveal (`useSolveFlourish`). | 0.9 s |
| `moment.arcade.headline` | N016: the arcade reveal's "Full clear!" / "New best!" headline showing (`CelebrationHeadline`); not in practice when "New best!" shows, whose own moment has its chime. | 1.0 s |
| `moment.practice.challengeDone` | N017: Practice's "Challenge done" card appearing (`ChallengeMoments`), once for each. | 1.0 s |
| `moment.room.finishedPing` | N019: another player's "finished ✓" ping showing in a room's live round (`useFinishedPings`), once for finishers who join together. | 0.4 s |
| `moment.challenge.rivalPing` | N020: a friend challenge's rival's "finished ✓" ping (`useRivalPings`, the same hook). | 0.4 s |
| `moment.room.scoresAreIn` | N023: the final round's "Scores are in" screen opening (`ScoresAreIn`). | 1.5 s |
| `moment.podium.celebration` | N044: the final screen's equipped celebration or podium entrance starting (`PodiumCelebrations`, only when someone equipped one). **Joe, 6 Dec 2026: N078 (`room.podium.celebration`) plays here instead; this slot and file stay defined and unwired.** | 1.4 s |

Replaced files (the slot keeps its place; only its sound is Joe's pick): `shared.celebrate.heroGrand` (N013, the 200 lap's flourish; the
whoosh before it is unchanged), `time_up` (N018, the buzzer), `shared.slowmo` (N025, slow-motion in; `shared.slowmo.end` unchanged),
every `replay.moment.mp3` slot (N026, a game's moment inside a highlight), `shared.highlight.end` (N027, a highlight's end; its skip
stays the small tap), `shared.replay.open` (N029, the full-run player opening; speed, seek and close unchanged) and
`shared.playofthegame` (N046, the podium's play of the game; its skip and end unchanged).

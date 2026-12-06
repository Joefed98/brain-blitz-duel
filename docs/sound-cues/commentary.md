# Sound cues: the commentator's lines

Lane D, stage 11 (29 Nov 2026). New commentator lines for between-rounds and final-screen moments: the **text** and the
**cue points** (where each fires) are written and wired; **no line has a recording yet**, so every slot is silent
(`url: null`) and nothing plays today. When Joe's voice recordings arrive he sets each file on its slot (the brief is
[joe-sound-list.md](joe-sound-list.md), rows 11–38) and the lines play with no code change.
Generated from `src/lib/sound/commentaryLines.ts` by `bun scripts/sound-lane-d/commentary-doc.ts`.

How a line is chosen (`src/lib/sound/commentary.ts`):

- It reads only what the screen already shows (totals, places, the rounds' scores) and never an answer or a live score.
  Lines never name a player and never say a number.
- One line a screen, and it **yields to the lines already there**: Standings' "new leader", Podium's draw, photo finish and
  clean sweep, the two-player final's photo finish and clean sweep. The screens call it as the last `else`.
- The Announcer voice switch (Settings → Sound) silences it; so does muting the sound effects (the voice follows them).
- Once per screen however often it re-renders or reloads, never the line this device played last, and at most one line
  every 20 s. A line plays through `queueVoice`, so it never talks over another voice line.
- Each chosen line announces its moment as the cue `commentary.<moment>` (`?dev=1` logs it), even while silent.

12 moments, 28 lines:

| Cue | Where | Line and trigger | Length |
|---|---|---|---|
| `voice.cm.standingsPerfect.1` | Standings (`Standings.tsx`) | “A perfect round!” (standingsPerfect): Another player scored a perfect round (200) this round; your own 200 is the announcer's. | 1.4 s |
| `voice.cm.standingsPerfect.2` | Standings (`Standings.tsx`) | “Flawless. Not a single slip!” (standingsPerfect): Another player scored a perfect round (200) this round; your own 200 is the announcer's. | 2.2 s |
| `voice.cm.standingsPerfect.3` | Standings (`Standings.tsx`) | “That's as good as it gets!” (standingsPerfect): Another player scored a perfect round (200) this round; your own 200 is the announcer's. | 2.0 s |
| `voice.cm.standingsTight.1` | Standings (`Standings.tsx`) | “Nothing between the top two!” (standingsTight): From round 2 on, the top two totals are 0–8 points apart. | 2.0 s |
| `voice.cm.standingsTight.2` | Standings (`Standings.tsx`) | “It's neck and neck at the top.” (standingsTight): From round 2 on, the top two totals are 0–8 points apart. | 2.4 s |
| `voice.cm.standingsTight.3` | Standings (`Standings.tsx`) | “Barely anything in it up front.” (standingsTight): From round 2 on, the top two totals are 0–8 points apart. | 2.4 s |
| `voice.cm.standingsPull.1` | Standings (`Standings.tsx`) | “The leader is pulling away!” (standingsPull): From round 3, before the last: the leader is 120 or more points clear of second. | 2.2 s |
| `voice.cm.standingsPull.2` | Standings (`Standings.tsx`) | “Can anyone catch them?” (standingsPull): From round 3, before the last: the leader is 120 or more points clear of second. | 1.8 s |
| `voice.cm.standingsPull.3` | Standings (`Standings.tsx`) | “That's a commanding lead.” (standingsPull): From round 3, before the last: the leader is 120 or more points clear of second. | 2.0 s |
| `voice.cm.standingsFinal.1` | Standings (`Standings.tsx`) | “One round left, and it's all to play for!” (standingsFinal): After the round before the last: the top two are within 40 points. | 3.0 s |
| `voice.cm.standingsFinal.2` | Standings (`Standings.tsx`) | “Everything comes down to the last round.” (standingsFinal): After the round before the last: the top two are within 40 points. | 2.8 s |
| `voice.cm.standingsFinal.3` | Standings (`Standings.tsx`) | “The final round decides it all!” (standingsFinal): After the round before the last: the top two are within 40 points. | 2.6 s |
| `voice.cm.standingsClimb.1` | Standings (`Standings.tsx`) | “What a climb!” (standingsClimb): This player rose 2 or more places this round. | 1.4 s |
| `voice.cm.standingsClimb.2` | Standings (`Standings.tsx`) | “Up the table you go!” (standingsClimb): This player rose 2 or more places this round. | 1.8 s |
| `voice.cm.standingsSlip.1` | Standings (`Standings.tsx`) | “Tough round. Time to fight back!” (standingsSlip): This player fell 2 or more places this round. | 2.6 s |
| `voice.cm.standingsSlip.2` | Standings (`Standings.tsx`) | “You've slipped. Claw it back!” (standingsSlip): This player fell 2 or more places this round. | 2.4 s |
| `voice.cm.podiumComeback.1` | Podium (`Podium.tsx`) | “From the back to the front. What a comeback!” (podiumComeback): The winner was in the bottom half after round 2 (rooms of 4 or more, 4+ rounds). | 3.2 s |
| `voice.cm.podiumComeback.2` | Podium (`Podium.tsx`) | “Nobody saw that comeback coming!” (podiumComeback): The winner was in the bottom half after round 2 (rooms of 4 or more, 4+ rounds). | 2.6 s |
| `voice.cm.podiumLastRound.1` | Podium (`Podium.tsx`) | “Won it in the very last round!” (podiumLastRound): The winner was not first before the last round. | 2.6 s |
| `voice.cm.podiumLastRound.2` | Podium (`Podium.tsx`) | “A final-round finish!” (podiumLastRound): The winner was not first before the last round. | 2.0 s |
| `voice.cm.podiumDominant.1` | Podium (`Podium.tsx`) | “Total domination.” (podiumDominant): The winner finished 150 or more points clear of second. | 1.8 s |
| `voice.cm.podiumDominant.2` | Podium (`Podium.tsx`) | “A commanding win from start to finish.” (podiumDominant): The winner finished 150 or more points clear of second. | 3.0 s |
| `voice.cm.duelLastRound.1` | Two-player final (`FinalResult.tsx`) | “Decided in the final round!” (duelLastRound): Two players: the lead changed hands, or a level score was broken, in the last round. | 2.4 s |
| `voice.cm.duelLastRound.2` | Two-player final (`FinalResult.tsx`) | “It all came down to the last one!” (duelLastRound): Two players: the lead changed hands, or a level score was broken, in the last round. | 2.6 s |
| `voice.cm.duelClose.1` | Two-player final (`FinalResult.tsx`) | “A tight one, that.” (duelClose): Two players: the totals are 6–15 points apart (1–5 is the photo finish). | 1.8 s |
| `voice.cm.duelClose.2` | Two-player final (`FinalResult.tsx`) | “It could have gone either way.” (duelClose): Two players: the totals are 6–15 points apart (1–5 is the photo finish). | 2.4 s |
| `voice.cm.duelDominant.1` | Two-player final (`FinalResult.tsx`) | “That was one-sided.” (duelDominant): Two players: the totals are 100 or more points apart. | 1.8 s |
| `voice.cm.duelDominant.2` | Two-player final (`FinalResult.tsx`) | “A commanding performance.” (duelDominant): Two players: the totals are 100 or more points apart. | 2.2 s |

Where they fire: `src/components/duel/Standings.tsx`, `src/components/duel/Podium.tsx` and `src/components/duel/FinalResult.tsx` (each
one added `else` in the effect that already plays that screen's voice lines).

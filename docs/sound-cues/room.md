# Room sound cues

Cues for the room's big moments (lobby → Prepare to Duel → round titles → rounds → winner reveal). Convention: [README.md](README.md). No audio is attached yet; the existing voice lines and drum roll on these screens are unchanged and separate.

The visual effects behind them are display only (`src/lib/fx/roomMoments.ts`, `src/components/duel/RoomMomentFx.tsx`, `rfx-*` in `src/styles.css`). Each cue fires once on the shared clock, so every phone fires it at the same moment; a player who arrives (or reloads) more than 0.4 s after a cue's time skips it.

| Cue | Trigger | Length |
|---|---|---|
| `room.prepare` | The Prepare to Duel screen starts (phase start): gold glow builds behind the bolt; rings pulse out from 2.0 s (on the voice line), light streaks converge from 3.8 s. | 6.0 s (whole screen) |
| `room.prepare.flash` | Prepare to Duel, 5.55 s: the gold flash as the bolt fills the screen, leading into Round 1. | 0.45 s |
| `room.round.1` | Round 1 title starts: a hairline draws out under the title. | 2.85 s |
| `room.round.2` | Round 2 title starts: a soft sheen passes across the title, a short rule settles beneath. | 2.85 s |
| `room.round.3` | Round 3 title starts: four corner brackets close in to frame the title. | 2.85 s |
| `room.round.4` | Round 4 title starts: two thin halo rings breathe out behind the title. | 2.75 s |
| `room.round.5` | Round 5 title starts: two hairlines slide in from opposite edges, above and below. | 2.85 s |
| `room.round.6` | Round 6 title starts (only in 7-round rooms; in 6-round rooms round 6 is the final): a ring of fine ticks turns into place. | 2.85 s |
| `room.finalRound` | The last round's title starts (replaces `room.round.N` for that round): gold edge glow, two shock rings, gold rails shooting in, the title punches in. | 2.9 s |
| `room.winner` | "And the winner is…" starts: a slow ray wheel turns behind the line. | 6.3 s (whole screen) |
| `room.winner.lock` | Winner reveal, 5.8 s (the drum roll's cut, `WINNER_ROLL_END_MS`): the two sweeping spotlights lock onto the line, the edges are dimmed and a gold spot holds through the silence before the podium. | 0.5 s |
| `room.award` | The final screen's first award card rises in, 1.3 s after it opens (`PodiumAwards.tsx`; only when someone earned an award). Plays the moment card's recording (`shared.momentcard.mp3`). Not on the shared clock: each phone plays it when its own final screen opens. Skipped, with the animation, under reduced motion or reduced effects. | 0.5 s |

The signed moments (24 Dec 2026; rooms stamped `moments:1`). Joe's sounds since 27 Dec 2026. They run on the phase's own clock (`src/components/moments/stage/cues.ts`); the cues above keep their moments, `room.prepare.flash` when the last player is out.

| Cue | Trigger | Length | Status |
|---|---|---|---|
| `room.start.down` | Start is tapped and the server has the room: the lobby's house lights go down (phones and TV on the same clock). | 0.5 s | its own file |
| `room.start.lift` | 0.3 s later: the players' cards rise towards the light (not when the same people start again). | 0.6 s | its own file |
| `room.start.floor` | 0.56 s in (0.31 s again): the stage floor lights along its line. | 1.0 s | its own file |
| `room.walkon.lamp` | Prepare to Duel: a lamp picks out a player, or a row of players; pitched up for the second of two. | 0.4 s | its own file |
| `room.walkon.off` | Prepare to Duel, 5.15 s (1.9 s in the short form): the lamps go off into the round title. | 0.5 s | its own file |
| `room.prepare.tail` | Prepare to Duel, once everyone is out: the tail of the flash, under the announcer. | 2.5 s | its own file |
| `room.round.colour` | A round title, 0.74 s (0.32 s short): the light turns the game's colour. | 0.6 s | its own file |
| `room.final.off` | The last round's title, 0.09 s: every light goes out. | 0.5 s | its own file |
| `room.captain.drop` | The last round's title, 0.48 s: the Captain drops in. | 0.34 s | its own file |
| `room.captain.land` | 0.82 s: he lands. | 0.8 s | its own file |
| `room.final.face` | 2.08 s: he turns to face you. | 0.6 s | its own file |
| `room.round.over` | The round's clock runs out: the blackout begins (left out while the announcer is speaking). | 0.4 s | its own file |
| `room.over.drain` | 0.06 s later: the colour drains to black. | 0.3 s | its own file |
| `room.over.open` | 0.66 s (0.37 s short): the dark opens onto the result. | 0.5 s | its own file |
| `room.lead.lamp` | A new leader, before Standings, 0.12 s: the lamp comes up on the leader until now (first change only). | 0.3 s | its own file |
| `room.lead.count` | 0.52 s (0 again): the new leader's total counts up. | 0.46 s | its own file |
| `room.lead.move` | 0.96 s (0.32 s again): the light swings across to them. | 0.4 s | its own file |
| `room.lead.take` | 1.04 s (0.39 s again): it lands. | 0.7 s | its own file |
| `room.seal.plate` | After the last round: a player's score is sealed (one a row in rooms of more than eight). | 0.3 s | its own file |
| `room.seal.dim` | 2.3 s: the lights go down onto the winner reveal. | 0.9 s | its own file |

Under prefers-reduced-motion the cues still fire; the effects become a calm fade in place.

Where they fire (all but `room.award`): `src/lib/fx/useRoomMoments.ts` (`useRoomMomentCues`, called by `src/components/duel/RoomMomentFx.tsx`), mounted by `DuelStart.tsx`, `RoundTitle.tsx` and `WinnerReveal.tsx`.

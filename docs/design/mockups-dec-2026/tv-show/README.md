# The TV show: mockups (December 2026)

**[Round 3](round-3/README.md) is the design. Joe passed it as drawn on 25 December 2026.** To build it, start with **[BUILD-NOTES.md](BUILD-NOTES.md)**. The build is a separate session, once the live server work is merged.

**Rounds 1 and 2 are superseded.** They're kept for the record, and for the few screens round 3 didn't redraw. [Round 2](round-2/README.md) combined A and B. What follows is round 1, as it was written on 24 December, with Joe's answers added. Don't build from it.

Mockups only; no app code. Open [index.html](index.html) for every frame in order, or the contact sheets: [A](contact-a.webp), [B](contact-b.webp), [C](contact-c.webp), [B's key screens](contact-key.webp), [the phones](contact-phones.webp). The Captain's round, line by line, is in [host.md](host.md).

**Recommendation: B, Full Charge, with the Captain on stage between rounds and a lit visor in the corner during play.** You can read it from the sofa in a second: tall is winning, bright is right now. It is also the lightest of the three for a cheap TV, and it looks the same whether the round is a puzzle, an arcade game or a party game.

## What each direction needs

| | A. Match Night | B. Full Charge | C. Tonight's Issue |
|---|---|---|---|
| Idea | A live broadcast, with the room as the athletes | The set is the scoreboard: your column rises as you score | The evening draws itself as a comic, and you're in it |
| From the app | Three or four game pictures playing at once, a director that picks shots, a running-totals chart | A rendered set (still images), columns that only move up and down, one game picture at a time | A page layout for every beat and room size, 2D Captain poses, up to six pictures at once |
| From the live server | Scores and pictures for several players at once | Scores for everyone, a picture for one | The same as A |
| Hard on a cheap TV? | Yes: several 3D games at once | No | Yes, in the live round |
| Weak spot | Puzzles have no picture to cut to | Column gaps are stretched so you can see them. The numbers are exact | Sixteen players make very small panels |

**All three need a show channel.** Today the TV asks for the room every 2 seconds and gets live scores for arcade rounds only. The show wants one connection per room that pushes the phase, scores, moments and cheers as they happen. The live match server's design fits (one Durable Object, watchers allowed), but that object runs one match, not a room, so this is new work. At the prices in `docs/live/server-plan.md`, a 45-minute show costs about $0.004 beyond the plan's included allowance.

## What could ship first

1. **The set, on today's data.** Full Charge's lobby, titles, reveal, standings, dark final and winner. Live columns in arcade rounds. The Captain's captions. No server work; scores stay up to 2 seconds behind.
2. **The show channel.** Live columns in every round, the TV's own pairing code (today the phone makes the code and the TV types it, which is the wrong way round), Cheer, Call it, and phones taking over if the TV drops.
3. **Pictures.** One live picture, then the best moment. Head-to-head tables once a room of more than two can be paired up on the live server.
4. **Party Night.** The vote, teams and the strip under a party game, once the party games are agreed.

The voice can join at any step once it is recorded. Of today's 28 commentary lines, 25 are recorded, in the announcer's voice rather than the Captain's. (Corrected: this first said none were.)

## What I would cut

- More than one live game picture at a time, except head to head.
- The Captain on stage during play. He costs the columns a sixth of the stage.
- Any voice that says names or numbers. It would need a generated voice, and the captions already do it.
- Points for Call it. It stays bragging, or people will play the vote instead of the game.
- C's take-home issue. I'd keep the idea as a single picture to share after the show.

## Classic, Party and Mixed

The show is a list of slots, and an empty slot is skipped. **Classic** uses the lobby, players, title, live round, reveal, standings, final and winner. **Party** adds the vote, teams, party games and their strip. **Mixed** decides round by round. A party game gets 1920 × 944 to itself; the show keeps a 136 px strip with everyone's place. In an online party every player can open the same show on their own screen.

If the TV drops, the round carries on and the phones show the title, standings and winner themselves. The TV rejoins at the next round title, never mid-round. A room with no TV gets that phone version from the start.

## Joe's answers

1. **Live numbers in puzzles:** none to start with. The round 1 puzzle frames still show points; the round 2 ones don't.
2. **Pictures while others are playing:** never a live puzzle. An arcade picture is held back until it can help nobody.
3. **The final stays dark.** A Party room may choose to light it.
4. **The Captain's twelve poses:** yes to all twelve. They're shown large on [one sheet](round-2/poses.webp).
5. **The direction:** A is the base, with B's stacks and colour. That is round 2.

## What to know about these frames

- Players, scores and history are invented, and they add up from frame to frame. Game names and goal lines are from the code. Game pictures are the signed looks, so the score painted inside a picture's world may not match the caption beside it.
- The Puck Rush frames use the server plan's Rally rule, first to five at 40 points each. I haven't checked Puck Rush's own live build.
- Underdog's pick already exists in the code and is switched off.
- "Best moment" needs each game to say what a good moment is. (Corrected: about 50 arcade games already do. Near misses and fast starts are what's missing.)
- I couldn't open Master Plan V2.1, so the pairing and party screens follow your summary of section 6.
- Nothing has been seen on a real TV. The smallest text is 28 px at 1080p, measured on every frame (words painted inside a game picture aside).

`source/` holds the scripts that drew the frames. They also need the Captain's model and the signed game pictures from their own branches.

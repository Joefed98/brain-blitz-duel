# Party games, round 2: the arena games

Mockups only: no app code. Open `index.html` for the eight concepts, or the sheets: [the best four](sheets/best-four.jpg), [all eight](sheets/all-eight.jpg).

**Round 3 redraws all eight. Joe likes them all and isn’t choosing between them yet.** [See round 3](../round-3/README.md). Ring Out is the most fun. Build Off Balance first, then turn contact on and it becomes Ring Out.

| Fun | Game | In a line | Live server | 150 ms delay |
|---|---|---|---|---|
| 1 | **Ring Out** | Shove everyone off. The edge is falling in behind you. | Hardest (8 of 8) | Fair |
| 2 | **Off Balance** | One plate, one pole, everybody’s weight. And a steel ball. | Easiest (1 of 8) | Very good |
| 3 | **Roll Over** | Roll up the snow. Then roll up your friends. | Hard (7 of 8) | Good |
| 4 | **Join the Storm** | Dodge the storm. When it gets you, you are the storm. | Easy (2 of 8) | Best of the eight |
| 5 | **Live Wire** | Loop a wire round your friends. Pray nobody cuts it. | Medium (4 of 8) | Good |
| 6 | **Not Me** | There’s a bomb. Make it somebody else’s. | Medium (5 of 8) | Fair |
| 7 | **Power Grab** | Pile it on your head. Get it to the bank. | Hard (6 of 8) | Good |
| 8 | **Last Floor** | Everyone below you is trying to bring you down. | Easy (3 of 8) | Fair |

## Why Off Balance goes first

Live contact between 16 bodies is the risk in Ring Out, and it’s the one part of it that Off Balance doesn’t have. Everything else is the same: a round floor in the sky, an edge to fall off, sliding characters, the same phone controller, up to 16 people and a TV.

So Off Balance tests the things we know nothing about yet (16 phones into one room, a TV drawing it, whether people can find themselves, what the delay feels like) without the one thing most likely to go wrong.

It isn’t a warm-up act either. It’s second on fun, and forgiving of delay because the plate is heavy.

Ring Out follows on the same floor with contact added. If contact then feels wrong, we’ll know it’s the contact.

Join the Storm is about as easy, and stands up to delay even better. I’d still go second with Ring Out: the Storm shares less with it, so it proves less.

## What the live server still needs

| What | Today | Who needs it |
|---|---|---|
| 3 to 16 in one match | Every live game today names exactly two seats | All eight |
| A way in for the TV | The TV has no ticket to the match. It needs one from the code on its screen | All eight |
| Coming, going and coming back | Today, if one leaves, the other wins | All eight |
| One field the server runs | Positions decided on the server and sent to the TV. In a TV room the phones only need their own news, which saves a lot of traffic | All eight |
| A real test with 16 phones | The plan’s own figure is about 320 messages a second coming in, against a limit of about 1,000. The cost of the sums hasn’t been measured | Off Balance does it |
| Contact between many bodies | Doesn’t exist for more than two | Roll Over, Power Grab, Ring Out |
| Showing the last round | Watchers are refused in a room’s last round today. A party finale on the TV needs Joe’s yes | Any finale |
| Room to grow | The live server holds 55 of its 60 files and 78.5 of 100 KiB. Two party games need that raised, or a second server for Party | The second game |

## Worth knowing

- These are pictures. Nothing has been played, so the speeds, times and points are first guesses, and “fun” is my judgement. Only a room of people can settle it.
- The TV’s panels, room code, line of time, stage, stacks and the Captain are the TV show session’s round 2, copied on 24 December. Joe has since passed that direction.
- That set puts everyone’s picture on their stack. Here it’s an initial, because it reads from further away. One of the two should win: theirs is the passed one.
- Off Balance, Roll Over and the rest are drawn in the same 3D engine the app uses, but on a computer with time to spare. On a TV’s own browser the glow and shadows would be simpler.
- The 16 colours are the TV show session’s, and four of them are pinks. A real room should deal colours that are further apart, and never lean on colour alone.
- A delay of 150 ms is phone to TV. Many TVs add their own delay unless they’re in game mode, so real rooms may be worse. I’d ask people to switch it on.
- All eight also work with no TV: the arena goes where your character is on the phone. I haven’t drawn that this round.
- Master Plan V2.1 isn’t in the repository, so I worked from the names in Joe’s message.
- Gone from round 1: Tall Story, Big Talk, Loudspeller and Same Boat. Paint Wars is folded into Roll Over.
- None of the names has been searched. Each needs Joe’s adviser before it’s used.

## Rebuilding

- `node source/capture.mjs [game[/frame]]` draws the frames with three.js in the pre-installed Chromium, and fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
- `node source/build.mjs` packs them and writes this file, `index.html` and the sheets. The words are in `source/content.mjs`.
- `assets/art` is the app's own card art; `assets/captain-*.webp` are cut from the TV show session's pose sheet.

# Skill ideas for the arcade games, set B

Mockups only. No game code changes on this branch.

Every Retro game except Hover, and every Strategy, Joulz and Cards & Board game, worst first by the [30 December ranking](https://github.com/Joefed98/brain-blitz-duel/tree/codex/game-briefs-dec30/docs/design/game-briefs-dec30). Each game's folder has a `sheet.jpg` (three ideas, each drawn from start to payoff), a `notes.md` and a clip of each idea.

## How these were made

- **The screens are real.** Each game's own screen runs in a browser at 390 x 844 on its Normal deal, in the look that is on `main`. The new move is drawn into it with the game's own pieces.
- **Not played by hand.** You asked me to play each one first. I ran each game's recorded perfect run on its real screen in a browser, watched it through, and read its rules and scoring. I did not play a round with my own inputs, here or on a phone. So the notes are a judgement of the design, not a report of how a thumb feels.
- **The white circle is the player's thumb.** It is there for the picture and is not part of the game.
- **Nothing has been built.** Scores are proposals. Each would need its own version stamp, and a proof that every deal still reaches 200.

## The games, worst first

### Retro ([all 13 on one sheet](contact-retro.jpg))

| Rank | Game | My pick | The other two |
|---|---|---|---|
| 7 | [Meteor](snake/notes.md) | Throw the loop (bold) | Light the fuse; Cage the wanderer |
| 11 | [Swallow the Sun](swallow/notes.md), Practice only | The sling (bold) | The jet; Thread the pair |
| 20 | [Rally](rally/notes.md) | Rush the net (bold) | The cannon; Soft hands |
| 27 | [Flail](flail/notes.md), Practice only | Let go (bold) | The lasso; Grow and shed |
| 30 | [Pinball](pinball/notes.md), already strong | Nudge (modest) | The cellar; The high flipper |
| 34 | [Tempo](beat/notes.md), already strong | Your break (bold) | The slide; By ear |
| 36 | [Blockzone](blockfall/notes.md) | Tip the well (bold) | Leave it hanging; Drive it in |
| 39 | [Breaker](breaker/notes.md) | Bring down the wall (bold) | Bend it; Strike it |
| 43 | [Spacewalk](cross/notes.md) | Push off (bold) | A line of crates; Hitch a ride |
| 44 | [Fission](burst/notes.md) | Chain reaction (bold) | Leave it standing; At the top |
| 49 | [Wavefront](wavefront/notes.md) | Get behind them (bold) | Take the leader's ships; Thread the fire |
| 60 | [Gold Rush](goldrush/notes.md) | Ride the blast (modest) | Let the river in; Let the rock do it |
| 111 | [Touchdown](touchdown/notes.md), already strong | Touch and go (modest) | A load on a line; One burn |

### Strategy ([all 6 on one sheet](contact-strategy.jpg))

| Rank | Game | My pick | The other two |
|---|---|---|---|
| 6 | [Outpost](outpost/notes.md) | Raise the bridge (bold) | String the beam; The paymaster |
| 14 | [Rainbow Bridge](inkbridge/notes.md) | Red springs, violet holds (middle) | Pluck the bridge; One sky |
| 37 | [Gemstone](matchup/notes.md) | The great stone (bold) | Hold it up; Reach into the tray |
| 38 | [Coral Pop](bubble/notes.md) | Catch one (modest) | The current; Knock on |
| 53 | [Tilt](tilt/notes.md) | The other side (bold) | Thump the table; Smash the glass |
| 56 | [Bring It Down](bringdown/notes.md), Practice only | Tie two together (bold) | Split it; Bend the fall |

### Joulz ([all 5 on one sheet](contact-joulz.jpg))

| Rank | Game | My pick | The other two |
|---|---|---|---|
| 13 | [Charge & Bank](chargebank/notes.md) | Catch the surge (bold) | Wind it up; Bank a slice |
| 33 | [The Storm](storm/notes.md) | Plant the rod (bold) | Carry it home; Blink |
| 45 | [Circuit Duel](circuit/notes.md) | Close the loop (bold) | Slide a row; Over your own line |
| 48 | [The Reactor](reactor/notes.md) | Pour one into the other (bold) | Wind up the wheel; Hold the breaker in |
| 57 | [The Divide](divide/notes.md) | Outrun the fire (modest) | Cage one, then slash; Plant a post |

### Cards & Board ([all 6 on one sheet](contact-cards-board.jpg))

| Rank | Game | My pick | The other two |
|---|---|---|---|
| 4 | [Rummy Rush](rummy/notes.md) | Dive the pile (middle) | Two hands, one throw; Three cards ahead |
| 28 | [Hit Me](hitme/notes.md), Practice only | Broadside (bold) | Split the pair; Up your sleeve |
| 47 | [Summit](tripeaks/notes.md) | Two ropes (bold) | Plant a flag; Straight up |
| 73 | [Mahjong Solitaire](mahjong/notes.md), already strong | Slide a row along (middle) | Take a run, owe a run; Keep one in your hand |
| 87 | [Free Cell](freecell/notes.md), already strong | From both ends (bold) | Two to a cell; Borrow one back |
| 104 | [Five Hands](fivehands/notes.md), already strong | Raise it (bold) | Take them both; Back from the pile |

`src/` holds the drawing tool and the scenes. It is not imported by the app.

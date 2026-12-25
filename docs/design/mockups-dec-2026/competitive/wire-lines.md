# The wire: every line, before and after

For the event feed build. "Before" is what the feed says on claude/gameplay-batch-dec22 at 5f6ec7444. "After" goes under the name, which stays on its own line. source/wire.patch makes the change; three lines of scripts/event-feed-check.tsx still pin the old words (a challenge's words, the next above you, and never "next" when somebody unnamed is between) and need Joe's yes.

| What happened | Before | Its second line | Name | After | At the right |
|---|---|---|---|---|---|
| Challenge, one game | Kez challenged you at Gemstone | 2 min ago. Beat 171 | Kez | Gemstone challenge | 171, 2 min |
| Challenge, several rounds | Kez challenged you | 1 min ago. 5 rounds, your turn | Kez | 5-round challenge | 1 min |
| Friend playing now | Maya is in a game | Playing now | Maya | In a game | LIVE |
| Friend passes you | Sol passed you | 8 min ago. 30 ahead, on 1,512 | Sol | Passed you, 30 ahead | Tier emblem, 8 min |
| New tier | Bea reached Surge III | 12 min ago. Now 1,503 | Bea | Surge III promotion | Tier emblem, 12 min |
| First placing | Bea was placed in Volt II | 12 min ago. Now 1,318 | Bea | Volt II placement | Tier emblem, 12 min |
| Ranked win over someone else | Finn beat Priya_P | 41 min ago. Ranked, 2–1 | Finn | Ranked win over Priya_P | 2–1, 41 min |
| Ranked win over you | Maya beat you | 45 min ago. Ranked, 2–1 | Maya | Ranked win over you | 2–1, 45 min |
| Ranked win, opponent hidden | Finn won a ranked match | 41 min ago | Finn | Ranked win | 41 min |
| Ranked win, more than two players | Bea won a ranked match of 4 | 50 min ago | Bea | Ranked win, 4 players | 50 min |
| Friend’s new best | Kit set a new best at Apex | 26 min ago. 188, you have 171 | Kit | Apex best | 188, 26 min |
| Friend’s first score of the week | Kit is on the hill at Apex | 26 min ago. 188 on this week’s hill | Kit | Apex hill score | 188, 26 min |
| King of the Hill | Marlowe is King of the Hill at Meteor | 194 to beat this week | Marlowe | Meteor King of the Hill | 194 |
| Daily winner | Finn won yesterday’s Daily Puzzle | First place | Finn | Daily Puzzle win | 1,142, Yesterday |
| Daily winner, tied | Finn won yesterday’s Daily Puzzle | A shared first place | Finn | Daily Puzzle joint win | 1,142, Yesterday |
| Next above you | Sol is 30 ahead of you | Next above you on the UK board | Sol | UK board, 30 ahead | Tier emblem |
| Tournament open | Evening Arena is open for entries | Starts 8:00 pm. Free, Mixed | Evening Arena | Starts 8:00 pm, free | Enter |
| Tournament tomorrow | Evening Arena is open for entries | Starts tomorrow, 1:00 pm. 200 coins, Mixed | Evening Arena | Starts tomorrow 1:00 pm, 200 coins | Enter |
| Tournament on now | Evening Arena is on now | Ends 9:00 pm. Free, Mixed | Evening Arena | On now until 9:00 pm, free | Open |
| Tournament you’ve entered | You are in Evening Arena | Starts 8:00 pm. Mixed | Evening Arena | You’re in. Starts 8:00 pm | Open |
| Your badge | You earned Hot Streak | Yesterday. Win 5 ranked matches in a row | You | Hot Streak badge | Badge, Yesterday |
| Your new best | You set your best at Apex | 3 days ago. 171 on Normal | You | Apex best on Normal | 171, 3 days |
| No friends yet | Add a friend | Their results, bests and challenges land here | Add a friend | Results and challenges land here |  |
| The sheet you get by tapping | Kez | Challenged you 2 min ago | Kez | Gemstone challenge, 2 min ago |  |

The player's own rows say "You" for the name, with the same words after it. A Daily Arcade win reads "Daily Arcade win".

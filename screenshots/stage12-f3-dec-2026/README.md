# Stage 12 F3: Pattern and Logic finishes

The 22 Pattern and Logic games. Every one already had its own solve payoff, wired into the identity slot by stage 12 PR 1
(`src/lib/gameIdentity/games.data.ts`), and #618 gives every puzzle the time-out finish ("At the buzzer" with the round's
figure) and the perfect moment's name in the signature beat. F3 audits each finish on Joe's rules: the game's own
moment comes first, is clearly visible and is never covered, and nothing makes a board smaller. Joe approved the 11
fixes in the table below, and they are built (display only, no stamp; see "The 11 fixes").

One sheet per size and theme (375x667 and 390x844, dark and light). Each is practice on the game's intro example, with
the grade returned at once, as on a phone. The columns:

- own: the game's own finish, 0.45 s after the solve
- 2.4 s after the solve
- the solved reveal
- the buzzer, 0.65 s after the finish starts
- the time-out reveal

## What the audit found

- **Nothing covers a game's own moment.** Every solve payoff plays before the signature beat, which starts 1.0 s
  after the submit. Logic's 1.2 s glow overlaps the beat's opening by about 0.2 s. Safe Cracker's door is open by
  +1.0 s.
- **Every time-out shows "At the buzzer"** with the round's figure. The buzzer counts the board on screen (what is
  filled, placed or pitched) and the reveal then counts what is right. That is #618's design. Where the wording
  differs, Joe may want one word:
  - Safe Cracker: "clues met", then "dials right".
  - Loopline: "numbers met", then "lines right".
  - Box Six, Mosaic, Regions and Trail: "filled" or "placed", then "right".
  - Tents and Trees: "pitched", then "right".
- **Clearly visible:**
  - Gridlock: the gold car drives out with speed streaks.
  - Lightbender: the gems ring.
  - Hanoi: the stack lights gold.
  - Skid: the ice shatters.
  - Mosaic: the picture flips to colour.
  - Colour Flood.
  - Minefield: CLEARED!
  - Lamplighter.
  - Island Link: the bridges whiten and the islands turn gold.
  - Regions (moderate).
  - Safe Cracker: the door swings (modest).
- **Barely showed: fixed with Joe's approval.** `barely/<game>.webp` keeps the before frames, from just before the solve
  to +0.9 s.

| Game | Before | Before frames | Now (display only, no stamp) |
|---|---|---|---|
| Pipeline | A thin white pulse along already-blue pipes | `barely/pipes.webp` | A gold current runs out from the source through the network, a ripple a tile, then the board's rim flashes gold (the Forage wave's timing, 0.3 s hold) |
| Chroma Lines | No visible change | `barely/flow.webp` | Each line lights in turn from dot to dot, a bright head on a gold outline, then all lines pulse once |
| Tessellate | A pale shine, hard to see | `barely/blockparty.webp` | Every piece's rim turns gold in a sweep from the top left, with a small scale pulse a piece |
| Shikaku | A faint pale sweep | `barely/shikaku.webp` | Every rectangle's border turns gold, largest first, and its clue number pops |
| Topsy-Turvy | No visible change | `barely/gravity.webp` | Every ball in its pocket rings gold at once, then the pockets glow; the last ball home gets a burst |
| Heave | A slight dark wash | `barely/push.webp` | The lamps flare gold one by one, each crate settles on its target with a gold outline |
| Polypotions | Only the last pour shows | `barely/tubes.webp` | Each finished tube fills with light from the bottom up, left to right, a sparkle on the cork |
| Tents and Trees | The tents bob, no glow | `barely/tents.webp` | Each tent's lantern lights in turn with a warm halo, tree by tree |
| Trail | Gold on an already-gold path | `barely/trail.webp` | A white-hot head runs the path from 1 to the end, leaving it a brighter gold |
| Loopline | A thin pale-gold line on cream | `barely/fences.webp` | The loop is traced in a bold dark-edged gold line running round once, then held |
| Box Six | A faint pale wash | `barely/sudoku.webp` | Each box flashes gold in a wave from the last cell placed (the identity line's own words) |

## The 11 fixes

Each plays on the live stage only (reveals, replays and stills are unchanged), from the existing solve flag
(`useSolveMoment` / `useSolveFx`), ends by about 0.95 s after the submit, before the signature beat, and leaves every
board its size. Gold and ink come from the tokens. Under reduced motion each holds a still gold state while the flag is
on. The buzzer and reveal words are unchanged.

- Pipeline (`pipes.css`): the current runs gold from the source, then the board's rim flashes gold.
- Chroma Lines (`flowArt.tsx`): each line lights in turn, gold on an ink edge, with a white head running dot to dot;
  then the kit's win pulse.
- Tessellate (`blockPartyArt.tsx`, `blockparty.css`): each piece's rim turns gold, swept from the top left.
- Shikaku (`shikaku.tsx`, `logic-2.css`): rectangles take a gold rim, largest first, and each clue pops.
- Topsy-Turvy (`topsyBoard.tsx`, `topsy.css`): every ball home rings gold, the pockets glow, the last ball home bursts.
- Heave (`pushArt.tsx`, `push.css`): the lamps flare gold in turn and each crate takes a gold outline.
- Polypotions (`sortTubes.tsx`, `logic.css`): each finished flask fills with gold light from the bottom, left to right,
  with a sparkle at the cork.
- Tents and Trees (`tents.tsx`, `logic-2.css`): each tent's lantern lights in turn with a warm halo.
- Trail (`trail.tsx`): a white-hot head runs the path from 1 to the end, each step flashing white then gold.
- Loopline (`fences.tsx`, `logic-2.css`): the loop is traced once round in a bold ink-edged gold line, then held.
- Box Six (`miniSudoku.tsx`, `logic-overhaul-1.css`): each box flashes gold in a wave from the last cell placed.

The 8-second clips are on the review page, not in the repo.

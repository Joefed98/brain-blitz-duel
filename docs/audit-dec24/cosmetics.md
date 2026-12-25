# Do bought items still show? (24 December 2026)

A test account wearing every kind of item was looked for in every place it should appear, on the gameplay batch (`claude/gameplay-batch-dec22`, 70772f0c6), at 375 x 667 and 390 x 844. The rebuilt games lost most of what they sell.

- **Game skins:** all 17 skins for the five rebuilt games show the default in the 3D view, which is what players get. Seven of them (Crazy Golf, Top Bins) show the default in 2D as well.
- **World themes:** all 4 show nothing in 3D, and Crazy Golf's is only half drawn in 2D.
- **Avatar finishes, the Neon Bolt and Neon Captain Joulz:** only their owner ever sees them.
- **Card arts, badges and trophies:** show everywhere they are meant to.

## Fixed on this branch

The findings below describe what was there before. Each fix is its own commit and changes only what is drawn.

| Finding | What shows now |
|---|---|
| 1. Skins in 3D | 10 of 17: Neon Glow, Plasma, Galaxy, Neon 8-ball, Neon ball set, Neon Football, Molten Gold, Neon paint, Aurora, Neon stones. The other 7 are already made in #915. |
| 2. Skins in 2D | All 4 Crazy Golf balls and all 3 footballs |
| 3. World themes | Neon Course is complete in 2D. All 4 still need art for 3D. |
| 4. Avatar finishes, Neon Captain Joulz | Everywhere other players appear, and in rated. The Neon Bolt shows on the large card in rated; smaller sizes still cut it off. |
| 5. Celebrations | Three sit side by side inside the margins, clear of the heading |
| 6. Podium and winner cards | The player's frame and name colour, at the signed sizes |
| 7. Name colours | Show in rooms of 11 or more |
| 3 and 8. Where an item shows | The shop says card backs show in Summit. The pass says world themes show in the 2D game, not yet in 3D. |

![Ten skins in 3D, after](cosmetics/11-after-3d.jpg)

![Crazy Golf and Top Bins in 2D, after](cosmetics/12-after-2d.jpg)

![Player cards, after](cosmetics/13-after-cards.jpg)

![Three celebrations, after](cosmetics/14-after-strip.jpg)

The 3D skins use the approved 2D pictures or the skin's own colours on the piece the game already draws, at the same size and place. Five of them had no 3D picture to copy: see "Shop art" below.

### Podium and winner cards, before and after

![The winner reveal and the podium at 375 x 667 and 390 x 844, before and after](cosmetics/15-podium-winner.jpg)

- **Sizes and places are the signed ones.** The frame is cut from the player's own frame picture and drawn inside the card. On cards 84 px and taller, a crest (a crown, a laurel, a season number) stands up to 5 px above the top edge.
- **The plain frame changes nothing.** Those cards look as they did.
- **Names stay whole.** The frame leaves less width, so a long name shrinks further (Maximilian_2026 goes to 11.5 px) or takes two lines, and the avatar shrinks to make room. On the very widest names "(you)" drops off the player's own card. Tried with 16 wide letters in the three crested frames.
- **Contrast of each name colour on this card:** Neon Red 3.9 and Neon Cyan 4.5 are the lowest. That is slightly better than the lobby row (finding 7).

### Where an item shows

![A card back in the shop and a world theme on the pass, at both sizes](cosmetics/16-shows-in.jpg)

World themes are never sold on the shop's shelves. They are pass rewards, so their line is on the pass. The card back line is on its try-on sheet and in the set that holds it.

## Joe's answers (25 December 2026)

1. **Podium and winner cards** show the player's frame and name colour. Done.
2. **Card backs:** the shop says they show in Summit. Done. No new deck in Five Hands for now.
3. **World themes:** the shop says they show in the 2D games until their 3D art exists. Done. When the 3D art lands, take the line out of `KIND_SHOWS_IN` in `src/lib/shop/types.ts`.

## How it was looked at

The pictures come from the app's own screens in a browser, not from a phone. Each player's card was built by the app's own server code from database rows, so it shows what other players are really sent. The games are live practice rounds. Three tools retake them:

- `scripts/shots/cosmetics-places.ts`: the screens and the TV.
- `scripts/shots/cosmetics-skins.ts`: the games.
- `scripts/shots/cosmetics-items.tsx`: every item beside its shop picture.

Screens were taken at 390 x 844, and the main ones at 375 x 667 too. Games were taken at 375 x 667 for every look, and at 390 x 844 for one look in each of three games.

## Findings, most serious first

### 1. Game skins are ignored in the 3D views

Crazy Golf, Cue Ball, Top Bins, Apex and Curl Champ: 17 skins at 1,000 to 2,800 coins or from the pass. The 3D views are never told what the player has equipped.

![Each skin: its shop picture, then the 3D and 2D game with it equipped](cosmetics/01-game-skins.jpg)

### 2. Crazy Golf's and Top Bins' balls are ignored in 2D too

Same picture, "2D, wearing it". Players on Battery saver, Reduce Motion or an older phone see 2D. Crazy Golf's rebuilt 2D drawing drops the look, and Top Bins' rebuilt screen never asks for it.

### 3. World themes do nothing in 3D

Neon Course, Neon Table, Neon Night and Neon Rink: Elite and Legendary pass rewards. In 2D three of them work. Crazy Golf's changes only the surround and leaves the course as standard, which is the same missing look as finding 2.

![The four world themes](cosmetics/02-world-themes.jpg)

### 4. Avatar finishes, the Neon Bolt and Neon Captain Joulz are seen only by their owner

The same player on their own page and then everywhere else. Rooms, standings, podium, TV, leaderboards, friends and rated are sent only the avatar, its colour and its gem. In rated even the player's own card loses them.

![One player's avatar, on their own page and in five other places](cosmetics/03-avatar-finish.jpg)

The Neon Bolt also sits above the avatar's circle, so every size except the large player card cuts it off.

### 5. Celebrations overlap on the podium

All six win celebrations and the Circuit Overload entrance play, and nothing covers them. With three on screen each picture is wider than its slot, so they overlap and run past the page margins. The strip also touches the heading.

![The celebration strip with three scenes and with one](cosmetics/04-celebration-strip.jpg)

They play only on the final screen, never on the winner reveal or the TV.

### 6. Winner and podium cards leave out the frame and the name colour

The three step cards show the card art and avatar only. This followed the signed design; Joe has since asked for both.

![Step cards beside the same players in the lobby](cosmetics/05-step-cards.jpg)

### 7. Name colours

- **Missing** in rooms of 11 or more (lobby and standings). There, a long name also loses its avatar in the lobby.
- **Hard to read:** a long name over the lit windows of Neon City on the large card.
- **Below 4.5 contrast** on the lobby row: Neon Red (3.6, on all 32 card arts), Neon Pink (4.4, on 18) and Neon Cyan (4.4, on 5). None is below 3. Electric Orange is drawn as a picture, so it could not be measured this way.

![A long name on Neon City; sixteen and six players in the lobby](cosmetics/07-names.jpg)

### 8. A card back can't be seen in Five Hands

The rebuilt table has no face-down card. The backs still show in Summit. The other two games that used them, Full House and Thirteen, are retired, so a card back now shows in one game.

![The Holo Foil back in Summit, and Five Hands with it equipped](cosmetics/10-five-hands.jpg)

### 9. The opened full card shows a thin line for a frame

Diamond, Obsidian and Silver look alike there and on the TV winner's card. The portrait frame art was never made.

![Diamond on the opened card and on the player card](cosmetics/06-full-card-frame.jpg)

### 10. Shop pictures don't match the item

The card arts are sold as flat drawings and worn as rendered scenes; Diamond Plate, Crimson, Lava and Emerald differ most. Obsidian's frame is sold as purple neon and is dark metal; Diamond is sold as a rainbow and is icy silver. The Neon Glow finish is sold pink and is hard to tell from no finish. #894 and #915 both replace these pictures.

![Shop picture beside the item in use](cosmetics/08-previews.jpg)

### 11. Home shows no player card

Only the avatar disc and a plain white name.

![Home's header](cosmetics/09-home.jpg)

## Every kind of item against every place

This is the state after the fixes; **Fixed** was No before. **Yes** shows. **No** is a fault above (its number). **Off** means the place isn't designed to show it. **-** means it doesn't apply.

| Item | Own card (You, Customise) | Home | Lobby to 10 | Lobby 11+ | Answer reveal | Standings | Winner reveal | Podium | Rated match found | TV |
|---|---|---|---|---|---|---|---|---|---|---|
| Card art (32) | Yes | Off (11) | Yes | Off | Yes | Off | Yes | Yes | Yes | Yes |
| Frame (17) | Yes | Off (11) | Edge colour | Ring colour | Edge colour | Off | Fixed (6) | Fixed (6) | Yes | Yes; winner a line (9) |
| Name colour (11) | Yes | Off (11) | Yes | Fixed (7) | Yes | Yes; 11+ Fixed (7) | List yes, steps Fixed (6) | List yes, steps Fixed (6) | Yes | Yes |
| Avatar, colour, gem | Yes | Yes | Yes | Yes; long names No (7) | Yes | Yes | Yes | Yes | Yes | Yes |
| Avatar finish (7) | Yes | Yes | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) |
| Neon Captain Joulz (1) | Yes | Yes | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) | Fixed (4) |
| Neon Bolt (1) | Yes | No (4) | No (4) | No (4) | No (4) | No (4) | No (4) | No (4) | Fixed (4) | No (4) |
| Badges | Yes | Off | Off | Off | Off | Off | Off | Off | Yes | Winner yes |
| Trophies | Yes, You | Off | Off | Off | Off | Off | Off | Off | Off | Off |
| Win celebration (6), entrance (1) | - | - | - | - | - | - | Off (5) | Yes, overlap Fixed (5) | - | Off (5) |

Three places draw no bought item at all: the performance box, rated's rank change and rated's result. Tile styles (6) show on the player's own tiles in Games, as designed. Reactions (9) were not photographed; `cosmetics-screens-check` covers them in room chat.

| Game item | 2D | 3D |
|---|---|---|
| Crazy Golf balls (4) | Fixed (2) | 2 Fixed (1), 2 in #915 |
| Crazy Golf: Neon Course | Fixed (3) | No (3) |
| Cue Ball sets (4) | Yes | 3 Fixed (1), 1 in #915 |
| Cue Ball: Neon Table | Yes | No (3) |
| Top Bins balls (3) | Fixed (2) | 1 Fixed (1), 2 in #915 |
| Apex paints (3) | Yes | 2 Fixed (1), 1 in #915 |
| Apex: Neon Night | Yes | No (3) |
| Curl Champ stones (3) | Yes | 2 Fixed (1), 1 in #915 |
| Curl Champ: Neon Rink | Yes | No (3) |
| Card backs (3) | Summit yes; Five Hands Off (8) | - |
| Full House felts (3) | Game retired, not sold | - |

## For other sessions

**Shop art (#915)**

- It already puts seven skins into 3D: Watermelon, Disco, Retro Leather, Comet, Pixel Pool, Glacier and Racing Stripes. This branch leaves those seven to it. Both branches add the same lines to pass the look to the 3D views; the five game views will need a small hand merge, keeping both.
- **The Neon Bolt is cut off** (pass, level 52) everywhere except the large player card and rated's card. The picture is 28 x 42 units and starts 38 units above the avatar's 100-unit circle, so only its lowest 4 units are inside, and the circle clips the rest. Rows, discs, the podium, the lobby and the TV therefore show nothing. It needs art that reads inside the circle (or a second, smaller picture for these sizes). The picture is `public/cosmetics/redrawn/acc.bolt3.webp`, placed in `src/design/identity/redrawnArt.data.ts`. Findings: number 4 and its picture.
- **Five 3D looks to check or redraw.** They had no approved 3D picture, so each is the skin's 2D look put on the default piece. All are in `src/lib/three/games/skins3dWorn.ts` and pictured in `cosmetics/11-after-3d.jpg`:

  | Look | Game |
  |---|---|
  | Galaxy set | Cue Ball |
  | Neon 8-ball | Cue Ball |
  | Neon ball set | Cue Ball |
  | Molten Gold | Apex |
  | Neon paint | Apex |

  New art must keep each piece's size and shape, so it stays within 2 px of what collides.
- Art to make: 3D versions of the four world themes; portrait frames for the full card; a Neon Glow finish that can be told from no finish.
- Art to look at: Neon Red, Neon Pink and Neon Cyan on the darkest rows; names over Neon City's windows.

**You and Customise:** in Customise, Games, the card back row says "Every card game". It should say "Summit" (`src/routes/customise.tsx`, line 552).

**Home and tabs (#894):** show the player card, or at least the name colour, on Home. Take the shop pictures from the item in use.

**Rooms and lobby:** in the lobby of a room of 11 or more, a long name still loses its avatar.

**Sports looks C (#876):** its new Top Bins and Apex 3D views have no way to take the player's look, so both games' skins would disappear there again when it merges. `src/lib/three/games/skins3dWorn.ts` has the pieces to reuse.

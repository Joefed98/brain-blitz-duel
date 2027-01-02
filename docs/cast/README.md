# The Joulz cast

Characters a player can play as in Captain Joulz's place (Joe, 27 December 2026). A character is the Captain's own figure in another suit's colours. It is display only and gives no advantage.

The signed designs are Codex's final round, `docs/design/mockups-dec-2026/party-games/cast-codex-4/` on the branch `codex/joulz-cast-dec26` (pull request 977): six armoured finishes. Its Blender sources are kept here in `scripts/three-art/cast/armoury/`.

## The fair play rule

1. **The Captain's outline, to the pixel.** Nothing draws a character: the game draws the Captain, and each pixel then takes the suit's colour. Every pixel keeps its opacity, so size, pose, edge and collision box can't differ. The rule allows 2 px; the build has none.
2. **The Captain's brightness.** Each pixel keeps its brightness and takes only the hue and strength of the suit (`suited()` in `src/lib/arcade/cast/cast.ts`, the one sum; the 3D model's shader writes the same sum). Luna's has a tint of its own in play, as signed, or pearl would read as grey. No character is easier or harder to see than another, by the player or by an opponent. The exceptions are added light. One is the soft glow at the 3D Captain's visor and bolt: his suit allows for it, and at its edge a few pixels (under 1% of him) can differ by up to 12 of 255. The other is Roofbound's lava, whose light over him fills one colour sooner than another: under 8% of what he wears, by up to 16.
3. **The shine is polish, not light.** In the 3D views strips of light lie on the plates and slide as he turns. What a strip adds is taken from the plate round it, so he is no brighter as a whole; it fades out at his edge, and on a figure as small as 40 px it is all but gone. The outline is still his to the pixel. Dark matter (Veil) also has light moving inside the armour, in colour alone. On the Squad page the armour glows and shines freely, inside the figure's own outline: nothing is played there.
4. **Nothing reads it.** No sim, deal, grade or server replay imports the cast. A stored round scores the same whoever played it.

`cast-check` proves all four in every game that draws the hero, flat and 3D, at 40 px and up. A new game with the Captain in it fails the check until it is listed there. Past Lives (27 Dec 2026) is listed and keeps the gold Captain for everyone, so a player finds himself among his cyan ghosts. All-Rounder (2 Jan 2027) is listed too and keeps the gold Captain for now.

## Who is drawn

| Where | Whose character |
| --- | --- |
| The live stage in a room | the seat's stored `duel_players.character_id` |
| The live stage anywhere else | what the player has equipped |
| Ghosts, following a player | that player's seat |
| A replay | the character stored on the result's look |
| Demos, game tiles, guests, the recorded opponent in rated play | Captain Joulz |

`withCharacter(who, draw)` names whose Captain is being drawn, and is set only around those draws. `CAST_GAMES` lists the games that dress him. Only today's revisions of a game are dressed; older ones draw their own older figure.

| Game | How he is dressed |
| --- | --- |
| Grappler, Moon Climb, Rainbow Bridge, Night Shift | the suit fitted to each drawing |
| Roofbound, Slipstream, Crazy Golf, Downhill in 3D | the 3D model's own colours |
| Downhill flat | a sheet cut from the 3D model |
| Roofbound flat, Slipstream flat, Hundred Metres | by what each pixel is: his gold is their cloth, his cyan their light, his black their armour (`dressPicture`, `dressCut`) |

Those are all the games that draw the Captain today. Top Bins, Home Run, Curl Champ, Cue Ball and Apex show a footballer, a batter, a curler, a cue and a car. Crazy Golf shows him only in its opening 3D sweep: its flat view has a club and no golfer. Still the Captain for everyone: older revisions of a game (in replays), and everything outside a round (demos, tiles, the pictures between rounds, empty screens).

## Ownership

- The slot is `character`; empty is Captain Joulz, free and the default. Items are `character.<id>` in the catalogue (`docs/art/wave-6/catalogue.json`).
- The server decides. Equipping goes through the economy's own `economy_equip`, and a loadout slot can only hold an item its account owns.
- A phone never sends its character. The database fills each seat from its owner's loadout as the seat is taken and again as the game starts, so every phone in a room reads the same value and a change made mid-game waits for the next game (`20261227130000_cast_characters.sql`).
- **Switch** is earned by finishing the 5 placement matches: he comes with the Placed badge (`grantPlacementCharacter`), once, and is kept for good. Anyone placed before he existed gets him when they next open You. No coins move, so there is no new economy reason.

`cast-db-check` proves this on a real PostgreSQL.

Both migrations must be applied before the app is deployed (`scripts/deploy-local.sh` already does it in that order), because phones now read `character_id`.

Joe settled the other five on 27 December 2026 (`20261227140000_cast_shop_and_pass.sql`):

| Character | Where he comes from |
| --- | --- |
| Luna, Surge | the Shop, Elite, 1,600 coins each |
| Bank | the Shop, Legendary, 2,800 coins; a slow gleam crosses his armour |
| Relay | the season pass, free track, level 30, Elite |
| Veil | the season pass, free track, level 60, Legendary; light drifts in his armour |

- The two rewards that stood on those levels moved down one: 100 coins to level 29, the Neon Skyline card art to 59. The migration moves a claim already made with its reward, so nothing is offered twice and the character is still there to claim.
- The Shop's three are on the Characters shelf every day. They are not in the daily four: an eighth Legendary there would take each one up to 31 days to return, past the four weeks `shop-check` holds.
- Bank's gleam is bright on the Squad page. In play it is colour alone, at the Captain's own brightness (rule 2 above), so it hardly shows on his dark armour.
- Buying, claiming and equipping go through the economy's own functions, so there is no new economy reason.
- The Squad page says each one's way (`CHARACTER_ROUTES` in `src/lib/squad/squad.ts`; `cast-check` holds it to the catalogue and the pass) and opens it. A player the Shop and pass are not open to yet reads "coming soon".

## Building the art

The scripts are in `scripts/three-art/cast/`; each says how to run it at its top. They need Blender's Python (`bpy` 4.3, from PyPI), numpy below 2 and OpenCV.

1. `pose.py`: the Captain in every view the games draw, from his own source.
2. `suit2d.py`: the signed armour fitted on that pose, as a flat colour picture for each view.
3. `suit3d.py`: the colour of the armour over each corner of the Captain's 3D model. Run it again whenever `captain.glb` changes; `cast-check` fails until it is.
4. `pack.py`: writes `public/captain/cast/<who>/` and `src/lib/arcade/cast/castSuits.data.ts`.
5. `studio.py`: the Squad page's pictures, finished as the signed sheet was.
6. `bun scripts/shots/flat-cuts.ts downhill --cast`: flat Downhill's sheet. Each cut is laid by its anchor where the Captain's lies; it stops if his scale or place there is not the Captain's.

The build beside the signed pictures: `docs/cast/sheets/` (27 December 2026). `6-places-and-prices.webp` is the proposal Joe said yes to; `7-shop-and-pass.webp` is how it was built.

Review pictures: `bun scripts/shots/squad-shots.ts`, `bun scripts/shots/cast-shots.ts` and `bun scripts/shots/cast-stills.ts`.

## Adding a character

Add the line in `cast.ts` (`CAST`), build the art, add the catalogue row in a new migration and in the catalogue file, give its way in `CHARACTER_ROUTES`, then run `cast-check` and `cast-db-check`. Nothing else names a character.

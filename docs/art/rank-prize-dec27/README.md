# Joulz competition art · 27 December

[Stage 2 · Implemented mapping, comparisons and checks](stage-2/README.md) · [Round two · Four revised families](round-two/README.md)

## Stage 1 archive

These are the original Blender Cycles studies and component proofs. The inventory below describes the app before Stage 2.

|Decision|A|B|
|---|---|---|
|[Ranked ladder](ladder.png)|Wings. A broad shield grows fins, then a crown and a luminous rim.|Orbit. Crystal faces sit inside different cut rings. The top ranks acquire a second perimeter.|
|[Tournament collection and shelf](cups.png)|Chalice. A fluted bowl, enamel collar, black plinth and lid for gold.|Prism. A suspended bolt with rising metal blades. The championship gains a halo.|

I favour Wings and Chalice. The increasing wingspan survives the player chip, and the cup stays recognisable at the end of a shelf. Orbit has the most distinct early silhouettes. Storm and Lightning lose some of their perimeter detail at 16 px. Prism’s bronze and silver depend more on colour at shelf scale.

[Podium, medals and divisions](details.png) · [Placing discs and ties](places.png) · [Weekly and room share studies](share.png)

## Promotion

[375 × 667](forge-375.png) · [390 × 844](forge-390.png)

Actual Chromium frames from the batch’s moment-stage comparison page. Each row uses the same Volt I to Surge III fixture at 1,220, 1,460 and 2,140 ms. The browser supplied each study in place of the two image requests, including on the card. The seven cracks, flash at 1,330 ms, sparks, ring, reflection, hall colour, type, card and timing follow the existing scene. The short screen has a 180 px picture and lower title offset, the tall screen a 220 px picture. The studies fill more of the picture than today, especially Orbit at the floor line. The scene shows the light breaking through and a burst, without physical shard meshes. These are viewport captures, with no device testing.

## Inventory first

[Native tier files](current-ranks.png) · [Native prize files](current-prizes.png) · [Current component sheet](current-marks.png) · [Dimensions and byte counts](assets.md) · [Source and style index](sites.md)

The source review started at b08642fe5 and the branch includes 1a7d8c327. Units below are CSS pixels unless the row names a canvas or file. The two native sheets are 1:1. Open at 100% for the small rows. The marks sheet mounts batch components and SVG geometry in a comparison fixture. Its shelf row deliberately shows all seven sample pieces without the count. The live list takes at most five. The season label and tall cups can clip in that fixture’s 48 px row. The proposal shows five pieces with the art fitted inside the row. Verify with real counts and long season marks after selection.

|Surface|Drawing and size|
|---|---|
|Ranked and Home|RatedHome and PlayerBanner use 76. StandingPanel reuses the rank panel. TierLadder uses 40 for you and 56 for each rung. ProfileRating and the career overview give the rating in text. CareerRatingBox includes the tier in its spoken label. MatchReport uses 36.|
|Placement and results|UnplacedEmblem is a sealed 42 × 49 SVG on RatedHome and VsFace. PlacementBoxes on Ranked, results and profile are five 44 px cells. Career placement pips are 44 high and fluid. The result uses 44, placement reveal 176. VsFace and MultiScreens use 28 for placed seats. Match found also carries the mini-card emblem through ratedSeat and the found scene.|
|Emblem geometry|Spark, Charge, Volt, Surge, Storm and Lightning have 503 × 578 files. Top 500 has both 503 × 578 and 64 × 80. Art.tsx maps a 200 × 230 image over a 140 × 164 box. For width W the picture spans 200W/140 by 230W/140. RankEmblem defaults to markers off. Top 500 maps to Lightning plus a separate flag for the large render. Direct card, feed, stage and board paths can use the small file.|
|Division and movement|III, II, I light one, two, three diamonds in a 120 × 14 viewBox drawn at max(36, round(0.4W)). Lightning’s optional rank uses max(11, round(0.093W)) text. The ladder’s floors and rank progress bars remain live. TierMoment and rank.tsx draw a 150 square on division up or demotion with three 46 × 9 bars. Promotion uses 180 below 700 high, otherwise 220. Old scale reaches 1.06, new starts at 1.5. The after card and reflection use the same art.|
|Player identity everywhere|PlayerCards and paintCard serve rooms, career, versus, results, TV, stage, tournaments, leaderboards and shares. Full card uses 36 × 44 times width/320. Mini uses 36 × 44 times width/300, with the row fit multiplier on constrained frames. Mini heights 40, 56, 72, 96, 112, 150 and responsive variants show the emblem from 56. Chip 16 × 20, band 22 × 28 from 180 wide if the name fits. Legacy PlayerCard strip 18 or Top 500 at 16 × 20.|
|Boards and places|BoardList slim tier 20 square, Top 500 16 × 20. Place, slim and pinned rows use 22 medals, board podium 36. Normal place column 40, slim minimum 52, final rows minimum 57. Shared places use an equals tag or prefixed number. Multi results use 36 medals and 24 wide coloured places. ResultsHead has a 70 × 68 place tile.|
|Rooms and TV|StandingsRow, RoundResultsTable, Podium and WinnerScene use 22. TV uses 22 and 64, with separate CSS steps. Medal widths 22, 36, 64 use 120 × 140 art. Place 4 onward uses live digits. PodiumAwards uses four 36 square medallions. WinnerScene lights the championship image and a matching sweep mask at 146 or 196 high.|
|Podium blocks|Podium, WinnerScene and BoardList stretch the three backgrounds to their column width at 640 × 324, 281 or 237 proportions. WinnerScene divides column width less 32 padding and 16 total gaps by two or three, rounded down. A 320 wide three-seat finish gives 90. The score inset is 8% left and 21.8% right. The medal and text are separate.|
|Tournament and profile|TournamentsStrip gold 44. Event prizes and PlatePodium medals 22, fallback face 56, ordinary event and BigEventLive places 32 wide. Profile and tournaments use PlaceDisc at 36. Shelf takes season 44, trophy 48, medal 36 in order. Cabinet takes season 48, trophy 56. Only bronze, silver and gold are award kinds. Championship is show art. Trophy default widths are 80, 94, 112, 176.|
|Share canvases|Room loads medals from SVG at 160, draws at 80 above 280 wide WebP blocks. Series loads the gold SVG at 460 and draws at 230. Weekly asks emblemRender for the tier, draws 820 wide inside a 600 high clip and falls back to a rank number. A top500 key thus enlarges 64 × 80. Both proposed weekly proofs fit a 560 square inside the window. Raw square studies at 820 would clip.|
|Other appearances|FeedRows 32 and FeedSheet 84. WelcomeNext Spark 60, Volt 82, Lightning 146 design units. SeasonSection and notice 36, default 40, history 48. Season Top 500 uses Lightning with the season and TOP 500 label. Dev-design shows 150, 64 and 28 emblems, default and 56 cups, all medal sizes and ties. MotifsShowcase uses 96 emblems and cups, 64 medals.|

## Related pieces outside the core awards

- Fastest, perfect, comeback and close medallions, the sealed placement shield, season labels, earned frames, card art, titles, rated and tournament achievement badges, cabinet freshness light, victory sweep, celebration effects and Top 500 small-file fallback. Keep their identities separate.
- Category Cup and Championship event icons are navigation art. TournamentArt uses 40, 44 and 52 in the hub, 56 in rules and 64 on event and Home. Daily board, navigation trophy, trophy hero and onboarding kit are related illustrations. The tournament, nav and settings builders generate those independently.
- The shelf is CSS and live pieces. The room podium, tournament podium and TV podium have different layouts. The profile and event number discs, placement boxes, progress bars, career movement triangles, tie marks and fourth-place numerals have no standalone prize file.

## Handoff after selection

The production routes are scripts/identity-art/badge_build.py and publish_rewards.py for emblems, trophy_build.py and publish_trophies.py for trophies, medals, awards and blocks. Preserve the content hashes, art boxes, existing fallbacks in design/art/markup.ts and the independent canvas paths in lib/share/cards/art.ts. Use assets.md as the size baseline. The review PNGs are outside those pipelines. Small files need their own framing, especially Top 500. Check the 48 px shelf and weekly crop before exporting. No screen checks or builder runs belong to this picture-only diff.

# Joulz prizes · Round two

[Open the collection](collection.png) to see how the pieces sit together. Read across a row for one family, or down a column to compare the same prize. Joe can mix pieces across rows.

|Family|Ranked|Trophy|Medal and award|
|---|---|---|---|
|A · Flight|The shield gains metal fins, then a crown and a hot rim.|The fluted cup has swept handles and a dark bolt inset.|A precision-cut rim surrounds a deep enamel face.|
|B · Orbit|A bright ring locks around a different crystal shape at each tier.|Metal blades carry a suspended prism.|The outline changes by place and by achievement.|
|C · Velocity|The bolt stays central while the side blades climb.|A jewel floats above an open bowl.|A winged shield, chevron ribbon and slanted place marks carry the racing theme.|
|D · Regalia|A crowned seal gathers laurel leaves and a gold halo.|Laurel handles wrap the cup and a purple collar marks the championship.|Ceremonial crowns, leaf edges and bright metal rings.|

My favourite combination is Flight for Ranked, Regalia for the cups, Velocity for the medals and podium, and Orbit for the awards. Flight keeps a recognisable shield while the centre changes. Orbit gives each achievement a distinctive outline at 36 px. The compact versions simplify the fine edges. At 16 px the colour and outline carry more of the distinction than the smallest details inside Storm.

## Compare today with A, B, C and D

|Set|Comparison|Native pixels and small proofs|
|---|---|---|
|Ranked|[The ladder](r-ranked.png) · [Compact models](small-ranks.png)|[Spark to Surge](native-ranks-1.png) · [Storm to Top 500](native-ranks-2.png)|
|Divisions|[III, II, I](v-divisions.png)|36 px strip under each enlarged example|
|Medals|[Ribbon and face](m-medals.png)|[128 × 149 and 22, 36, 64 px](native-medals.png)|
|Cups|[Four trophy kinds](t-trophies.png) · [Shelf at three widths](shelf.png)|[Native trophy boxes](native-trophies.png)|
|Podium|[Three steps](p-podium.png) · [Placing discs](d-place-marks.png)|[640 px blocks and 90 px steps](native-podium.png) · 36 px discs on the marks sheet|
|Awards|[Fastest Finger, Perfectionist, Comeback Kid, So Close](a-awards.png)|[96 and 36 px](native-awards.png)|
|Promotion|[375 × 667](forge-375.png) · [390 × 844](forge-390.png)|Full viewport columns at the crack, landing and reveal|
|Share cards|[Weekly, room and series](share.png)|Weekly window at half scale, medals and cup at canvas scale|

Use 100% zoom for the actual-size rows. All new prize objects are original Blender Cycles renders. The studio shader uses surface normals and position to create the metal and glass highlights. The glow comes from the bright pixels of each render. The tiny rank models have their own geometry. The score, tie mark, season label and disc numerals sit over the art.

## What the pictures test

- The four ladders keep copper, blue, gold, mint, violet, cyan and rose from the first pass. Flight and Orbit progress from a four-point spark to charge bars, a bolt, rising chevrons, a vortex, twin bolts and a crown. Regalia uses a gem for Charge. Velocity explores a shared bolt.
- The shelf examples fit a 48 px row at page widths 320, 375 and 390. Both current and proposed pieces use the same fitting study. The label gets its own line. The samples reserve room for the count and show whole prizes. These are layout studies. The actual batch shelf still needs its season-label fit checked during integration.
- The weekly comparison reproduces today’s small Top 500 file enlarged into the clipped window. Proposed art uses the large source inside a 560 px square in the 600 px window. The existing crop is visible in the Today row only.
- Chromium captured the batch’s promotion comparison page at f5cc514be. Each frame uses the same Volt I to Surge III transition at 1,220, 1,450 and 2,140 ms. The new images were substituted only in the capture browser. A 450 px picture inside a 512 px square leaves clearance during the landing. The mini card in these frames shares the stage image request. The separate compact models are on the compact sheet.
- Local review checks passed for transparent edges on 140 source renders and their glow composites, and for 1,668 fit cases covering the reviewed boxes and representative responsive sizes. These measure the pictures and sample labels. Actual page layout, long live values, theme checks and physical devices remain for implementation.

These are the round two studies. [Stage 2](../stage-2/README.md) shows the selections in the app.

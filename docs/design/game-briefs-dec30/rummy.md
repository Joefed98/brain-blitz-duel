# Rummy Rush

[#4 of 119](README.md) · Cards & Board · `rummy`

Keep a hand with several ways out when the next draw disappoints.

**Three pillars**  Flexible melds · visible information · discard discipline

**Normal · 200**  Combined cards 140 · Turn par 60. 90 s.

**Estimated edge of 0–10 / 200**  One saved turn over par buys five. On 24 seeds both bot medians were 200 despite averaging 38.1 and 28.8 seconds. Lower quartiles were 190 and 195. A six-card timeout trails par by 80.

**In play**  Tap stock or discard, then a loose card. Automatic grouping makes seven cards legible but solves the most visible part. Keeping two open ends matters, yet a blind draw can vindicate a poor discard.

**Keep out**  A hidden-stock lottery or a test of dragging cards into tidy rows.

**Changes in order**

1. Move this version to Practice and replace blind draws with an open draft.
2. Let players pin alternative groups and preview what a discard breaks.

**Rebuild options, preferred first**

- **Open river.** Take one of three face-up cards and return one to the river. Experts keep two suits live across the visible refill. 140 melded + 60 turns against exact par.
- **Contract sprint.** Allocate a visible queue to three overlapping contracts, locking one group at a time. Experts reserve the shared seven until the final split. 150 contracts + 30 unused cards against par + 20 time on completion.

[Stage](../../../src/puzzles/rummy.tsx) · [Intent](../../../docs/gameplay/games/rummy.md) · [Rules](../../../docs/arcade-standard/rummy.md) · [Cards](../../../src/lib/arcade/cards/rummyLevels.ts)

### 30 December · presentation on revision 2

A saved loss keeps the loose cards face down. The answer detail identifies those cards and lets players scroll every discard, its source and the number in groups. The hidden stock, open discard and turn par stay in place pending an agreed card. [Measurements and pictures](../../audit-dec30/perfect/rummy.md).

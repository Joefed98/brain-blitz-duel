# Swish (`bintoss`): first gallery

Sports. Coming back as 3D trick shots (Joe's decision, 18 Dec 2026). Proposed on a new stamp (`binRev` 10); binRev 1 to
9 rounds replay and score exactly as today (`docs/arcade-standard/bintoss.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

binRev 9: ten throws in 60 s at a boardwalk fairground, a main bucket and a far bucket on throws 1 to 6, winds, slides,
narrowing, hoops over the buckets, spinners on three throws. Drawn in 2D: a galvanised bucket on a seaside boardwalk at
sunset, a baseball. Parts: buckets 130, far buckets 36, hoops 24, all ten in 10. Kept: ten throws, the galvanised bucket,
the baseball, the boardwalk at sunset, the drag-and-release throw. New: every throw is a set-up of items to bank off.

## Rules

- **Ten throws, 60 s.** Each throw is a set-up, dealt from the room seed: the bucket and one to three items placed on the
  deck, the same for everyone in a room.
- **Items** each show their value in the world and behave their own way:
  - **Glass shelf** (×2): doubles the throw's bank points, but cracks after one bank; a second bank off it drops the ball.
  - **Rubber pad** (+10): bounces hard (the ball leaves faster than it came).
  - **Desk fan** (+15): pushes the ball sideways while it is in the fan's stream (wind lines show the stream).
  - **Books** (+5) and **crate** (+5): plain banks, and the crate blocks a straight throw.
- **A basket** is the ball dropping inside the bucket's rim. A basket that touched items first scores their values as
  bank points (glass doubling what came before it).
- **Called shot**: before throwing, tap Call and pick the item you will bank off. If the ball banks off it and drops in,
  the call pays (below). A call missed costs nothing.
- **Moving items** on harder levels: a shelf that slides on a rail, a fan that swings, a bucket on a rolling cart, each
  on a seeded path read by the round tick.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): items are fixed collision shapes with integer restitution,
the fan's push is a fixed integer acceleration inside a box.

## Controls (phone)

Drag back from the ball and let go (direction and length set the throw); shown by the coach on the first throw (frame
01). The controls bar holds the **Call** switch: No call, or one of this set-up's items (each a 44 px segment), and a
one-line hint. Computer: drag with the mouse; number keys pick the call.

## Scoring (200)

| Part           |     Max | How it pays                                                                          |
| -------------- | ------: | ------------------------------------------------------------------------------------ |
| Baskets (core) |     100 | 10 a basket                                                                          |
| Bank points    |      50 | the sum of the items' values on baskets (glass doubling), straight line, full at 120 |
| Called shots   |      35 | 7 a called bank sunk, up to 5                                                        |
| All ten        |      15 | every one of the ten throws in                                                       |
| **Total**      | **200** |                                                                                      |

A bank is also a basket, so a feature never costs core. No input scores 0. To be proved before any build: a flawless run
(ten baskets, five called banks, 120 bank points) reaches 200 on every dealt deal through the server replay (Joe's
standing rule); the deal must place at least five callable banks that also allow a basket.

## The signature mechanic

**Reading the set-up and calling the bank.** Every throw is a small physics puzzle: which item gets the ball there, what
will it do to the ball (double, bounce, push), and is it worth calling. The items' different behaviours are the game.

## Levels

| Level  | What it adds                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Easy   | One item a set-up, no glass; a long aim guide shows most of the throw; the bucket stays put                                                 |
| Normal | Two items a set-up; glass, rubber pads and fans; calls pay; a short guide                                                                   |
| Hard   | Three items, one of them moving (a shelf slides on a rail, the fan swings); the guide shows only the first part of the throw                |
| Expert | The bucket rolls on a cart; items work in combos (call two banks in order); bank points count only on a called shot; no guide past the hand |

Each step adds something to read (moving items, combos, a moving bucket), not only less time.

## Joe's eight points

1. **Easy to learn, hard to master**: drag and let go; mastery is reading each item's behaviour and calling combos.
2. **Mechanically distinctive**: items with different physics, each showing its value, are the one defining feature.
3. **Skill not luck**: every set-up is seeded and fully shown; the same throw always does the same thing.
4. **Harder levels add complexity**: moving items, a moving bucket, combos and call-only bank points.
5. **Satisfying to improve at**: a called glass-to-bucket shot is a trick shot you can learn and repeat.
6. **Replayable**: ten new set-ups every deal, from a bank of item layouts.
7. **Visually distinctive yet Joulz**: the boardwalk at sunset with pier lights and a ferris wheel, the galvanised bucket
   and the baseball kept from today; Joulz header, reveal and gold only for the score and a made call.
8. **Competitively engaging**: each throw is a decision (call it or play safe), and the last throw's call can swing a
   room.

## Risks

- Several item behaviours need clear tells before the first throw: values and the fan's stream are shown, but how hard
  the pad bounces must be learnt. A short ghost on Easy helps.
- A set-up bank must be proved: every dealt set-up needs at least one callable bank that also makes a basket.
- Glass that cracks may read as a trap; the crack and its "×2, cracks after one bank" line must be unmissable.
- Item clutter on a 375 px phone: three items plus the bucket is the most a set-up can hold.
- 3D on low-end phones: the 2D renderer stays as the fallback (docs/three-engine.md), with items drawn in 2D too.

## Look

A boardwalk games booth at sunset: weathered planks, a white railing, a red and white striped canopy edge with bulbs,
the sea and a pier with lights beyond, a ferris wheel against the sky. The galvanised bucket and the baseball stay. Win:
the tenth throw, called and sunk, the bucket's rim lights gold, sparks rise and the bulbs blaze. Loss: the glass cracks
on its second bank, the ball rims out onto the deck and the boardwalk dims under a red edge.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Swish was one of the strong four: polish only, no redesign.

- **Sky.** The large plain sunset now has long cloud banks with lit undersides and a few gulls, so the top third reads as
  an evening over the sea instead of a flat gradient.
- **Light.** A string of warm bulbs runs along the top rail; it brightens on the win and goes out on the loss.
- **The call, made visible.** The called item now carries a gold reticle on its bank spot and a gold "Called" tag, so
  the signature mechanic (call your bank, then hit it) is read in the world, not only in the controls.
- **375 px crowding.** Hard and Expert show a full tag only on the called item; uncalled items show their value alone
  ("+5", "×2"). Hard's fan moves to the right front, clear of the books, with a dashed arc for its swing. Expert's combo
  tags read "Called +15" then "Then +10".
- No rule or score change: the parts still sum to 200 as above.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fixes:** none beyond the round 2 pictures.

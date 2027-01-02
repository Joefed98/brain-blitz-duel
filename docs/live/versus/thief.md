# Word Thief, live for two (`thieflive@1`)

One heap of letters that keeps growing, and two players' words lying open on the table. Every word on it can be taken, by turning it
into a longer one. The solo Word Thief (`thiefRev` 2) is untouched.

## The match

- **Letters arrive** in the middle of the table, the same ones for both: eight to start, then one every two seconds. The middle holds
  fourteen; when it is full, the letter that has lain longest goes.
- **Make a word** of three letters or more from the middle (four on Hard and Expert): it is yours and lies on your side.
- **Steal a word:** use all of its letters and at least one from the middle, mixed up, to make a longer word. CAT and an R make
  CART; CART and an E make TRACE or CRATE. The word moves to your side, and the other player no longer has it.
- You may do the same to **your own** words, to make them worth more and harder to take.
- **Only adding on the end doesn't count** (TRACE, TRACED), as in the solo game. **No word can be made twice** in a match.
- **A seven-letter word is safe**: nothing longer can be made, so it is locked away for its owner.

| letters | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- |
| points | 1 | 2 | 4 | 6 | 9 |

Your points are the words on your side. So a steal hurts twice: CRATE made of their CAT is 4 up for you and 1 down for them.

- **A word that isn't one** (or doesn't fit the letters) locks your Enter for a second and a half. It costs no points.
- **Just too late:** a word whose letters the other player has just used is late, not wrong, and locks nothing.

## How it is won

First to **24 points**, or the most after **90 seconds**. Level at the end is a **draw**; in a room's last round with the room level
too, play goes on and the first to be ahead wins, for 30 seconds at most.

## Why neither seat has an edge

- Both see the same middle, and each has their own words nearest them. Nothing in the rules knows one seat from the other.
- A word counts from the moment Enter was tapped, for up to 0.3 s of a slow line.
- Two words in the same sixtieth of a second both stand if there are letters for both. If not, the longer one does; then the one of
  whoever is behind; and if that is level too neither, and nobody is locked.

## Reading it with two people acting at once

- From the top: their words, your words, the word you are stealing, the loose letters, and the word you are making by your thumb.
- **Words keep their place.** A word that is stolen leaves a gap that closes only when the next word comes. It flies across the table
  as its letters turn round, in the taker's colour: you see what was done to your word.
- Tap a word to start from it: its letters go down to your line at once, and those you still must use stay lit. So stealing is one
  tap, the new letter, and the order.
- If a letter or a word you were using goes, only that part of your line is taken back, and it says who took it.
- Seven letter words have a gold edge.

## The round's score

**200 × points ÷ 24**, at most 200. The winner takes the higher score, as in every live game.

## Improved on the first idea

*"You build words and steal the other player's by changing them"* is the whole game here. Added to it: words you may improve yourself,
so that defending is something you do; the safe seven; and no points off for a wrong word, as being robbed is loss enough.

## Words a phone may know

The solo game never sends its word list to a phone. In a live match the phone has to know at once whether a word counts, and so does
the live server. It carries **fingerprints** of the 5,890 words (one number for each, 24 KB), made so that the words can't be read
back out of them. Somebody who already had a dictionary could find out which of its words count here, which they could also do by
trying them in the solo game.

The coming letters are worked out from the match's seed, which the phone is sent. So a changed app could look ahead, as in every
live game. In the solo game it can't: there the server gives each letter out as it comes. Ranked play deals no live Word Thief.

## With more than two players: no

See [thief-many.md](thief-many.md).

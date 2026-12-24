# Tempo (`beat`)

Arcade · Retro · 75 s clock · Easy, Normal, Hard, Expert · written for `beatRev` 16 and the signed December look

## 1. How to play

**Goal:** Tap the notes in time.

**Intro line:** Tap a lane as its note reaches the line.

**Controls**
- Tap a lane as its note reaches the line.
- Long note: hold it to its end. Arrow: flick that way. Two joined notes: tap twice.
- When the two panels light up, tap the left half for Standard or the right half for Advanced.

**Score well**
- Closer to the line is better: Perfect pays all of a note, Good three quarters, OK a quarter.
- Advanced has more notes but pays up to 10 a part. Standard pays up to 6.
- Let go of a long note as its end reaches the line.
- Always choose. If you do not, you play Standard with one note missed.

**Scoring:** Shared notes 150, by your timing. Choices 50: five of them, each up to 6 on Standard or 10 on Advanced.

**Levels**
- Easy: 3 lanes, the fewest and slowest notes, wide timing.
- Normal: 4 lanes, and a fifth from the Instrumental.
- Hard: 5 lanes, busier, faster, tighter timing.
- Expert: 6 lanes, the busiest parts and the fastest notes.

**On a computer:** F, Space, J for three lanes; D, F, J, K for four; D, F, Space, J, K for five; S, D, F, J, K, L for six. Left and right arrows flick the last lane you pressed.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 2: a double is two joined notes now, and there are no dots.
   - Old: "Hold tails, swipe arrows, tap twin dots twice."
   - New: "Hold long notes, swipe arrows, tap joined notes twice."
2. Out of date: Help line "Double taps": the same.
   - Old: "Double taps: two notes with white dots, close together in one lane. Tap both."
   - New: "Double taps: two notes joined by a bar in one lane. Tap both."
3. Out of date: Help line "Tail notes": the note is one long block now.
   - Old: "Tail notes: press as the head reaches the line and let go as the tail does. Both ends must be Perfect for Perfect, or within Good for Good; otherwise it is a miss."
   - New: "Long notes: press as the front reaches the line and let go as the end does. Both must be Perfect for Perfect, or within Good for Good; otherwise it is a miss."
4. How line 3: the panels are named on the screen, and the tap goes on a half of the screen.
   - Old: "Two cards? Tap blue: easy. Gold: more points."
   - New: "Two panels? Tap left for Standard, right for Advanced: harder, more points."

**Checked against:** `src/lib/arcade/beatSong.ts`, `beatSongTuning.ts`, `beatSongs.data.ts`; the look branch's `beat.tsx`, `beatSignal.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 17 s, then loops. It plays the first bars of Pixel Rush, a track anyone can pick in Practice.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Tap | Two single notes come down. The thumb taps each lane as its note meets the line and Perfect shows | Tap as the note meets the line | 3 |
| 2. Swipe | Plain notes, then arrow notes. The thumb flicks left, then right, as each arrow meets the line | Flick the way the arrow points | 3 |
| 3. Hold | Two long notes. The thumb presses at the front and lifts at the end | Hold a long note to its end | 2 |
| 4. Double | Two joined notes. The thumb taps twice in the same lane | Joined notes: tap twice | 3 |
| 5. Choose | Standard and Advanced light at the top. The thumb taps the right half, Advanced stays lit and its busier notes begin | Right half: harder, pays more | 6 |

Hard and Expert add: more lanes, more notes at once and notes off the main beat. No new rules.

**Needs:** one new recording on `beatRev` 16, one take: the first 17 s of Pixel Rush on Normal. There is no bundled demo today; the intro shows a still. The demo needs the track's sound or must read well silent. It draws the thumb marks and swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/beat.md`)

None.

## For Joe

Nothing.

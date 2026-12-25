# Party games, December 2026

**Rounds 2 and 3 replace this: [the eight arena games](round-2/README.md), [the finished look](round-3/README.md), and [who you play as](characters/README.md).** Joe wants action games on the TV. Tall Story, Big Talk, Loudspeller and Same Boat are dropped; Join the Storm and Ring Out carry on. What follows is round 1, kept as it was.

Ideas and mockups only: no app code. Open `index.html` for everything (all 35 ideas, the six concepts, storyboards, the Party Night, the live-server list).

## Ranking

1. **Join the Storm.** Being out is the best part. It works with 3 and with 12, needs no contact, and grows out of a game the app already has. The end of a front is nearly always one against all.
2. **Tall Story.** The most talk for the least building: no arena, no physics, and every game in the app is a new hand. It is second only because a room that will not lie gets less from it.
3. **Big Talk.** Joe’s best layer, and it turns the catalogue into the content. Third because it needs about ten short dares made and tuned first.
4. **Loudspeller.** The best team game here for a mixed crowd. Fourth because it needs four people and a shared language, and loses half its charm without voices.
5. **Same Boat.** The biggest laugh in the first ten seconds. Fifth because it leans on the phones’ clocks agreeing, and online it loses the shouting.
6. **Ring Out, on the count.** A good, tense game and the easiest of the arena ideas to get right. Sixth because it is the closest to things people have already played.

**Prototype first:** Tall Story, then Join the Storm. Before either, one small test: Hundred Metres with 3 to 16 lanes. Dated taps, no contact, no secrets. It shows the seats and the TV work, and Party Night gets an opener.

**Ring Out as the pilot:** I would not make Ring Out the pilot. As a live shoving game it asks the live server for its four hardest things at once: up to 16 in one field, bodies colliding, a TV with its own delay, and what to do with people who are out. If it feels bad we will not know which of the four did it. And the plan’s own notes say disputed contact is not proved even for two players yet; Puck Rush is there to prove it. Join the Storm asks for one of those four (16 in one field) and has an answer for the last (the people who are out are the game). It also looks like Joulz, because it is The Storm. If Joe wants Ring Out early all the same, build it “on the count”: then it needs sealed aims, which Tall Story needs too, and no contact in real time.

## Contact sheets

- [Join the Storm](sheets/storm.jpg)
- [Tall Story](sheets/tall.jpg)
- [Big Talk](sheets/talk.jpg)
- [Loudspeller](sheets/loud.jpg)
- [Same Boat](sheets/boat.jpg)
- [Ring Out](sheets/ring.jpg)
- [Party Night](sheets/night.jpg)

## Notes

- The app has 108 active games (131 with the retired ones), as the brief says. Flash was retired on 24 December.
- In a Mixed room use Placings, which new rooms already default to. Party scores spread wider than puzzle scores, and points by place takes that away.
- The TV show session (branch claude/tv-show-mockups-dec24) owns the host, the stage and the announcer. The stage, bulbs and Captain captions here are stand-ins; where the two differ, use theirs.
- No trade mark register has been searched for any name here. Big Talk, Ring Out, Bluff and Spitfire are the ones I would check first. Joe’s adviser should clear every name before it is used.
- Nothing here has been played by people. The numbers (points, seconds, how many strikes) are first guesses to be tuned.

## Rebuilding

- `node source/capture.mjs [game[/frame]]` draws the frames with the pre-installed Chromium and fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
- `node source/build.mjs` packs the frames to WebP and writes `index.html`, this file and the sheets. The words are in `source/content.mjs`.
- `assets/` holds copies of the app's own tokens, font (Archivo, OFL), Captain Joulz and medals.

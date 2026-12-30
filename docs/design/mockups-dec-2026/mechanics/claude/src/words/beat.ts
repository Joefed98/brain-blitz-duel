import type { Words } from "../words";
export default {
  id: "beat", name: "Tempo", rank: 34, group: "Retro", strong: true,
  played: "A strong game. It is in time, it looks like a concert, and choosing the harder part is a real choice. What it asks for is always the same thing, though: hit the note when it arrives. A musician does more than that. These add three things that musicians do: make something up, slide, and play from memory.",
  ideas: {
    a: {
      title: "Your break", size: "Bold", line: "The band stops. Eight beats, an empty road, and you play whatever you like. Then it comes back, and you have to play it again.",
      frames: ["The road empties. Only the beat is left.", "Play anything. Each note flies away up the road.", "The busier you make it, the more it is worth.", "Last one on the bar line.", "Here it comes back.", "You wrote it. Now play it."],
      does: "Once in each half of the song the notes stop for eight beats. Every tap you make on or between beats is sent up the road and comes straight back as the next eight beats.",
      master: "A good player taps four easy beats and plays four easy beats. A master writes the hardest thing they know they can do, with both hands, and has practised it.",
      score: "The two breaks take the place of two of the five choices, 10 points each. Six clean notes or more fill a break, so 200 is there for anyone who can play six back.",
      modes: "In an attack game your break comes down your rival's road, not yours. As a live match you trade breaks, each a little harder than the last.",
    },
    b: {
      title: "The slide", size: "Middle", line: "One long note that will not stay in its lane. Follow it with one thumb and keep playing with the other.",
      frames: ["A ribbon is coming, and it wanders.", "Get your thumb on it as it lands.", "Follow it across while the other hand plays.", "Your hands cross.", "And uncross.", "Let go on the last beat."],
      does: "Hold where the ribbon lands and slide along the keys to stay on it. Ordinary notes keep coming beside it.",
      master: "A good player follows the ribbon. A master has read it a beat ahead and starts each turn early, on time with the music, so that the free thumb is already waiting on the side the ribbon is about to leave.",
      score: "Each beat on the ribbon counts as one note of the shared 150, by how close you are to its middle.",
      modes: "A race on the same song. The ribbon is where two perfect players come apart.",
    },
    c: {
      title: "By ear", size: "Modest", line: "You have just played it. Now the lights go out, and you play it again.",
      frames: ["A short phrase. Listen to it.", "Four notes. Got it?", "Lights out. Only the beat.", "First one, right where it was.", "Third. It lights up behind you as you go.", "All four. The lights come back and the song goes on."],
      does: "Twice in the song a four-beat phrase repeats with the road dark. The sound of it is the only help. Notes you hit light up where they were.",
      master: "A good player remembers the lanes. A master remembers the tune, and has worked out that the tune and the lanes go up and down together, so they can play it even when the second time has one note changed.",
      score: "Notes in the dark are worth double towards the shared 150, and there are eight of them. With the sound off a dim pulse in each lane takes its place, worth the same.",
      modes: "As a live match on one phone each: one plays it, the other has to answer in the dark.",
    },
  },
  pick: "a",
  why: "It is the only one where two players on the same song play something different, and it is their own fault. You will hear people say \"listen to this\", and that is what the game is missing. By ear is nearly free to build and would go in beside it.",
  chose: "Everyone still gets the same song and the same eight empty beats. What a player taps there is part of their recorded input, so the server can build and grade the returned notes from it.",
} satisfies Words;

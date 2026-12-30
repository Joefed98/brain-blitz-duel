import type { Words } from "../words";
export default {
  id: "wavefront", name: "Wavefront", rank: 49, group: "Retro",
  played: "The linked leaders are a proper idea, and the mothership is a treat. In between, the ship slides left and right along the bottom, as ships have since 1978. Dodging and shooting ask for the same thumb, and the safe place is always the same place. The ship needs somewhere to go.",
  ideas: {
    a: {
      title: "Get behind them", size: "Bold", line: "Flick up and fly through the formation. Their backs have no shields.",
      frames: ["The shields turn everything away from the front.", "Flick up, into the gap you made.", "Through, and out over the top.", "They are looking the wrong way.", "Now they are turning. One column more.", "Flick down and out, before they fire."],
      does: "Flick up and the ship climbs through any empty column, turns over and flies along the top, shooting down. The formation takes a second and a half to turn round. Flick down through a gap to come home. Hit a ship on the way and you lose a life.",
      master: "A good player goes over when a column happens to be empty. A master makes the gap on purpose, goes over just as a barricade is let off below, and is home as they turn, so that they are always facing the wrong way.",
      score: "The same parts: waves 150, gunship 20, mothership 20, speed 10. From behind every hit counts double, so 200 needs fewer shots and more nerve.",
      modes: "The live match: one player above, one below, and the formation between you turns to face whoever fired last.",
    },
    b: {
      title: "Take the leader's ships", size: "Middle", line: "Shoot a leader and its light falls. Catch it, and the ships it led are yours.",
      frames: ["One leader, and four ships on its lines.", "Down it goes. Its ships are lost without it.", "Get under the light.", "Caught. They answer to you now.", "Five abreast.", "That is a whole row in one go."],
      does: "Catch the light before it leaves the screen and every ship still on that leader's lines turns, flies down and takes its place beside you. They fire when you fire. Each will take one hit for you.",
      master: "A good player shoots the leader first, always. A master picks off the ships they do not want, leaves the four in the best places, and takes the leader when its light will fall somewhere they can live.",
      score: "Waves 150 as now, and a ship that joins you counts as dealt with. Gunship 20, mothership 20, speed 10.",
      modes: "The attack game: whatever is still flying beside you when a wave ends goes to your rival's screen, against them.",
    },
    c: {
      title: "Thread the fire", size: "Modest", line: "Let their fire pass within a wing's width and it fills your blast. Three near misses, and it is ready.",
      frames: ["Blast nearly empty, and fire coming down.", "Lean in. That one went past the wing.", "And that one, on the other side.", "Three. Full.", "Lift.", "Leader and all."],
      does: "Drag as now. A bolt that passes close without touching fills a third of the ring. Holding still to charge has gone. You charge by flying.",
      master: "A good player picks up a near miss while dodging. A master sees a volley as three charges in a row, slides through it and lifts under the leader with the ring just closing.",
      score: "The same parts and the same totals. What it changes is speed: a player who threads has a blast every four seconds, not every ten.",
      modes: "In a race on the same attacks, everyone has the same bolts to skim. Who dares get closer?",
    },
  },
  pick: "a",
  why: "It gives the oldest shape in arcade games a second side. The gap you shoot becomes a door, and every trip through it is a decision with a clock on it. It is also a thing you would show somebody. Threading the fire is small, and I would put it in whichever one is built.",
} satisfies Words;

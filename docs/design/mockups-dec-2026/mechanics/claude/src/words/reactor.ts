import type { Words } from "../words";
export default {
  id: "reactor", name: "The Reactor", rank: 48, group: "Joulz",
  played: "Handsome, clear, and calm in a way I came to like. Too calm. I hold whichever key matches the gauge that is wrong, and once I had that I could keep it up while thinking of something else. The plant never does anything I did not expect, and I never get to do anything clever to it.",
  ideas: {
    a: {
      title: "Pour one into the other", size: "Bold", line: "Drag from one gauge to another and join them with a pipe. What is too high runs into what is too low.",
      frames: ["Heat is too high. Pressure is nearly out.", "Drag across, from one to the other.", "It pours, and both move at once.", "Two problems, one pipe, four seconds to the peak.", "Now a little pressure into power.", "Straight into the gold stripe as the peak opens."],
      does: "Drag from any gauge to any other. A pipe goes up and they run level while you hold; let go and it comes down. You have one pipe. The keys below still work, slower, and still do what they did.",
      master: "A good player pours to put things right. A master lets heat build up on purpose, because it is stored power, and has it standing ready to pour across the moment a peak begins.",
      score: "The same four parts. More of the gold is within reach, so full marks for electricity goes up from 9,600 to about 11,500.",
      modes: "The live match: two reactors side by side, and one pipe can be run to your rival's. Give them your heat.",
    },
    b: {
      title: "Wind up the wheel", size: "Middle", line: "Circle a finger on the turbine and wind the power into it. Let go when the peak opens.",
      frames: ["Under three seconds to the peak.", "Take hold of the wheel and turn.", "Power goes in. It is earning nothing now.", "Fully wound, and heat is climbing.", "Let go.", "All of it lands at four times the price."],
      does: "Circle on the turbine to store what you are making. It pays nothing while it is stored. Let go and it all runs out in a second, at whatever the rate is then. Let heat over the top while it is wound, and it is lost.",
      master: "A good player winds it just before each peak. A master works out how long a full wind takes and which gauge that peak will strain, gets that one low first, and winds right up to the last tenth.",
      score: "Electricity 100 as now, and stored units count at the rate they are let go at. Systems 60, emergencies 25, no meltdown 15.",
      modes: "The attack game: let go at your rival instead, and their power jumps over the line.",
    },
    c: {
      title: "Hold the breaker in", size: "Modest", line: "When power goes over the line the breaker trips. Put your thumb on it, and it does not.",
      frames: ["Right up against the line.", "Over. Thumb on the breaker.", "Six times, and it is going up.", "The glass is cracking.", "Let go!", "Back under, gold, and it held."],
      does: "Hold your thumb on the line as power crosses it. It pays six times for as long as you hold. The glass cracks as it goes. Let go and it drops back; hold too long and it blows, and the output is off for five seconds.",
      master: "A good player holds for a second, to be safe. A master has cooled the core first, knows it lasts longer when heat is low, and can tell by the cracks when it has a quarter of a second left.",
      score: "The same four parts. Everyone has the same three breakers for the minute, and each lasts exactly as long as heat allows.",
      modes: "In a race, both of you see the other's glass. Who lets go first?",
    },
  },
  pick: "a",
  why: "It changes the plant from a row of separate jobs into one thing with stuff moving round in it, which is what a reactor ought to feel like. Too much of something becomes useful. The breaker is the one I would add straight after: it is small, and it is the only one that makes you hold your breath.",
} satisfies Words;

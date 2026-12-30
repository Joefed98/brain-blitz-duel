import type { Words } from "../_rig/sheet";
export default {
  rank: 18,
  shelf: "Action",
  today: "Stopping the right tank before it fires is a good choice to have to make, and the valley looks the part. But every shell is the same shell and the ground never changes. Once you lead your shots and tap the reload in the green, there is little left to get better at.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Shape the valley",
      line: "Your shells change the ground. Drop a bridge, burst the river bank, and the convoy has to go where you want it.",
      captions: ["Aim at the bridge, not the tanks", "It drops into the river", "They turn back for the other road", "Aim again: the river bank", "The water comes down behind them", "One shell, three tanks stuck"],
      does: "Aim and fire as now. Hit a bridge and it falls, and the convoy takes the next road. Hit the river bank and that road floods. A tank caught in the water stops and cannot fire. The ground stays that way for the wave.",
      master: "Knows which bridge to drop on the first shell, so that two convoys end up nose to tail on the road by the bank, and holds the flood until the last tank is over the river. A good player floods the road as the first tank reaches it and has the others to shoot.",
      score: "Armour 150 and base health 50, as now. A tank stopped by the water counts as beaten, for the same armour as one you shot. Two strong points a wave, the same for everyone, and every convoy could still be beaten by plain shooting.",
      modes: "Live match: you both defend one valley, and the road you cut sends the tanks to your rival’s side.",
      unsure: "Only the bridge and the bank are drawn. The pylon falling across the far road would be the third, and I left it out so that two shells tell one story. The ground mends between waves, so one bad shot does not spoil the run.",
    },
    {
      id: "b", size: "Middle", name: "Burst it yourself",
      line: "Lob a shell high and tap again to burst it in the air, right over their heads.",
      captions: ["Three abreast on the far bank", "Fire: the shell goes up high", "It comes down over the middle one", "Tap: it bursts above them", "Splinters rain on all three", "Two burning, one silenced"],
      does: "Drag and release as now. Tap while the shell is in the air and it bursts there. Burst low and it hits one tank hard. Burst high and it hits everything under it, but lightly. Do not tap and it lands as it does today.",
      master: "Picks the height for the row: high for three scouts abreast, low for a heavy with a medium beside it. The window for a clean sweep would be about a tenth of a second. A good player bursts too early and scratches the paint on all of them.",
      score: "Armour 150 and base health 50. A burst takes the same armour off as shells do now, spread over more tanks, so it saves shells and time and never makes extra points. Tighter rows would come in the later waves.",
      modes: "Race: the same convoys, and you see your rival’s bursts as faint puffs over your own valley.",
    },
    {
      id: "c", size: "Modest", name: "Shoot the shell",
      line: "When their cannon fires, hit the shell on its way in. It blows up in front of you and the base is saved.",
      captions: ["The heavy is about to fire", "Its shell is coming in", "Pull the sight onto it and fire", "Hit: it goes up in mid-air", "The heavy has to load again", "Now it is your turn"],
      does: "Aim and fire as now. An incoming shell can be hit. The closer it gets the bigger it is, and the less time you have.",
      master: "Lets a heavy fire on purpose, takes its shell out of the air and uses the long reload to finish it, while the other shells go on the tank next to it. A good player shoots the cannon off first, and that costs a shell and a wait.",
      score: "Armour 150 and base health 50. A shell you stop costs the base nothing, so the full 50 would still be there after a shot has been fired at you. Their shells would fly a little slower than today, to give you a fair chance.",
      modes: "Attack: every shell you stop sends one at your rival’s wall, and they have to stop it too.",
    },
  ],
  pick: "a",
  why: "It turns a shooting gallery into a place you play with. You stop asking which tank to hit and start asking where you want them all in ten seconds. It sits on top of the 30 December feel branch, where a weak spot is named and a broken part takes two: the bridge and the bank would be two more weak spots, in the ground. Shoot the shell is the one to build for the least work, since the cannons already fire and the gun already aims.",
} satisfies Words;

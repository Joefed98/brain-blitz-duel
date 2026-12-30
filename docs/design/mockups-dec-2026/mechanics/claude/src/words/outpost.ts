import type { Words } from "../words";
export default {
  id: "outpost", name: "Outpost", rank: 6, group: "Strategy",
  played: "The army, the valley and the guns look right. On a perfect run you build in the first minute, upgrade as coins come in, and then mostly watch. The three gun kinds barely need each other, and once a gun stands there is nothing to do with your hands or your nerve until the next wave. The land itself does nothing.",
  ideas: {
    a: {
      title: "Raise the bridge", size: "Bold", line: "Both bridges lift at a tap. You choose where the army stops, and when.",
      frames: ["A column marches for the left bridge.", "Tap: the planks go up and the front stops.", "They bunch up. Tap the mortar.", "Three shells land on the whole column.", "A tank gets on to the bridge. Lift it again.", "Into the river. The right road never stopped."],
      does: "Tap a bridge to raise it for up to three seconds, then it needs eight to reset. Raiders stop at the gap and pile up. Anything on the planks as they lift slides into the river.",
      master: "A good player lifts it to slow a wave. A master lifts one bridge so both roads arrive at the mortar together, waits for the last tank to close up, and tips the armour their guns cannot hurt.",
      score: "Same total: raiders stopped and hearts kept. The hard waves are tuned so guns alone reach about 160 and good bridge work earns the rest. A solver proves 200 on each deal.",
      modes: "In an attack game, a tank you tip in the river floats down and joins your rival's next wave.",
    },
    b: {
      title: "String the beam", size: "Middle", line: "Drag from one gun to another and a live wire runs between them. Whatever crosses it gets both guns at once.",
      frames: ["Drag from the bolt gun to the frost gun.", "The beam cuts the road once.", "Drag the end to a gun further down: now it lies along the road.", "The whole column freezes inside it.", "Shock and frost break them one after another.", "The road is clear. The tied guns can shoot again."],
      does: "Tie any two guns. They stop firing on their own and feed the beam. Move an end at any time, with a short gap while it swings over.",
      master: "A good player ties two guns across the road. A master sees that the line from here to there runs along the road for a third of its length, builds for that line, and swings it from one crowd to the next.",
      score: "As now: raiders stopped and hearts kept, with no new counter. A beam along the road does about three times the work of one across it.",
      modes: "On one board, two players share the valley. Each holds one end of the beam and they have to agree.",
    },
    c: {
      title: "The paymaster", size: "Modest", line: "One truck in each wave carries the army's pay. It is worth more the closer you let it get.",
      frames: ["The pay truck comes over, worth 25.", "Tap two guns to make them hold fire.", "It rolls past them. 65 now.", "At the last bend it is worth 90. Tap: fire.", "It bursts on the doorstep.", "The money buys a mortar a wave early."],
      does: "Tap a gun to hold its fire, tap again to let it shoot. The truck's purse climbs from 20 to 90 along the road. If it reaches the core you lose a heart and the money.",
      master: "A good player waits for the last bend every time. A master knows how much fire stands past each bend, and which wave is worth the risk, because held guns also let the foot soldiers through.",
      score: "Coins do not score by themselves, but they buy the upgrades that stop the last waves. The par line needs at least two late trucks.",
      modes: "A race to the same trucks: the bold player has the big guns first, or one heart fewer.",
    },
  },
  pick: "a",
  why: "It turns the valley from a picture into something you play. It is one tap anyone understands, it makes the mortar a gun you set up for, and a tank sliding off a bridge is the best moment this game could have. The paymaster fits beside it with almost no new rules.",
  chose: "The Codex brief already asks for guns that move and builds that break, so I kept away from both. All three keep today's map, guns and waves.",
} satisfies Words;

/** The scripted players: the live check's own planner and thumb, plus when to throw. */
import { BotThumb, BOT_SHARP, BOT_SLOW, BOT_STEADY, type BotSkill } from "../../../../scripts/live-blockzone-bot";
import { INPUT_THROW, KIT, type In, type Match } from "./sim";
export { BOT_SHARP, BOT_SLOW, BOT_STEADY };
export const SKILLS: readonly BotSkill[] = [BOT_SLOW, BOT_STEADY, BOT_SHARP];

export class Rival {
  private readonly thumb: BotThumb;
  private hold = 0;
  constructor(seed: number, readonly skill: BotSkill, readonly brave = 1) { this.thumb = new BotThumb(seed * 7 + 1, skill); }
  press(m: Match, me: number): In {
    const s = m.seats[me]!;
    if (s.out || m.over) return null;
    if (m.option === "throw" && s.charge) {
      // A brave one saves for all six, the other throws at three.
      const ready = s.charge >= (this.brave ? KIT.charge : 3);
      if (ready && ++this.hold > this.skill.react) { this.hold = 0; return { k: INPUT_THROW, a: 0 }; }
    }
    return this.thumb.press(s.well, m.tick);
  }
}

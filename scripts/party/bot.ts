/** A scripted player on the real phone code: it looks at the field as the TV shows it, and says its pad as PartyPad does. */
import { CrowdPhone } from "../../src/lib/live/crowd/phone";
import { PAD_AGAIN_MS, type PartySim, type PartyState } from "../../src/lib/live/games/party/kit";
import { mindOf, type Mind, type PadNow } from "./play";
import { GAMES } from "./games";

export class PartyBot {
  readonly phone: CrowdPhone<PartyState>;
  private readonly mind: Mind;
  private readonly game: PartySim<PartyState>;
  private next = 0;
  private said = { word: "", at: -Infinity };
  private pad: PadNow = { x: 0, y: 0, held: false };
  inputs = 0;
  /** The room's TV, which a player looks at when their phone doesn't show the field. */
  private tv: CrowdPhone<PartyState> | null = null;
  /** `slow`: an old phone, which gets round to things this seldom, ms. */
  constructor(private readonly type: string, readonly seat: number, seed: number, skill: number, private readonly slow = 0) {
    this.game = GAMES[type]!.game;
    this.phone = new CrowdPhone(this.game);
    this.mind = mindOf(seed * 97 + seat, skill);
  }
  watches(tv: CrowdPhone<PartyState>): void {
    this.tv = tv;
  }
  frame(now: number): void {
    const { phone } = this;
    if (now < this.next) return;
    this.next = now + Math.max(50, this.slow);
    const s = phone.phase === "playing" && phone.playing ? phone.settled : null;
    if (!s) return;
    if (this.slow || this.mind.roll(2) === 0) {
      this.mind.tick = s.tick;
      this.mind.tv = this.tv?.settled ?? null;
      this.mind.own = phone.own.at(-1)?.[1] ?? [];
      if (s.seats[phone.seat]) this.pad = GAMES[this.type]!.play(s, phone.seat, this.mind);
    }
    const { x, y, held, pick = 0 } = this.pad;
    const word = `${x},${y},${held},${pick}`;
    if (word === this.said.word && now - this.said.at < PAD_AGAIN_MS) return;
    this.said = { word, at: now };
    this.inputs++;
    phone.input(1, [x, y, held ? 1 : 0, pick], now);
  }
}

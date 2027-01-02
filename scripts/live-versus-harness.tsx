/** The page behind live-versus-screen-check and its sheets (live-bench-page.ts), for every live game on the shared table (docs/live/versus/): both players are the scripted ones of live-versus-bots.ts, and this phone's plays with a finger on the real table. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { TV_GAMES } from "../src/lib/live/match/tvGames";
import { liveBenchPage, type LiveScene } from "./live-bench-page";
import { versusKit, type AnyBot } from "./live-versus-bots";
import { VERSUS_SPECS } from "./live-versus-specs";

export interface VersusScene extends LiveScene {
  key: string;
  /** Who is the better player; both alike when absent. */
  stronger?: "me" | "them";
  botSeed?: number;
  /** Nobody does anything. */
  idle?: boolean;
}
type Phone = AnyBot["phone"];
// A scripted finger has no pointer to capture.
Element.prototype.setPointerCapture = () => {};

const { scene } = (window as unknown as { __versus: { scene: VersusScene } }).__versus;
const kit = versusKit(scene.key);
const spec = VERSUS_SPECS[scene.key]!;
const bot = (seat: 0 | 1, who: "me" | "them"): AnyBot => kit.bot(seat, (scene.botSeed ?? 5) + seat * 500, scene.stronger ? scene.stronger === who : undefined);
const still = (): void => {};

let rival: Phone | null = null;
let seen: Phone | null = null;
/** The app's own phone, caught as it says hello: this player's script sees what it sees. */
let app: Phone | null = null;
const hello = FieldPhone.prototype.hello;
FieldPhone.prototype.hello = function (this: Phone, ...args) {
  if (this !== rival && this !== seen) app = this;
  return hello.apply(this, args);
} as typeof hello;

/** The TV's table at this moment, as the TV draws it, over the page. */
(window as unknown as { __versusTv: unknown }).__versusTv = async () => {
  const canvas = Object.assign(document.createElement("canvas"), { id: "versus-tv", width: 1292, height: 675 });
  canvas.style.cssText = "position:fixed;left:0;top:0;width:390px;z-index:9999;background:#000";
  document.body.append(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const view = (await TV_GAMES[scene.key]!()).tvView(["Priya", "Sam"], ["#22E4FF", "#FF8657"]);
  const s = app!.settled as unknown as { tick: number };
  const seen = { a: s, b: s, share: 0, tick: s.tick, lagMs: 0, count: null, quiet: [null, null], over: false } as never;
  const read = view.read(seen, 1000);
  view.draw(ctx, seen, 1000, { width: 1292, height: 675 });
  const px = ctx.getImageData(0, 0, 1292, 675).data;
  const colours = new Set<number>();
  for (let i = 0; i < px.length; i += 4 * 97) colours.add(((px[i]! >> 4) << 8) | ((px[i + 1]! >> 4) << 4) | (px[i + 2]! >> 4));
  return { colours: colours.size, line: read.line, clock: read.clock, points: read.points };
};

await liveBenchPage<{ tick: number }, VersusScene>({
  game: kit.game as never,
  hook: "__versus",
  rival(phone, _bench, seat) {
    rival = phone;
    const them = Object.assign(bot(seat, "them"), { phone });
    return scene.idle ? still : (now, ms) => them.frame(now, ms);
  },
  me(copy, _bench, seat) {
    seen = copy;
    const me = bot(seat, "me");
    let mine: Phone | null = null;
    const play = (k: number, payload: readonly number[]): void => {
      const table = document.querySelector<HTMLElement>("[data-versus-live] .vs-table");
      if (table) kit.gesture(table, k, seat === 1 && spec.turnInput ? spec.turnInput(k, payload) : payload, app!, seat);
    };
    return (now, ms) => {
      if (!app || scene.idle) return;
      if (mine !== app) {
        const phone = (mine = app);
        Object.assign(me, {
          phone: new Proxy(phone, {
            get(target, name) {
              if (name === "input") return play;
              const v = Reflect.get(target, name, target) as unknown;
              return typeof v === "function" ? v.bind(target) : v;
            },
          }),
        });
      }
      me.frame(now, ms);
    };
  },
});

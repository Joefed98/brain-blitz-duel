/**
 * Live Curl Champ's match screen (docs/live/next-live, sheets k-01 to k-24): Practice's hall, stone, push and frost, against a person. It draws
 * what the phone knows (look.ts, table.renderer.ts, hud.ts) and sends the throw and the broom; the live server alone says what
 * happened. Everything round the ice is every live game's (../kit).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { CURLING_H_V5, CURLING_W, type CurlingState } from "@/lib/arcade/curling";
import { curlingScene } from "@/lib/arcade/curling.renderer";
import { curl9AidsFor, CurlGuideMaker, type CurlGuide } from "@/lib/arcade/curlingGuide";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { curlChampLiveSounds } from "@/lib/fx/gameSounds";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Disc, LiveHeader, Ring } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { CurlChampAction } from "./action";
import "./curlchamp.css";
import { curlChampLiveGame2, curlTurnTicks, type CurlChampLiveState } from "./game";
import { useHall } from "./hall";
import { CURL_KEYS, CurlHand, type CurlMay, type CurlPress } from "./hand";
import { CurlChampHud, type Hud } from "./hud";
import { countedOf, CurlScene, ghostShow, ghostShown, guideSheet, isLast, plainAim, unguessed, type CurlGhost } from "./look";
import { CURL_CHAMP_INPUT_ORDER } from "./opener";
import { Stones } from "./Stones";
import { hallBox } from "./table.renderer";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";
import { curlChampCamera } from "./view";

/** The aim is shown to the other player this often while it moves, and again now and then while it doesn't. */
const SHOW_MS = 150;
const SHOW_AGAIN_MS = 1_500;
/** The rival's ring glides to where it was last said to be. */
const RING_MS = 90;
/** A stone in the hand as the clock runs out goes this many ticks before it does. */
const LAST_TICKS = 3;
const BLANK = new CurlScene().frame(curlChampLiveGame2.init(1, { level: "normal", decider: false }), 0, 0);

export default function CurlChampLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<CurlChampLiveState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new CurlChampHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, null, Date.now()));
  const [sounds] = useState(curlChampLiveSounds);
  useEffect(() => () => sounds.stop(), [sounds]);
  const [maker, setMaker] = useState(() => new CurlGuideMaker(curl9AidsFor("normal")));
  const making = useRef(maker);
  making.current = maker;
  const hand = useMemo(() => new CurlHand(() => making.current, () => sounds.notch()), [sounds]);
  const [turned, setTurned] = useState(hand.hold.turn);

  /** What the hand may do now, and the ice under the stone it holds or sweeps. */
  const may = useRef<{ may: CurlMay; s: CurlingState | null }>({ may: null, s: null });
  const shown = useRef({ said: "", at: 0 });
  const send = (press: CurlPress | null, now = Date.now()) => {
    if (press) phone.input(press.k, press.p, now);
  };
  const hall = useHall(BLANK.s);

  const { wrap, canvas } = useTable(() => {
    const camera = curlChampCamera(phone, T);
    const scene = new CurlScene();
    const action = new CurlChampAction(sounds);
    const show = onChange(setHud);
    const shotTicks = curlTurnTicks(T) - T.graceTicks;
    let ring: CurlGhost | null = null;
    let level = "";
    return (now, ms) => {
      const seen = camera.view(now);
      const view = seen && { ...seen, state: unguessed(seen.state, phone.settled) };
      const mySeat = Math.max(0, phone.seat);
      const look = view ? scene.frame(view.state, mySeat, now, { over: isLast(phone, view.state) }) : BLANK;
      const s = view?.state;
      if (s && s.play.table.level !== level) {
        level = s.play.table.level;
        setMaker((making.current = new CurlGuideMaker(curl9AidsFor(level))));
      }
      const aids = curl9AidsFor(level || "normal");
      const mine = view !== null && look.seat === mySeat && phone.phase === "playing" && view.count === 0;
      const resting = look.s.phase === 0;
      const gone = s ? (look.kind === "first" ? s.opener.tick - s.opener.since : s.play.tick - s.play.since) : 0;
      const window = look.kind === "first" ? T.openerSeconds * 60 : shotTicks;
      const free = look.kind === "first" ? gone > 0 && gone < window && s!.opener.stage[mySeat] === 0 : (view?.mine ?? false);
      may.current = { may: !mine || line.current !== "live" ? null : resting ? (free ? "throw" : null) : "sweep", s: mine ? look.s : null };
      send(hand.holding(may.current.may, may.current.s), now);

      let guide: CurlGuide | null = null;
      let ice: CurlingState | null = null;
      let aim = plainAim();
      if (mine) {
        if (resting) hand.begin(look.key);
        if (free && window - gone <= LAST_TICKS) send(hand.timeUp(), now);
        const sheet = guideSheet(look);
        ice = sheet.s;
        guide = making.current.make(ice, hand.hold);
        const { hold } = hand;
        aim = plainAim({ broomX: guide.call.broomX, startX: hold.startX, turn: hold.turn, pushing: hand.pushing, guide: { ...guide, lit: guide.lit < 0 ? -1 : sheet.map[guide.lit]! }, aids9: aids });
        if (look.kind === "throw" && resting) {
          const d = ghostShow(s!.play.turns, { startX: hold.startX, ...hold.ghost, turn: hold.turn });
          const said = d.join();
          if (now - shown.current.at >= (said === shown.current.said ? SHOW_AGAIN_MS : SHOW_MS)) {
            shown.current = { said, at: now };
            seat.line.send(phone.show(d, now));
          }
        }
      }
      const theirs = look.rival && s ? ghostShown(phone.shown[1 - mySeat], s.play.turns) : null;
      if (!theirs) ring = null;
      else {
        const k = ring ? 1 - Math.exp(-ms / RING_MS) : 1;
        const from: CurlGhost = ring ?? theirs;
        ring = { ...theirs, startX: from.startX + (theirs.startX - from.startX) * k, x: from.x + (theirs.x - from.x) * k, y: from.y + (theirs.y - from.y) * k };
      }
      const next = words.read(line.current, view, look, now, { guide, ghost: ring !== null });
      show(next);
      if (look.rival) {
        const at = next.quiet === null ? ring : null;
        aim = plainAim({
          rival: true, startX: ring?.startX ?? 0, turn: ring?.turn ?? 0,
          ...(at ? { aids9: aids, guide: { say: "", sub: "", tone: "red", lit: -1, strike: false, ghost: at, call: { broomX: 0, weight: 316 }, look: null, push: null, frost: 0 } } : {}),
        });
      }
      const counted = s ? countedOf(s) : null;
      const gain = counted ? (counted.gain[mySeat] ? true : counted.gain[1 - mySeat] ? false : null) : null;
      if (view && (next.mode === "play" || next.mode === "over")) action.frame(look, { count: gain, clock: mine ? next.clock : null });
      else action.jump();
      reportArcadeTick(view ? Math.max(0, Math.floor(phone.time(now))) : 0);
      const drawn = next.mode === "wait" || next.mode === "count" ? null : look.kind === "first" || look.kind === "throw" ? aim : null;
      return (ctx, size) => {
        wrap.current?.style.setProperty("--curl-foot", `${Math.round(hallBox(size).height)}px`);
        hall.draw(ctx, { look, aim: drawn, guide, ice, aids, card: next.card }, size, performance.now());
      };
    };
  }, [phone, words, sounds, hand]);

  const at = (event: React.PointerEvent): { x: number; y: number } | null => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || box.width < 1) return null;
    const { k, x } = hallBox(box);
    return { x: (event.clientX - box.left - x) / k, y: (event.clientY - box.top) / k };
  };
  const finger = useRef<number | null>(null);
  const touch = (kind: "down" | "move" | "up", event: React.PointerEvent<HTMLCanvasElement>) => {
    if (kind === "down") {
      if (finger.current !== null) return;
      event.preventDefault();
      finger.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
    } else if (finger.current !== event.pointerId) return;
    if (kind === "up") finger.current = null;
    const p = at(event);
    if (p) send(hand.pointer(kind, p.x, p.y, Date.now(), may.current.may, may.current.s));
  };
  const turnOver = () => {
    hand.turnOver();
    setTurned(hand.hold.turn);
  };
  useGameKeys((kind, key, event) => {
    if (!CURL_KEYS.includes(key)) return false;
    send(hand.key(kind, key, event.shiftKey, may.current.may, may.current.s));
    setTurned(hand.hold.turn);
    return true;
  });

  const face = (who: "me" | "them") => {
    const person = who === "me" ? me : rival;
    const ink = who === "me" ? "var(--jz-live-you)" : "var(--jz-live-them)";
    if (hud.clock === null || (hud.on !== who && !(hud.on === null && who === "me"))) return null;
    return (
      <span className="ccl-shot" role="timer" aria-label={`${hud.clock} seconds to throw`}>
        <Ring size={42} width={3} share={hud.clock / T.shotSeconds} ink={hud.clock <= 3 ? "var(--jz-timer-5)" : ink}>
          <Disc who={person} size={32} ink={ink} />
        </Ring>
      </span>
    );
  };
  const header = (
    <LiveHeader
      type="curling"
      me={me}
      rival={rival}
      points={hud.points}
      under={[<Stones key="me" left={hud.stones[0]} of={hud.of} last={hud.last === "me"} side="me" />, <Stones key="them" left={hud.stones[1]} of={hud.of} last={hud.last === "them"} side="them" />]}
      clock={<div className="ccl-where"><b>{hud.where[0]}</b><small>{hud.where[1]}</small></div>}
      faces={[face("me"), face("them")]}
      waiting={hud.mode === "wait"}
      quiet={hud.quiet}
      flash={hud.flash}
      marks={{ "data-on": hud.on ?? undefined }}
      onHelp={onHelp}
    />
  );
  const aiming = hud.mode === "play" && hud.clock !== null && hud.on !== "them";
  const hurry = aiming && hud.clock! <= 3;
  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={header} marks={{ "data-curl-live": hud.mode, "data-live-game": "curling" }}>
      <ArcadeArenaSlot portraitFill width={CURLING_W} height={CURLING_H_V5} scene={curlingScene}>
        <div ref={wrap} data-fill-slot="" data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl" style={NO_SCROLL_STYLE}>
          {hall.under}
          <canvas
            role="img"
            ref={canvas}
            className="puzzle-board relative block h-full w-full rounded-xl"
            aria-label={`${gameDisplayName("curling")} against ${rival.name}`}
            onPointerDown={(event) => touch("down", event)}
            onPointerMove={(event) => touch("move", event)}
            onPointerUp={(event) => touch("up", event)}
            onPointerCancel={(event) => touch("up", event)}
          />
          <p className="sr-only" role="status">
            {hud.card ? `${hud.card.say}. ${hud.card.sub}` : ""}
          </p>
          {hurry ? <span className="ccl-edge rounded-xl" aria-hidden="true" style={{ ["--left" as string]: hud.clock! / T.shotSeconds }} /> : null}
          {hud.mode === "wait" || hud.mode === "count" ? <span className="ccl-veil rounded-xl" aria-hidden="true" data-deep={hud.mode === "wait" ? "" : undefined} /> : null}
          {aiming ? (
            <button type="button" data-game-controls="turn" className="ccl-turn press" aria-label={turned === 0 ? "Curls right. Press to curl left" : "Curls left. Press to curl right"} onClick={turnOver}>
              {turned === 0 ? "Curls right ↷" : "↶ Curls left"}
            </button>
          ) : null}
          {hud.pick ? (
            <div className="ccl-pick">
              <button type="button" className="press" onClick={() => phone.input(CURL_CHAMP_INPUT_ORDER, [0], Date.now())}>
                Throw first
              </button>
              <button type="button" className="press" data-gold="" onClick={() => phone.input(CURL_CHAMP_INPUT_ORDER, [1], Date.now())}>
                Throw last
                <small>The last stone is yours</small>
              </button>
            </div>
          ) : null}
        </div>
      </ArcadeArenaSlot>
    </LiveStage>
  );
}

/**
 * The phone as a party game's controller (docs/live/party-games.md; signed 27 Dec 2026: docs/design/mockups-dec-2026/party-games,
 * tv-round): one screen for every game, which says only what to do and what its stick and button are (lib/party/pad.ts).
 *
 * Made to be used without looking down. The stick is wherever the thumb lands on its half of the phone, and the button is the
 * whole of the other half. What goes to the live server is only the pad as it is: now, and again twice a second, so the field
 * knows a still thumb from a lost line. Nothing of the field is drawn or played on here, so an old phone keeps up; the words are
 * read from the settled match eight times a second.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { Button } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { partyFeel } from "@/lib/fx/gameSounds";
import { CROWD_AWAY_MS } from "@/lib/live/crowd/protocol";
import type { CrowdPhone } from "@/lib/live/crowd/phone";
import { bidPad, type Bid } from "@/lib/live/games/party/bluff";
import { PAD_AGAIN_MS, PAD_REACH, PARTY_INPUT, type PartyState } from "@/lib/live/games/party/kit";
import type { LiveScreenProps } from "@/lib/live/match/screens";
import { liveKeyOf } from "@/lib/live/match/words";
import { colourOf, inkOf, markOf } from "@/lib/party/look";
import { WATCH, type PadOf, type PadRead } from "@/lib/party/pad";
import { PARTY_PADS, partyTypeOfKey } from "@/lib/party/screens";
import { BluffHands, DiceTray } from "./BluffHands";
import { PartyPortrait } from "./PartyPortrait";
import "./party.css";

/** How often the words are read, and the pad is looked at for something to say, ms. */
const READ_MS = 125;
const SAY_MS = 50;
/** The thumb's travel for a full push, CSS px, and the part of it round the middle that is still no push. */
const TRAVEL = 46;
const STILL = 0.16;
/** "Find me" may be asked this often: the TV's answer lasts about as long. */
const FIND_MS = 2_500;
/** A tap of an answer is a press this long: the match sees it go down whatever the line does to the message after it. */
const TAP_MS = 170;

interface Shown extends PadRead {
  mode: "wait" | "count" | "play" | "over" | "lost" | "elsewhere";
  count: number;
}
const WAITING: Shown = {
  mode: "wait",
  count: 0,
  status: "",
  head: "Getting everyone in",
  sub: "Look at the TV",
  rest: true,
};

/** A thumb's place as the stick is sent: nothing near the middle, then evenly out to a full push. */
export function stickOf(dx: number, dy: number): [number, number] {
  const far = Math.hypot(dx, dy);
  const push = Math.min(1, (far / TRAVEL - STILL) / (1 - STILL));
  return push <= 0
    ? [0, 0]
    : [Math.round((dx / far) * push * PAD_REACH), Math.round((dy / far) * push * PAD_REACH)];
}

export default function PartyPad({
  seat,
  state,
  puzzle,
  mySlot,
  people,
  final,
  onHelp,
}: LiveScreenProps) {
  const phone = seat.phone as unknown as CrowdPhone<PartyState>;
  const me = people.find((p) => p.slot === mySlot) ?? people[0]!;
  const colour = colourOf(me.colour);
  const [read, setRead] = useState<PadOf | null>(null);
  const [shown, setShown] = useState<Shown>(WAITING);
  const line = useRef(state);
  line.current = state;

  useEffect(() => {
    let on = true;
    const type = partyTypeOfKey(liveKeyOf(puzzle) ?? "");
    if (type)
      void PARTY_PADS[type]().then(
        ({ pad }) => on && setRead(() => pad),
        () => undefined,
      );
    return () => void (on = false);
  }, [puzzle]);

  /** The pad as the thumbs have it, and where the stick was put down. */
  const pad = useRef({
    x: 0,
    y: 0,
    held: false,
    stick: -1,
    at: [0, 0] as [number, number],
    button: -1,
    pick: 0,
  });
  const knob = useRef<HTMLDivElement | null>(null);
  const ring = useRef<SVGCircleElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const sling = useRef<SVGPathElement | null>(null);
  const grip = useRef<SVGGElement | null>(null);
  const dots = useRef<SVGPathElement | null>(null);
  const from = useRef(0);
  const choice = useRef(-1);
  const choose = useRef<PadRead["choose"]>(undefined);
  const said = useRef({ word: "", at: 0 });
  const say = (now = Date.now()): void => {
    const { x, y, held } = pad.current;
    // A secret choice is said only when the match asks for it (pad.ts).
    const pick = choose.current?.send ? choice.current + 1 : pad.current.pick;
    const word = `${x},${y},${held},${pick}`;
    if (word === said.current.word && now - said.current.at < PAD_AGAIN_MS) return;
    if (phone.phase !== "playing" || !phone.playing) return;
    said.current = { word, at: now };
    phone.input(PARTY_INPUT.k, [x, y, held ? 1 : 0, pick], now);
  };
  useEffect(() => {
    const timer = setInterval(() => say(), SAY_MS);
    return () => clearInterval(timer);
  }, [phone]); // eslint-disable-line react-hooks/exhaustive-deps

  const names = useRef<(seat: number) => string>(() => "They");
  names.current = (at) => people.find((p) => p.slot === at + 1)?.name ?? "They";
  const pulse = useRef<HTMLDivElement>(null);
  const tapping = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(tapping.current), []);
  /** One of the match's own answers (BluffHands), with a bid where there is one. */
  const tap = (pick: number, bid?: Bid): void => {
    clearTimeout(tapping.current);
    const p = pad.current;
    if (p.held) {
      p.held = false;
      say();
    }
    Object.assign(p, { ...(bid ? bidPad(...bid) : { x: 0, y: 0 }), pick, held: true });
    partyFeel("press");
    say();
    tapping.current = setTimeout(() => {
      p.held = false;
      say();
    }, TAP_MS);
  };

  useEffect(() => {
    let felt: PadRead | null = null;
    let lostAt = 0;
    let last = "";
    const look = (): void => {
      const now = Date.now();
      const down = line.current === "lost" || line.current === "hidden";
      if (!down) lostAt = now;
      const s = phone.settled;
      const begins = phone.startsIn(now);
      let next: Shown;
      if (line.current === "elsewhere") next = { ...WAITING, mode: "elsewhere" };
      else if (down)
        next = {
          ...WAITING,
          mode: "lost",
          count: Math.max(0, Math.ceil((CROWD_AWAY_MS - (now - lostAt)) / 1000)),
        };
      else if (phone.phase === "done")
        next = { ...WAITING, mode: "over", head: "That’s it!", sub: "Look at the TV" };
      else if (phone.phase !== "playing" || !s || !read)
        next = { ...WAITING, status: phone.here.length > 1 ? `${phone.here.length} in` : "" };
      else if (begins > 0)
        next = {
          ...WAITING,
          mode: "count",
          count: Math.ceil(begins / 1000),
          head: "Look at the TV",
          sub: "You steer from here",
        };
      else
        next = {
          ...(phone.playing || s.seats[phone.seat]
            ? read(s, phone.seat, { own: phone.own, name: names.current })
            : WATCH),
          mode: "play",
          count: 0,
        };
      if (next.mode === "play") {
        if (felt) {
          const hit = (next.hit ?? 0) > (felt.hit ?? 0);
          const scored = (next.score ?? 0) > (felt.score ?? 0);
          if (hit || scored || (next.knock ?? 0) > (felt.knock ?? 0)) {
            partyFeel(hit ? "hit" : "knock");
            const edge = pulse.current;
            if (edge && (hit || scored)) {
              edge.style.borderColor = hit ? "var(--jz-party-danger)" : "var(--pc)";
              edge.getAnimations().forEach((a) => a.cancel());
              edge.animate([{ opacity: 1 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }], 420);
            }
          }
        }
        felt = next;
      }
      // What the match has for them is where they stay unless they choose again.
      if (choice.current < 0 && next.choose) choice.current = next.choose.now;
      choose.current = next.choose;
      if (next.choose?.send) say(now);
      const words = JSON.stringify(next);
      if (words === last) return;
      last = words;
      setShown(next);
    };
    look();
    const timer = setInterval(look, READ_MS);
    return () => clearInterval(timer);
  }, [phone, read]);
  useLiveCount(shown.mode === "count" ? Math.min(3, shown.count) : 0, final);

  const { button: act, pull, slide: track } = shown;
  const stick = shown.stick ?? pull ?? track;
  const both = !!stick && !!act;
  const draw = (): void => {
    const { x, y, held } = pad.current;
    if (knob.current)
      knob.current.style.transform = track
        ? `rotate(${(-x / PAD_REACH) * 28}deg)`
        : `translate(${(x / PAD_REACH) * 21}%, ${(y / PAD_REACH) * 21}%)`;
    sling.current?.setAttribute("d", `M100 84 L${100 + x * 4.6} ${84 + y * 4.6}`);
    grip.current?.setAttribute("transform", `translate(${100 + x * 4.6} ${84 + y * 4.6})`);
    dots.current?.setAttribute("d", `M100 84 L${100 - x * 2.6} ${84 - y * 2.6}`);
    button.current?.toggleAttribute("data-held", held);
    if (ring.current && act?.charge)
      ring.current.style.transition = held ? `stroke-dashoffset ${act.charge}ms linear` : "none";
    if (ring.current && act?.charge) ring.current.style.strokeDashoffset = held ? "0" : "100";
  };
  const moved = (): void => {
    draw();
    say();
  };
  const press = (held: boolean): void => {
    if (pad.current.held === held) return;
    pad.current.held = held;
    if (held) partyFeel("press");
    moved();
  };
  /** Which a finger is on: with both, its half of the screen; else the one there is. */
  const halfOf = (event: React.PointerEvent): "stick" | "button" | null => {
    if (!both) return stick ? "stick" : act ? "button" : null;
    const box = event.currentTarget.getBoundingClientRect();
    return event.clientX - box.left < box.width * 0.54 ? "stick" : "button";
  };
  const down = (event: React.PointerEvent): void => {
    if ((event.target as HTMLElement).closest("[data-party-top], [data-party-free]")) return;
    event.preventDefault();
    if (lifts) {
      // The whole screen is the row: a quarter of it each, so a thumb needn't look.
      const box = event.currentTarget.getBoundingClientRect();
      pickOne(
        Math.min(
          lifts.of - 1,
          Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * lifts.of)),
        ),
      );
      return;
    }
    const p = pad.current;
    const half = halfOf(event);
    if (half === "button" && p.button < 0) {
      p.button = event.pointerId;
      press(true);
    }
    if (half === "stick" && p.stick < 0 && track) {
      // The shield stays where it was left, and moves as the thumb does from there.
      p.stick = event.pointerId;
      p.at = [event.clientX, event.clientY];
      from.current = p.x;
    } else if (half === "stick" && p.stick < 0 && pull) {
      p.stick = event.pointerId;
      p.at = [event.clientX, event.clientY];
      Object.assign(p, { x: 0, y: 0 });
      press(true);
    } else if (half === "stick" && p.stick < 0) {
      p.stick = event.pointerId;
      // Put down on the drawn stick, it pushes from the stick's own middle at once; anywhere else, the thumb's place is the middle.
      const box = knob.current?.parentElement?.getBoundingClientRect();
      const mid: [number, number] = box
        ? [box.left + box.width / 2, box.top + box.height / 2]
        : [event.clientX, event.clientY];
      p.at =
        box && Math.hypot(event.clientX - mid[0], event.clientY - mid[1]) < box.width / 2
          ? mid
          : [event.clientX, event.clientY];
      slide(event);
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const slide = (event: React.PointerEvent): void => {
    const p = pad.current;
    if (event.pointerId !== p.stick) return;
    const [dx, dy] = [event.clientX - p.at[0], event.clientY - p.at[1]];
    const far = Math.hypot(dx, dy);
    if (track || pull) {
      const width = event.currentTarget.getBoundingClientRect().width;
      const to = (v: number, whole: number): number =>
        Math.max(-PAD_REACH, Math.min(PAD_REACH, Math.round((v / whole) * PAD_REACH)));
      const long = Math.max(1, far / (width * 0.36));
      const [x, y] = track
        ? [Math.max(-PAD_REACH, Math.min(PAD_REACH, from.current + to(dx, width * 0.3))), 0]
        : [to(dx / long, width * 0.36), to(dy / long, width * 0.36)];
      if (x === p.x && y === p.y) return;
      Object.assign(p, { x, y });
      moved();
      return;
    }
    // Past a full push the middle comes along, so turning round is always one short move of the thumb.
    if (far > TRAVEL * 1.35)
      p.at = [
        event.clientX - (dx / far) * TRAVEL * 1.35,
        event.clientY - (dy / far) * TRAVEL * 1.35,
      ];
    const [x, y] = stickOf(event.clientX - p.at[0], event.clientY - p.at[1]);
    // A small tremble isn't worth a message.
    if (
      (x === 0 && y === 0) !== (p.x === 0 && p.y === 0) ||
      Math.abs(x - p.x) + Math.abs(y - p.y) > 1
    ) {
      Object.assign(p, { x, y });
      moved();
    }
  };
  const up = (event: React.PointerEvent): void => {
    const p = pad.current;
    if (event.pointerId === p.button) {
      p.button = -1;
      press(false);
    }
    if (event.pointerId === p.stick) {
      p.stick = -1;
      // Let go of a pull and it goes as it was pulled; a shield stays put.
      if (pull) press(false);
      else if (!track) Object.assign(p, { x: 0, y: 0 });
      moved();
    }
  };
  // A keyboard plays too: the arrows or WASD, and space.
  useEffect(() => {
    const keys = new Set<string>();
    const on = (event: KeyboardEvent): void => {
      const key = {
        ArrowLeft: "l",
        a: "l",
        ArrowRight: "r",
        d: "r",
        ArrowUp: "u",
        w: "u",
        ArrowDown: "n",
        s: "n",
        " ": "b",
        Enter: "b",
      }[event.key];
      if (
        !key ||
        event.repeat ||
        (event.target as HTMLElement).closest?.(
          "[data-party-top], [data-party-free], [role='alertdialog']",
        )
      )
        return;
      event.preventDefault();
      if (event.type === "keydown") keys.add(key);
      else keys.delete(key);
      const axis = (less: string, more: string): number =>
        (keys.has(more) ? PAD_REACH : 0) - (keys.has(less) ? PAD_REACH : 0);
      // With arrows a shield goes a step at a time and stays; a pull is let go with the last arrow.
      if (track)
        Object.assign(pad.current, {
          x: Math.max(
            -PAD_REACH,
            Math.min(
              PAD_REACH,
              pad.current.x + (event.type === "keydown" ? axis("l", "r") / 4 : 0),
            ),
          ),
        });
      else if (pull && !keys.size) press(false);
      else Object.assign(pad.current, { x: axis("l", "r"), y: axis("u", "n") });
      if (pull && keys.size && !keys.has("b")) press(true);
      if (key === "b") press(keys.has("b"));
      moved();
    };
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", on);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", on);
    };
  }, [phone, act?.charge, track, pull]); // eslint-disable-line react-hooks/exhaustive-deps

  const [picked, setPicked] = useState(-1);
  const pickOne = (i: number): void => {
    if (!choose.current?.open || choice.current === i) return;
    choice.current = i;
    setPicked(i);
    partyFeel("press");
  };
  const lifts = shown.choose;
  const chosen = picked >= 0 ? picked : (lifts?.now ?? -1);
  useEffect(() => {
    if (!lifts) return;
    const on = (event: KeyboardEvent): void => {
      const to =
        event.key === "ArrowLeft"
          ? Math.max(0, chosen - 1)
          : event.key === "ArrowRight"
            ? Math.min(lifts.of - 1, chosen + 1)
            : Number(event.key) - 1;
      if (to >= 0 && to < lifts.of) pickOne(to);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [lifts?.of, chosen]); // eslint-disable-line react-hooks/exhaustive-deps

  const [finding, setFinding] = useState(false);
  const find = (): void => {
    if (finding) return;
    seat.line.send(phone.show([1], Date.now()));
    setFinding(true);
    setTimeout(() => setFinding(false), FIND_MS);
  };
  const room = partyTypeOfKey(liveKeyOf(puzzle) ?? "") ?? "offbalance";
  const featured = ["offbalance", "joinstorm", "goldgrab", "jumpstart", "lastfloor", "brink", "blastmaze", "spitfire", "goingup", "bluff", "decoys", "ringout"].includes(room);
  const style = useMemo(
    () =>
      ({ "--pc": inkOf(colour), "--pr": `var(--jz-party-room-${room})` }) as React.CSSProperties,
    [colour, room],
  );
  const ready = act?.ready ?? 1;
  const { mode } = shown;
  return (
    <div
      className="party-pad"
      data-room={room}
      data-captain={featured ? "" : undefined}
      style={style}
      data-party-pad={mode}
      data-game-stage={mode === "play" ? "" : undefined}
      data-line={state}
      data-rest={shown.rest ? "" : undefined}
      data-alarm={shown.alarm ? "" : undefined}
      onPointerDown={down}
      onPointerMove={slide}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(event) => event.preventDefault()}
    >
      {featured && <div aria-hidden="true" ref={pulse} className="party-pulse" />}
      <header className="party-top" data-party-top="">
        <button type="button" className="party-me" onClick={onHelp} aria-label="How to play">
          <PartyPortrait colour={colour} mark={markOf(colour)} />
          <span className="party-who">
            <FitName text={me.name} className="party-name" />
            {shown.lives ? (
              <span
                className="party-lives"
                role="img"
                aria-label={`${shown.lives[0]} of ${shown.lives[1]} ${shown.lit === undefined ? "left" : "lit"}`}
              >
                {Array.from({ length: shown.lives[1] }, (_, i) => (
                  <i
                    key={i}
                    data-on={
                      (shown.lit === undefined ? i < shown.lives![0] : (shown.lit >> i) & 1)
                        ? ""
                        : undefined
                    }
                  />
                ))}
              </span>
            ) : (
              <span className="party-status">{shown.status}</span>
            )}
          </span>
        </button>
        {shown.unseen ? null : (
          <button
            type="button"
            className="party-find"
            onClick={find}
            disabled={finding || mode !== "play"}
          >
            {finding ? "On the TV" : "Find me"}
          </button>
        )}
      </header>
      <div className="party-say" role="status">
        <FitName text={shown.head} className="party-head" />
        {shown.sub ? <p className="party-sub">{shown.sub}</p> : null}
        {shown.bar !== undefined ? (
          <span className="party-bar">
            <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, shown.bar))})` }} />
          </span>
        ) : null}
        {mode === "count" ? <b className="party-count">{shown.count}</b> : null}
      </div>
      <div
        className="party-hands"
        data-hands={
          shown.dice || shown.bid || shown.sides
            ? "table"
            : lifts
              ? "lifts"
              : both
                ? "both"
                : pull
                  ? "pull"
                  : track
                    ? "slide"
                    : stick
                      ? "stick"
                      : act
                        ? "button"
                        : "none"
        }
      >
        {shown.dice ? <DiceTray dice={shown.dice} face={shown.face ?? 0} /> : null}
        {shown.bid || shown.sides ? (
          <BluffHands bid={shown.bid} sides={shown.sides} left={shown.left ?? 1} say={tap} />
        ) : null}
        {lifts ? (
          <div className="party-hand party-lifts">
            <div className="party-doors" role="radiogroup" aria-label="Lifts">
              {Array.from({ length: lifts.of }, (_, i) => (
                <span
                  key={i}
                  role="radio"
                  aria-checked={chosen === i}
                  aria-label={`Lift ${i + 1}`}
                  className="party-door"
                  data-on={chosen === i ? "" : undefined}
                >
                  <svg viewBox="0 0 40 20" aria-hidden="true">
                    <path d="M4 19a16 16 0 0 1 32 0M20 19V3M20 19 9 7.5M20 19 31 7.5" />
                  </svg>
                  {chosen === i ? <PartyPortrait colour={colour} mark={markOf(colour)} /> : null}
                </span>
              ))}
            </div>
            <span className="party-left">
              <i style={{ transform: `scaleX(${lifts.left})` }} />
            </span>
            <span>
              {lifts.open ? "Change your mind until the doors shut" : "The doors are shut"}
            </span>
          </div>
        ) : pull ? (
          <div className="party-hand party-pull" aria-label={pull}>
            <svg viewBox="0 0 200 210" aria-hidden="true">
              <rect className="party-sheet" x="2" y="6" width="196" height="200" rx="16" />
              <path className="party-edge" d="M4 4h192" />
              {[28, 56, 82].map((r) => (
                <circle key={r} className="party-far" cx="100" cy="84" r={r} />
              ))}
              <path ref={dots} className="party-dots" d="M100 84" />
              <path ref={sling} className="party-sling" d="M100 84" />
              <circle className="party-peg" cx="100" cy="84" r="8" />
              <g ref={grip} transform="translate(100 84)">
                <circle className="party-grip" r="19" />
              </g>
            </svg>
            <span>{pull}</span>
          </div>
        ) : track ? (
          <div className="party-hand party-track-hand" aria-label={track}>
            <div className="party-arc">
              <svg viewBox="0 0 320 130" aria-hidden="true">
                <path className="party-arc-bed" d="M18 30A220 220 0 0 0 302 30" />
                <path className="party-arc-line" d="M18 30A220 220 0 0 0 302 30" />
              </svg>
              <div className="party-shield" ref={knob}>
                <svg viewBox="0 0 320 130" aria-hidden="true">
                  <path className="party-shield-edge" d="M118 78A220 220 0 0 0 202 78" />
                  <path className="party-shield-face" d="M118 78A220 220 0 0 0 202 78" />
                  <path className="party-shield-grip" d="M150 74v18M160 75v18M170 74v18" />
                </svg>
              </div>
            </div>
            <span>{track}</span>
          </div>
        ) : stick ? (
          <div className="party-hand" aria-label={stick}>
            <div className="party-stick">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle className="party-rim" cx="100" cy="100" r="97" />
                <circle className="party-neon" cx="100" cy="100" r="84" />
                <circle className="party-inner" cx="100" cy="100" r="59" />
                <path
                  className="party-ways"
                  d="M100 24l6 10H94zM100 176l6-10H94zM24 100l10-6v12zM176 100l-10-6v12z"
                />
              </svg>
              <div className="party-knob" ref={knob}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13.8 2 5.5 13.4h5L9.2 22l9-12h-5.3z" />
                </svg>
              </div>
            </div>
            <span>{stick}</span>
          </div>
        ) : null}
        {act ? (
          <div className="party-hand" data-danger={act.danger ? "" : undefined}>
            <button
              ref={button}
              type="button"
              tabIndex={-1}
              className={both ? "party-jewel" : "party-slab"}
              data-ready={ready >= 1 ? "" : undefined}
              aria-label={act.label}
            >
              {both ? (
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <circle className="party-rim" cx="100" cy="100" r="96" />
                  <circle className="party-track" cx="100" cy="100" r="82" />
                  <circle
                    ref={ring}
                    className="party-fill"
                    cx="100"
                    cy="100"
                    r="82"
                    pathLength={100}
                    strokeDasharray="100 100"
                    strokeDashoffset={act.charge ? 100 : 100 * (1 - ready)}
                    transform="rotate(-90 100 100)"
                  />
                </svg>
              ) : null}
              <i>{both ? null : <Sign sign={act.sign ?? "up"} />}</i>
            </button>
            <span>{act.label}</span>
          </div>
        ) : null}
      </div>
      {mode === "lost" ? (
        <LostPanel
          note={
            shown.count > 0
              ? "The game goes on and you’re looking after yourself. You’ll have the controls the moment you’re back."
              : "The game is still going. You’ll be back in at the next chance."
          }
          onTry={seat.line.retry}
        />
      ) : null}
      {mode === "elsewhere" ? (
        <LostPanel
          label="Another screen"
          icon="external"
          title="You’re playing on another screen"
          note="The game goes on there."
        >
          <Button variant="gold" size={58} block onClick={seat.line.again}>
            Play here instead
          </Button>
        </LostPanel>
      ) : null}
    </div>
  );
}

const SIGNS = {
  up: "M12 3 4 11v5l8-8 8 8v-5zM12 11l-8 8v5l8-8 8 8v-5z",
  stop: "M7 3h10l5 5v10l-5 5H7l-5-5V8z",
  go: "M1 4h4l6 9-6 9H1l6-9zM9 4h4l6 9-6 9H9l6-9zM17 4h3l4 9-4 9h-3l4-9z",
  turn: "M12 4a9 9 0 1 0 9 9h-4a5 5 0 1 1-5-5v4l7-6-7-6z",
  fire: "M12 1a12 12 0 1 0 0 24 12 12 0 0 0 0-24m0 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14m0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
} as const;
function Sign({ sign }: { sign: keyof typeof SIGNS }) {
  return (
    <svg viewBox="0 0 24 26" aria-hidden="true" className="party-sign">
      <path d={SIGNS[sign]} />
    </svg>
  );
}

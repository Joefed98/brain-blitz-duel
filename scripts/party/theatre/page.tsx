/**
 * The party games' page for pictures and checks (server.ts): `?game=&n=&seed=&view=tv|pad&seat=`, or `?poses`. A scripted match is
 * played first, whole; then `window.theatre.draw(tick)` shows any moment of it exactly, so a clip is the same on any machine.
 */
import "../../../src/styles.css";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import PartyPad from "../../../src/components/party/PartyPad";
import { Result } from "../../../src/components/party/PartyAfter";
import { PartyField } from "../../../src/components/tv/party/PartyField";
import { BLUFF_SAY } from "../../../src/lib/live/games/party/bluff";
import type { PartyState } from "../../../src/lib/live/games/party/kit";
import type { PartyType } from "../../../src/lib/party/catalogue";
import { inkOf, markOf } from "../../../src/lib/party/look";
import type { PartyPoseName } from "../../../src/lib/party/cast";
import { SecretDraw } from "../../../src/lib/live/match/draw";
import { SIM_ROOM, SIM_SECRET } from "../../live-field-sim";
import { GAMES } from "../games";
import { playSim, type PadNow } from "../play";

const q = new URLSearchParams(location.search);
const type = (q.get("game") ?? "offbalance") as PartyType;
const n = Number(q.get("n") ?? 8);
const seed = Number(q.get("seed") ?? 7);
const seat = Number(q.get("seat") ?? 0);
export const NAMES = ["Ada", "Ben", "Chioma", "Dev", "Ella", "Femi", "Grace", "Hugo", "Isla", "Jay", "Kezia", "Liam", "Maya", "Noor", "Oscar", "Priya"];
/** The longest names there can be (names/username.ts), for the checks: `?long`. */
const LONG = NAMES.map((name) => `${name} Wimbledonworth`.slice(0, 16));
const colourOf = (i: number): number => i;
(window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = !q.has("lite");
const root = createRoot(document.getElementById("root")!);
const theatre: { ready: boolean; ticks: number; draw?: (tick: number) => void; [more: string]: unknown } = { ready: false, ticks: 0 };
(window as unknown as { theatre: typeof theatre }).theatre = theatre;

const players = Array.from({ length: n }, (_, i) => ({ seat: i, name: (q.has("long") ? LONG : NAMES)[i]!, ink: inkOf(colourOf(i)), mark: markOf(colourOf(i)) }));
if (q.has("portraits")) void portraits();
else if (q.has("poses")) void poses();
else {
  const { game, play } = GAMES[type]!;
  const skills = players.map((_, i) => 0.35 + ((i * 7) % 10) / 15);
  const run = playSim(game, play as never, { seats: n, seed, skills, keep: true });
  const { states } = run;
  Object.assign(theatre, { ticks: run.ticks, states, events: states.flatMap((s) => s.events.filter((e) => e[1] === s.tick)), skills });
  // As each screen is sent it: a game that keeps something back shows here only what it would there.
  const sent = (who: number): PartyState[] => (game.view ? states.map((s) => game.view!(s, who)) : states);
  if (q.get("view") === "pad") pad(sent(seat), run.hands, game);
  else if (q.get("view") === "after") after(states, game);
  else tv(sent(-1));
}

function tv(states: PartyState[]): void {
  let tick = 0;
  let paint: (() => void) | null = null;
  const at = (t: number): PartyState => states[Math.max(0, Math.min(states.length - 1, t))]!;
  const look = () => ({ seen: { s: at(Math.floor(tick)), n: at(Math.floor(tick) + 1), k: tick % 1, tick }, time: 100_000 + (tick * 1000) / 60 });
  root.render(
    <div style={{ width: 1920, height: 1080, position: "relative", transform: `scale(${innerWidth / 1920})`, transformOrigin: "0 0", fontFamily: "var(--font-sans, inherit)" }}>
      <PartyField type={type} players={players} look={look} drive={(draw) => ((paint = draw), () => undefined)} />
    </div>,
  );
  theatre.draw = (t) => {
    tick = t;
    flushSync(() => paint?.());
    theatre.ready = !!document.querySelector("canvas[data-drawn]");
  };
}

/** The scripted player's thumbs on the pad, by the same touches a real one makes: for a clip. */
function thumbs(hands: PadNow[][]): (tick: number) => void {
  const at = (sel: string): DOMRect | null => document.querySelector(sel)?.getBoundingClientRect() ?? null;
  const dot = (): HTMLElement => {
    const el = document.createElement("i");
    Object.assign(el.style, { position: "fixed", width: "74px", height: "74px", margin: "-37px", borderRadius: "50%", background: "rgba(255,255,255,.28)", border: "2px solid rgba(255,255,255,.7)", pointerEvents: "none", zIndex: "99", display: "none" });
    document.body.append(el);
    return el;
  };
  const [left, right] = [dot(), dot()];
  const show = (el: HTMLElement, p: [number, number] | null): void => void Object.assign(el.style, p ? { display: "block", left: `${p[0]}px`, top: `${p[1]}px` } : { display: "none" });
  const down = [false, false];
  const touch = (kind: string, id: number, x: number, y: number): void => {
    const el = document.querySelector<HTMLElement>(".party-pad")!;
    el.setPointerCapture = () => undefined;
    el.dispatchEvent(new PointerEvent(kind, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  };
  let last = -1;
  return (tick) => {
    const now = hands[Math.max(0, Math.min(hands.length - 1, Math.floor(tick)))]![seat]!;
    const wide = innerWidth;
    const doors = at(".party-doors");
    if (doors) {
      const pick = hands.slice(Math.floor(tick)).find((h) => h[seat]!.pick)?.[seat]!.pick ?? 1;
      const p: [number, number] = [((pick - 0.5) / 4) * wide, doors.bottom - 60];
      if (pick !== last) touch("pointerdown", 1, ...p);
      show(left, pick !== last ? p : null);
      last = pick;
      return show(right, null);
    }
    if (at(".party-answers")) {
      // Each tap as it is made: the stepper first, to the bid it has in mind, then the answer.
      const press = (sel: string): void => {
        const box = at(sel);
        if (!box) return;
        show(left, [box.left + box.width / 2, box.top + box.height / 2]);
        document.querySelector<HTMLButtonElement>(sel)?.click();
      };
      if (Math.floor(tick) % 8) return;
      const soon = hands.slice(Math.floor(tick), Math.floor(tick) + 130).find((h) => h[seat]!.held)?.[seat];
      if (!soon) return show(left, null);
      if (at("[data-sides]")) return now.held ? press(now.pick === BLUFF_SAY.holds ? "[data-true]" : "[data-lie]") : show(left, null);
      if (soon.pick === BLUFF_SAY.bid) {
        const [count, face] = [Number(document.querySelector(".party-bid-count")?.textContent), Number(/\d/.exec(document.querySelector(".party-face")?.getAttribute("aria-label") ?? "")?.[0])];
        if (face !== soon.y) return press(".party-face");
        if (count !== soon.x + 16) return press(`.party-step:${count < soon.x + 16 ? "last" : "first"}-of-type`);
      }
      return now.held ? press(soon.pick === BLUFF_SAY.bid ? "[data-raise]" : "[data-lie]") : show(left, null);
    }
    const ring = at(".party-stick") ?? at(".party-pull svg") ?? at(".party-arc");
    const pulls = !!at(".party-pull");
    const arc = !!at(".party-arc");
    const moving = !!ring && (pulls ? now.held : arc || now.x !== 0 || now.y !== 0);
    if (ring && moving) {
      const mid: [number, number] = [ring.left + ring.width / 2, ring.top + ring.height * (pulls ? 0.4 : 0.5)];
      const reach = pulls ? wide * 0.36 : arc ? wide * 0.3 : 52;
      const p: [number, number] = [mid[0] + (now.x / 16) * reach, mid[1] + (arc ? 0 : (now.y / 16) * reach)];
      if (!down[0]) touch("pointerdown", 1, ...mid);
      touch("pointermove", 1, ...p);
      show(left, p);
    } else {
      if (down[0]) touch("pointerup", 1, 0, 0);
      show(left, null);
    }
    down[0] = moving;
    const jewel = at(".party-jewel") ?? at(".party-slab");
    const press = !!jewel && now.held && !pulls;
    const b: [number, number] = jewel ? [jewel.left + jewel.width / 2, jewel.top + jewel.height / 2] : [0, 0];
    if (press !== down[1]) touch(press ? "pointerdown" : "pointerup", 2, ...b);
    show(right, press ? b : null);
    down[1] = press;
  };
}

function pad(states: PartyState[], hands: PadNow[][], game: (typeof GAMES)[PartyType]["game"]): void {
  const secrets = new SecretDraw(SIM_SECRET, { room: SIM_ROOM, gi: 0, round: 1, game: game.id, rev: game.rev, seed });
  const move = q.has("thumbs") ? thumbs(hands) : null;
  const phone = { phase: "playing", playing: true, seat, here: players.map((p) => p.seat), shown: [], settled: states[0], own: [] as [number, number[]][], startsIn: () => 0, input: () => undefined, show: () => null, done: null };
  const line = { send: () => undefined, retry: () => undefined, again: () => undefined };
  const now = { phase: q.get("phase") };
  if (now.phase) phone.phase = now.phase;
  const people = players.map((p, i) => ({ slot: i + 1, name: p.name, colour: colourOf(i), player: { kind: "guest" as const, name: p.name } }));
  const puzzle = { type, partyRev: 1, seed, timeLimitMs: 120_000, crowdField: { id: GAMES[type]!.game.id, rev: GAMES[type]!.game.rev } } as never;
  root.render(<PartyPad seat={{ kind: "crowd", phone, line, stop: () => undefined } as never} state={(q.get("line") ?? "live") as never} puzzle={puzzle} mySlot={seat + 1} people={people as never} final={false} onHelp={() => undefined} {...({} as object)} />);
  theatre.draw = (t) => {
    phone.settled = states[Math.max(0, Math.min(states.length - 1, Math.floor(t)))]!;
    phone.own = (game.secrets?.held(phone.settled) ?? []).flatMap((ask) => (ask.seat === seat ? [[ask.hand, secrets.draw(ask)] as [number, number[]]] : []));
    move?.(t);
    theatre.ready = true;
  };
}

function after(states: PartyState[], game: (typeof GAMES)[PartyType]["game"]): void {
  const last = states.at(-1)!;
  const { places } = game.standing(last);
  const people = players.map((p, i) => ({ slot: i + 1, name: p.name, colour: colourOf(i), player: { kind: "guest" as const, name: p.name } }));
  const mine = { extra: { crowd: { place: places[seat] }, party: { parts: game.parts(last, seat) } } };
  root.render(<Result puzzle={{ type } as never} mine={mine as never} ending={"stored" as never} people={people as never} mySlot={seat + 1} label="Round 3 of 5" secondsLeft={8} next="Round results" onReplay={() => undefined} />);
  theatre.ready = true;
}

/** Every pose the cast has, side by side: to see what a new cast must be able to do. */
async function poses(): Promise<void> {
  const { PartyStage } = await import("../../../src/lib/three/party/stage");
  const raw = q.get("poses") === "raw";
  const { CAPTAIN_POSES } = await import("../../../src/lib/three/captain3d.data");
  const { PARTY_CAST_3D } = await import("../../../src/lib/three/party/cast");
  if (raw) {
    // The signed Captain's own poses, to choose from.
    const { captain3D } = await import("../../../src/lib/three/captain3d");
    const { loadProps } = await import("../../../src/lib/three/loader");
    const { CAPTAIN_3D_URL } = await import("../../../src/lib/three/captain3d.data");
    const props = await loadProps(CAPTAIN_3D_URL);
    PARTY_CAST_3D.figure = () => {
      const him = captain3D(props, {});
      return { root: him.root, stand: (name) => him.pose((CAPTAIN_POSES as never as Record<string, never>)[name]!), dispose: him.dispose };
    };
  }
  const names: PartyPoseName[] = raw ? (Object.keys(CAPTAIN_POSES).slice(0, 35) as PartyPoseName[]) : ["stand", "ready", "run", "brace", "flail", "fall", "land", "jump", "duck", "windup", "shove", "hit", "ride", "hang", "aim", "carry", "cheer", "proud", "sad", "still"];
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: 1600, height: 900 });
  Object.assign(canvas.style, { width: "1600px", height: "900px" });
  document.body.prepend(canvas);
  const all = names.map((name, i) => ({ seat: i, name, ink: inkOf(i % 32), mark: markOf(i % 32) }));
  const state = { tick: 0, rng: 0, n: 20, seats: [], events: [] } as unknown as PartyState;
  const stage = await PartyStage.open(canvas, { light: "studio", air: { colour: "#39456A" }, make: (kit) => ({ draw: () => { names.forEach((pose, i) => kit.who(i, { x: ((i % 7) - 3) * 3.4, z: Math.floor(i / 7) * 4 - (raw ? 8 : 4), pose, face: 1.1, gone: 0.9 })); kit.camera({ at: [0, 0.6, 0], back: raw ? 30 : 22, down: 0.6 }); } }) }, all, state, () => undefined);
  const spots = stage!.draw({ s: state, n: state, k: 0, tick: 0 }, 1000, 1600, 900);
  for (const p of spots) {
    const label = document.createElement("span");
    label.textContent = names[p.seat]!;
    Object.assign(label.style, { position: "absolute", left: `${p.x * 1600}px`, top: `${p.y * 900 - 14}px`, color: "white", font: "700 16px system-ui", transform: "translateX(-50%)" });
    document.body.append(label);
  }
  theatre.ready = true;
}

/** The cast's head and shoulders in each room colour, a strip at a time (scripts/party/portraits.ts). */
export async function portraits(): Promise<void> {
  const { PARTY_CAST_3D } = await import("../../../src/lib/three/party/cast");
  const { createHost } = await import("../../../src/lib/three/host");
  const { applyLighting } = await import("../../../src/lib/three/lighting");
  const { cameraMatrices } = await import("../../../src/lib/three/projection");
  const THREE = await import("three");
  await PARTY_CAST_3D.load();
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { width: "150px", height: "150px", display: "block" });
  document.body.prepend(canvas);
  const host = createHost(canvas, () => undefined)!;
  host.scene.background = new THREE.Color("#3A3D46");
  applyLighting(host.renderer, host.scene, "studio", 30);
  const rim = new THREE.DirectionalLight("#CFE0FF", 2.2);
  rim.position.set(-6, 6, -8);
  host.scene.add(rim);
  host.setCamera(cameraMatrices({ eye: [0.9, 1.85, 2.5], target: [0.02, 1.66, 0], up: [0, 1, 0], fovY: 16.5 }, 150, 150));
  theatre["portrait"] = (colour: number) => {
    const him = PARTY_CAST_3D.figure(0, inkOf(colour), { lite: false, shadow: false });
    him.root.rotation.y = -Math.PI / 2 + 0.25;
    him.stand("stand", 0, 600, 1000);
    host.scene.add(him.root);
    host.render(150, 150, 2);
    const url = canvas.toDataURL("image/png");
    him.root.removeFromParent();
    return url;
  };
  theatre.ready = true;
}

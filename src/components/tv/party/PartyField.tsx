/**
 * A party game's picture on the TV: the 3D field, a name over every player, and the one line the game says now and then. It is
 * given what to draw (`look`) and never knows where that came from: the live match (TvParty.tsx), or a made one (scripts/party).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import type { PartyState } from "@/lib/live/games/party/kit";
import type { PartyType } from "@/lib/party/catalogue";
import { PARTY_TV, type PartyCall, type PartyTv } from "@/lib/party/tvCall";
import { playCueSlot } from "@/lib/sound";
import type { NameAt, PartyPlayer, PartyStage, Seen } from "@/lib/three/party/stage";
import { PartyMarkIcon } from "@/components/party/PartyPortrait";
import "./tvParty.css";

const [W, H] = [1920, 1080];
/** A TV's canvas is never drawn larger than this, in pixels: its browser is often a weak one. */
const MOST_W = 1920;
/** How long a player who asked "Find me" is shown, ms. */
const FOUND_MS = 2_600;

export interface PartyFieldProps {
  type: PartyType;
  players: readonly PartyPlayer[];
  /** The moment to draw, and the time in ms it is drawn at; null while there is none. */
  look: () => { seen: Seen; time: number } | null;
  /** When each seat last asked to be found, by the same clock. */
  found?: (seat: number) => number;
  sound?: boolean;
  /** Draws on its own clock; else once for every call of what it is given. */
  drive?: (draw: () => void) => () => void;
  onFail?: () => void;
}
const onFrames = (draw: () => void): (() => void) => {
  let frame = 0;
  const loop = (): void => {
    frame = arenaFrame(loop);
    draw();
  };
  frame = arenaFrame(loop);
  return () => cancelArenaFrame(loop, frame);
};

/** Names never lie over one another: from the front of the field back, each goes up until it is clear. */
export function spread(
  names: readonly (NameAt & { w: number; h: number })[],
): { seat: number; x: number; y: number }[] {
  const put: { x: number; y: number; w: number; h: number }[] = [];
  return [...names]
    .sort((a, b) => b.y - a.y)
    .map(({ seat, x, y, w, h }) => {
      const at = {
        x: Math.min(W - w / 2 - 12, Math.max(w / 2 + 12, x * W)),
        y: Math.min(H - 30, y * H),
        w,
        h,
      };
      for (let tries = 0; tries < names.length; tries++) {
        const over = put.find(
          (q) =>
            Math.abs(q.x - at.x) < (q.w + w) / 2 + 4 && at.y > q.y - q.h - 2 && at.y - h < q.y + 2,
        );
        if (!over) break;
        at.y = over.y - over.h - 3;
      }
      if (at.y < h + 8) {
        // No room left above: the nearest clear place to where it belongs.
        const clear = (ax: number, ay: number): boolean =>
          put.every(
            (q) =>
              Math.abs(q.x - ax) >= (q.w + w) / 2 + 4 || ay <= q.y - q.h - 2 || ay - h >= q.y + 2,
          );
        const home = { x: at.x, y: Math.max(h + 8, Math.min(H - 30, y * H)) };
        let least = Infinity;
        for (let down = h + 8; down < H - 30; down += h / 2)
          for (let side = w / 2 + 12; side <= W - w / 2 - 12; side += w / 6) {
            const far = Math.abs(side - home.x) + Math.abs(down - home.y);
            if (far < least && clear(side, down)) [least, at.x, at.y] = [far, side, down];
          }
      }
      put.push(at);
      return { seat, x: at.x, y: at.y };
    });
}

export function PartyField({
  type,
  players,
  look,
  found,
  sound = false,
  drive = onFrames,
  onFail,
}: PartyFieldProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const labels = useRef(new Map<number, HTMLSpanElement>());
  const sizes = useRef(new Map<number, { w: number; h: number }>());
  const [call, setCall] = useState<PartyCall | null>(null);
  /** Where the big line's words are, measured once as it comes up. */
  const lines = useRef<{ x: number; y: number; w: number; h: number }[]>([]);
  /** Every name on the picture, where it was last put. */
  const placed = useRef<{ label: HTMLElement; x: number; y: number; w: number; h: number }[]>([]);
  // The big line has the place to itself for the moment it is up.
  const clear = useCallback(() => {
    for (const { label, x, y, w, h } of placed.current)
      label.style.visibility = lines.current.some(
        (b) => x + w / 2 > b.x && x - w / 2 < b.x + b.w && y > b.y && y - h < b.y + b.h,
      )
        ? "hidden"
        : "visible";
  }, []);
  const callAt = useCallback(
    (node: HTMLDivElement | null) => {
      lines.current = node
        ? ([...node.children] as HTMLElement[]).map((el) => ({
            x: el.offsetLeft,
            y: node.offsetTop + el.offsetTop,
            w: el.offsetWidth,
            h: el.offsetHeight,
          }))
        : [];
      clear();
    },
    [clear],
  );
  const props = useRef({ look, found, sound, onFail });
  props.current = { look, found, sound, onFail };

  useEffect(() => {
    let live = true;
    let stage: PartyStage<PartyState> | null = null;
    let tv: PartyTv | null = null;
    let opening = false;
    let said = "";
    let heard = -1;
    const nameOf = (seat: number): string =>
      players.find((p) => p.seat === seat)?.name ?? "Somebody";
    const open = async (first: PartyState): Promise<void> => {
      opening = true;
      try {
        const [{ PartyStage }, { PARTY_SCENES }, words] = await Promise.all([
          import("@/lib/three/party/stage"),
          import("@/lib/three/party/scenes"),
          PARTY_TV[type](),
        ]);
        const { scene } = await PARTY_SCENES[type]();
        if (!live || !canvas.current) return;
        tv = words.tv;
        stage = await PartyStage.open(canvas.current, scene, players, first, () =>
          props.current.onFail?.(),
        );
        if (!stage) props.current.onFail?.();
        else if (!live) stage.dispose();
      } catch (error) {
        console.error("The party game's picture did not open", error);
        props.current.onFail?.();
      }
    };
    const draw = (): void => {
      const now = props.current.look();
      const node = canvas.current;
      if (!now || !node) return;
      if (!opening) void open(now.seen.s);
      if (!stage || !tv) return;
      const box = node.getBoundingClientRect();
      const wide = Math.min(MOST_W, Math.round(box.width * (window.devicePixelRatio || 1)));
      if (wide < 2) return;
      const names = stage.draw(now.seen, now.time, wide, Math.round((wide * H) / W));
      node.dataset["drawn"] = String(now.seen.s.tick);
      const many = players.length > 9;
      // Out of the picture, out of sight: a name never clings to its edge.
      const sized = names
        .filter((at) => at.x > -0.02 && at.x < 1.02 && at.y > -0.12 && at.y < 1.04)
        .map((at) => {
          let size = sizes.current.get(at.seat);
          const label = labels.current.get(at.seat);
          if (!size && label)
            sizes.current.set(at.seat, (size = { w: label.offsetWidth, h: label.offsetHeight }));
          const asked = now.time - (props.current.found?.(at.seat) ?? -Infinity);
          const big =
            asked >= 0 && asked < FOUND_MS
              ? 1.9 + 0.16 * Math.sin(asked / 90)
              : Math.min(1.25, Math.max(many ? 0.8 : 0.95, 0.55 + at.size * 0.32));
          return { ...at, big, w: (size?.w ?? 120) * big, h: (size?.h ?? 40) * big };
        });
      const spots = new Map(spread(sized).map((p) => [p.seat, p]));
      placed.current = [];
      for (const [seat, label] of labels.current) {
        const at = spots.get(seat);
        const own = sized.find((p) => p.seat === seat);
        if (!at || !own) {
          label.style.visibility = "hidden";
          continue;
        }
        placed.current.push({ label, x: at.x, y: at.y, w: own.w, h: own.h });
        label.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%) scale(${own.big.toFixed(3)})`;
        label.toggleAttribute("data-faint", own.faint);
        label.toggleAttribute("data-found", own.big > 1.5);
      }
      clear();
      const { s, n, tick } = now.seen;
      if (props.current.sound && heard >= 0 && tick - heard < 60)
        for (const [kind, at] of n.events)
          if (at > heard && at <= tick && tv.sounds[kind]) playCueSlot(...tv.sounds[kind]!);
      heard = tick;
      const next = tv.call(s, nameOf);
      const words = JSON.stringify(next);
      if (words !== said) {
        said = words;
        setCall(next);
      }
    };
    const stop = drive(draw);
    return () => {
      live = false;
      stop();
      stage?.dispose();
    };
  }, [type, players]); // eslint-disable-line react-hooks/exhaustive-deps

  const ink = players.find((p) => p.seat === call?.seat)?.ink;
  return (
    <div className="tvp-field" data-tv-party={type}>
      <canvas ref={canvas} aria-hidden="true" />
      {players.map((p) => (
        <span
          key={p.seat}
          ref={(node) =>
            void (node ? labels.current.set(p.seat, node) : labels.current.delete(p.seat))
          }
          className="tvp-name"
          style={{ "--pc": p.ink } as React.CSSProperties}
          data-party-name={p.seat}
        >
          <PartyMarkIcon mark={p.mark} size={22} />
          {p.name}
        </span>
      ))}
      {call ? (
        <div
          ref={callAt}
          className="tvp-call"
          key={call.big}
          data-win={call.win ? "" : undefined}
          style={ink ? ({ "--pc": ink } as React.CSSProperties) : undefined}
          role="status"
        >
          <b>
            {call.win && call.win.length < 4
              ? call.win
                  .map((seat) => players.find((p) => p.seat === seat))
                  .map(
                    (p) =>
                      p && (
                        <PartyMarkIcon
                          key={p.seat}
                          mark={p.mark}
                          size={76}
                          style={{ "--pc": p.ink } as React.CSSProperties}
                        />
                      ),
                  )
              : null}
            {call.big}
          </b>
          {call.places && (
            <ol className="tvp-places">
              {players
                .filter((p) => (call.places?.[p.seat] ?? 0) > 0)
                .sort((a, b) => call.places![a.seat]! - call.places![b.seat]!)
                .map((p) => (
                  <li key={p.seat} style={{ "--pc": p.ink } as React.CSSProperties}>
                    <strong>{call.places![p.seat]}</strong>
                    {p.name}
                  </li>
                ))}
            </ol>
          )}
          {call.small ? <span>{call.small}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

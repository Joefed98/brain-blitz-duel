/**
 * Apex's tilt and two-thumb steering (the Sports redesign, Dec 2026; input mapping only, no stamp). A see-through layer
 * over the world box that sends exactly the joystick's event (RACING_INPUT_STICK, a = steer, b = pedal) through the
 * stage's own push, so the sim, the input log and the server's replay are unchanged (racingSteer.ts holds the pure
 * mappings, three-racing-check proves them). The stick scheme renders nothing here: the canvas's joystick is unchanged.
 *
 * The marks (the lean arc, the held zone in gold) and the one-time hint are drawn by the 3D view's HUD; on the 2D
 * fallback the hint shows here, low on the screen.
 */
import { useEffect, useRef, useState } from "react";
import type { PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import {
  markRacingSteerHintSeen,
  racingSteerHintSeen,
  racingSteerLive,
  RACING_STEER_HINT,
  setRacingSteerLive,
  thumbsPayload,
  tiltPayload,
  type RacingSteerScheme,
} from "@/lib/arcade/racingSteer";

/** The 2D fallback's hint: its time on screen (ms) from the race turning live (the lights and the first seconds). */
const HINT_MS = 12000;

/** The device's lean to the right (degrees) in the screen's own frame. */
function leanOf(event: DeviceOrientationEvent): number {
  const angle = typeof screen !== "undefined" && screen.orientation ? screen.orientation.angle : 0;
  const beta = event.beta ?? 0;
  const gamma = event.gamma ?? 0;
  if (angle === 90) return beta;
  if (angle === 270 || angle === -90) return -beta;
  return gamma;
}

export function RacingSteerLayer({ scheme, push, active }: { scheme: Exclude<RacingSteerScheme, "stick">; push: (payload: PointerPayload) => void; active: boolean }) {
  const layer = useRef<HTMLDivElement | null>(null);
  const held = useRef(new Map<number, number>());
  const lean = useRef(0);
  const pushRef = useRef(push);
  pushRef.current = push;
  const activeRef = useRef(active);
  activeRef.current = active;
  const [hint, setHint] = useState(false);
  const firstRace = useRef<Partial<Record<RacingSteerScheme, boolean>>>({});

  const send = () => {
    const box = layer.current?.getBoundingClientRect();
    const xs = [...held.current.values()];
    if (scheme === "tilt") {
      const braking = xs.length > 0;
      setRacingSteerLive({ tiltDeg: lean.current, braking });
      if (activeRef.current) pushRef.current(tiltPayload(lean.current, braking));
    } else {
      const left = box ? xs.some((x) => x - box.left < box.width / 2) : false;
      const right = box ? xs.some((x) => x - box.left >= box.width / 2) : false;
      setRacingSteerLive({ left, right, braking: left && right });
      if (activeRef.current) pushRef.current(thumbsPayload(box ? xs.map((x) => x - box.left) : [], box?.width ?? 1));
    }
  };

  useEffect(() => {
    setRacingSteerLive({ scheme, tiltDeg: 0, braking: false, left: false, right: false });
    // Read once per scheme for this layer's life (an effect that runs again, as React's dev double run does, must not
    // read the mark it just wrote and lose the hint).
    const first = (firstRace.current[scheme] ??= !racingSteerHintSeen(scheme));
    // The 3D HUD shows it through the lights and the race's first seconds (by the sim's tick); the 2D fallback's line
    // goes HINT_MS after the race turns live (below).
    setRacingSteerLive({ hint: first });
    setHint(first);
    if (first) markRacingSteerHintSeen(scheme);
    if (scheme !== "tilt") return undefined;
    const onTilt = (event: DeviceOrientationEvent) => {
      lean.current = leanOf(event);
      send();
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheme]);

  // Lifting the throttle when the race is locked or over is the stage's business (it ignores pushes then); a scheme
  // that turns active with a finger already down sends its state once.
  useEffect(() => {
    if (active) send();
    if (!active || !hint) return undefined;
    const timer = setTimeout(() => setHint(false), HINT_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const down = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    held.current.set(event.pointerId, event.clientX);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    send();
  };
  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!held.current.has(event.pointerId)) return;
    held.current.set(event.pointerId, event.clientX);
    if (scheme === "thumbs") send();
  };
  const up = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!held.current.delete(event.pointerId)) return;
    send();
  };

  const live = racingSteerLive();
  return (
    <div
      ref={layer}
      data-racing-steer={scheme}
      className="absolute inset-0"
      style={{ touchAction: "none", zIndex: 2 }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(event) => event.preventDefault()}
    >
      {hint && !live.view3d ? (
        <p className="pointer-events-none absolute inset-x-4 bottom-24 whitespace-normal text-center text-xs font-bold text-white" style={{ textShadow: "0 1px 3px rgb(0 0 0 / 0.8)" }}>
          {RACING_STEER_HINT[scheme]}
        </p>
      ) : null}
    </div>
  );
}

import { useMemo, useState } from "react";

import type { DeskMounts } from "@/lib/gameFrame/arena";

/** The framed game screen's places (DeskFrameBoards draws them; GameLayout and RoomPanel portal into them); null when it is off. */
export function useDeskMounts(on: boolean, one: boolean): DeskMounts | null {
  const [left, setLeft] = useState<HTMLElement | null>(null);
  const [right, setRight] = useState<HTMLElement | null>(null);
  const [timer, setTimer] = useState<HTMLElement | null>(null);
  const [race, setRace] = useState<HTMLElement | null>(null);
  const [rounds, setRounds] = useState<HTMLElement | null>(null);
  const [tools, setTools] = useState<HTMLElement | null>(null);
  return useMemo(
    () => (on ? { one, left, setLeft, right, setRight, timer, setTimer, race, setRace, rounds, setRounds, tools, setTools } : null),
    [on, one, left, right, timer, race, rounds, tools],
  );
}

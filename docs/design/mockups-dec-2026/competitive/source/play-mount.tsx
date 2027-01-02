/** The footage page alone: window.play(shot). Kept apart from the mockups, so drawing goes on while it films. */
import { createRoot } from "react-dom/client";
import { Play, playRow, type Shot } from "./play";
const w = window as never as Record<string, unknown>;
w.play = async (s: Shot) => {
  const demo = await playRow(s), host = document.createElement("div");
  document.querySelector("#play")?.parentElement?.remove(); document.body.append(host);
  createRoot(host).render(<Play demo={demo} w={s.w} h={s.h} />);
};

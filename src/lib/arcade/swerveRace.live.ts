/** The picture the race's stage is flying with: its 3D view draws with the same one, so the thumbs and the camera are shared. Display only. */
import type { SvrView } from "./swerveRace.renderer";
let live: SvrView | null = null;
export const setSvrLive = (view: SvrView | null): void => {
  live = view;
};
export const svrLiveView = (): SvrView | null => live;

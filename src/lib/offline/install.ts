/**
 * Offline practice's background work (31 Oct 2026), started once by the root route: the <html data-offline>
 * marker, the service worker, and, whenever there is a connection (a few seconds after opening, on
 * reconnecting, on returning to the app and every few minutes), the queued runs sent for grading and then the
 * practice packs topped up.
 *
 * 8 Nov 2026 (the performance audit's item 2): the worker's own download (the app files, sounds and tiles, about
 * 30 MB) follows the packs' rules: nothing before this device's first finished practice round, nothing on
 * Save-Data, a metered or 2G-class connection or with Battery saver, nothing while a room, daily or challenge is
 * on screen (packs.ts offlineDownloadAllowed); and after a new build only the files that changed.
 */
import { playCueSlot } from "../sound";
import { openedGameOf } from "./assets";
import { installOnlineMarker, isOnline } from "./online";
import { offlineDownloadAllowed, readPacks, topUpPacks } from "./packs";
import { practiceStarted } from "./packGrowth";
import { flushQueue, readMyRuns } from "./queue";
import { installOfflineWorker, requestWorkerFill } from "./serviceWorker";

const FIRST_SYNC_MS = 3000;
const PERIODIC_SYNC_MS = 5 * 60_000;
/** A round still waiting after a send, with a signal (27 Dec 2026): tried again after each of these, not only every five minutes. */
const SEND_AGAIN_MS = [5_000, 15_000, 30_000, 60_000] as const;

/** Whether the worker's install may download now: as the packs, from the first finished practice round. */
function fillAtInstall(): boolean {
  return offlineDownloadAllowed() && practiceStarted();
}

/** The worker's download, when allowed: from the first finished round (or packs kept from before that rule). */
async function fillWorker(): Promise<void> {
  if (!offlineDownloadAllowed()) return;
  if (!practiceStarted() && (await readPacks()).length === 0) return;
  await requestWorkerFill();
}

/**
 * Sends the queue, then asks for the worker's download and tops up the packs (each does nothing without a
 * connection). The packs never wait for the worker's download: it runs in the worker, and a slow one (a large
 * first download, a font host that doesn't answer) must not hold the packs back.
 */
export function syncOffline(): Promise<void> {
  return flushQueue().then(() => {
    void fillWorker().catch(() => {});
    return topUpPacks();
  });
}

/**
 * N134 (Lane D, group 3): one sound as the connection drops (the slim offline banner appears) and as it comes back (it
 * goes). Never over a live game screen or arcade play screen (the banner is never drawn there either); a change
 * the browser reports twice sounds once (the slot's play cap).
 */
function connectionChanged(): void {
  if (document.querySelector("[data-game-stage], [data-arcade-play]")) return;
  playCueSlot("moment.offline.change");
}

/**
 * A picture of a game kept only once opened (assets.ts KEPT_ONCE_OPENED) that can't come, with no signal: drawn as nothing,
 * never the browser's broken-picture mark, and marked `data-missing` so the game's own styles can draw a plain shape there.
 * A result box's frame becomes a plain dark panel, so the figures on it still read (Flail draws its own).
 */
function pictureMissing(event: Event): void {
  const img = event.target;
  const inSvg = img instanceof SVGImageElement;
  if (!inSvg && !(img instanceof HTMLImageElement)) return;
  const path = new URL(inSvg ? img.href.baseVal : img.src, window.location.href).pathname;
  if (openedGameOf(path) === null) return;
  const box = /^\/(?:action|number)\/\w+\/box\.webp$/.test(path);
  img.setAttribute("data-missing", "");
  if (inSvg) {
    const panel = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    for (const name of ["x", "y", "width", "height"]) panel.setAttribute(name, img.getAttribute(name) ?? "0");
    panel.setAttribute("rx", "24");
    panel.style.fill = "var(--jz-bg-raised)";
    if (box && !img.previousElementSibling?.hasAttribute("data-missing-panel")) {
      panel.setAttribute("data-missing-panel", "");
      img.before(panel);
    }
    img.style.display = "none";
    return;
  }
  img.style.content = 'url("data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==")';
  if (box) Object.assign(img.style, { height: "100%", background: "var(--jz-bg-raised)", borderRadius: "24px" });
}

export function installOfflinePractice(): () => void {
  const stopMarker = installOnlineMarker();
  document.addEventListener("error", pictureMissing, true);
  window.addEventListener("offline", connectionChanged);
  window.addEventListener("online", connectionChanged);
  const stopWorker = installOfflineWorker(fillAtInstall);
  let again: number | undefined;
  let tries = 0;
  const kick = () => void syncOffline().then(sendAgain).catch(() => {});
  // Rounds the server itself failed on (`failures`) wait for the next ordinary try.
  const sendAgain = async () => {
    const waiting = isOnline() && (await readMyRuns()).some((r) => r.status === "queued" && !r.failures);
    window.clearTimeout(again);
    if (!waiting) tries = 0;
    else if (tries < SEND_AGAIN_MS.length) again = window.setTimeout(kick, SEND_AGAIN_MS[tries++]);
  };
  const signalBack = () => {
    tries = 0;
    void import("@/lib/duel/session").then((session) => session.forgetFailedRenewal()).catch(() => {}).then(kick);
  };
  const first = window.setTimeout(kick, FIRST_SYNC_MS);
  const periodic = window.setInterval(() => {
    if (document.visibilityState !== "hidden") kick();
  }, PERIODIC_SYNC_MS);
  const onVisible = () => {
    if (document.visibilityState === "visible") kick();
  };
  window.addEventListener("online", signalBack);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.removeEventListener("offline", connectionChanged);
    window.removeEventListener("online", connectionChanged);
    document.removeEventListener("error", pictureMissing, true);
    stopMarker();
    stopWorker();
    window.clearTimeout(first);
    window.clearInterval(periodic);
    window.clearTimeout(again);
    window.removeEventListener("online", signalBack);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

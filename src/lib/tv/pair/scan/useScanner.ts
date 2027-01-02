/**
 * The phone's camera looking for the square on a TV (docs/rooms-tv-jan2.md). The picture stays on the phone: a frame is read and thrown away,
 * nothing is kept or sent. The browser's own reader where it has one, ours (decode.ts) where it hasn't. A camera refused, missing or in use
 * is not an error: the code can be typed.
 */
import { useEffect, useRef, useState } from "react";

import { scannedTvCode } from "../pair";

/** How often a frame is looked at, and how wide it is made first. */
const LOOK_EVERY_MS = 160;
const LOOK_W = 480;

interface NativeReader {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}
type NativeReaderClass = { new (options: { formats: string[] }): NativeReader; getSupportedFormats?: () => Promise<string[]> };

async function nativeReader(): Promise<NativeReader | null> {
  try {
    const Reader = (window as unknown as { BarcodeDetector?: NativeReaderClass }).BarcodeDetector;
    if (!Reader || !(await Reader.getSupportedFormats?.())?.includes("qr_code")) return null;
    return new Reader({ formats: ["qr_code"] });
  } catch {
    return null;
  }
}

export type CameraState = "asking" | "on" | "off";

/** `onCode` is called once for each code that comes into view; the same one again only after it has been out of the frame's sight for a while. */
export function useScanner(on: boolean, onCode: (code: string) => void): { video: React.RefObject<HTMLVideoElement | null>; camera: CameraState } {
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<CameraState>("asking");
  const tell = useRef(onCode);
  tell.current = onCode;
  useEffect(() => {
    if (!on) return;
    let live = true;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = { code: "", at: 0 };
    const stop = () => stream?.getTracks().forEach((t) => t.stop());
    const saw = (text: string | null) => {
      const code = text && scannedTvCode(text);
      if (!code) return;
      const again = code === last.code && Date.now() - last.at < 4_000;
      last = { code, at: Date.now() };
      if (!again) tell.current(code);
    };
    void (async () => {
      setCamera("asking");
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } });
        const el = video.current;
        if (!live || !el) return stop();
        el.srcObject = stream;
        await el.play();
        if (!live) return;
        setCamera("on");
        const own = await nativeReader();
        const reader = own ? null : (await import("./decode")).decodeSquare;
        const canvas = document.createElement("canvas");
        const ctx = reader ? canvas.getContext("2d", { willReadFrequently: true }) : null;
        const look = async () => {
          if (!live) return;
          try {
            if (el.videoWidth && !document.hidden) {
              if (own) saw((await own.detect(el)).map((found) => found.rawValue).find((text) => scannedTvCode(text)) ?? null);
              else if (ctx && reader) {
                canvas.width = Math.min(LOOK_W, el.videoWidth);
                canvas.height = Math.round((canvas.width * el.videoHeight) / el.videoWidth);
                ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
                const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const grey = new Uint8Array(canvas.width * canvas.height);
                for (let i = 0, p = 0; i < grey.length; i++, p += 4) grey[i] = (data[p]! * 77 + data[p + 1]! * 150 + data[p + 2]! * 29) >> 8;
                saw(reader({ width: canvas.width, height: canvas.height, grey }));
              }
            }
          } catch {
            /* a frame that couldn't be read: the next one */
          }
          if (live) timer = setTimeout(() => void look(), LOOK_EVERY_MS);
        };
        void look();
      } catch {
        stop();
        if (live) setCamera("off");
      }
    })();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      stop();
    };
  }, [on]);
  return { video, camera };
}

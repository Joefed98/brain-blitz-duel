import qrcode from "qrcode-generator";
import { useMemo } from "react";

import { APP_URL } from "@/config/appUrl";
import { roomInvite } from "@/lib/duel/roomLink";

/** The room's join link, as every Copy and Share sends it (roomLink.ts), on the app's own address. */
export function tvJoinLink(roomCode: string): string {
  return roomInvite(roomCode, APP_URL.replace(/\/$/, "")).link;
}

/**
 * The QR code a phone scans to join (the room TV's lobby, 5 Dec 2026): the room's link, error correction M, drawn as one
 * SVG path in whole modules with the four-module quiet zone, dark on a light tile so every camera reads it. The TV page
 * only (qrcode-generator is imported by nothing else).
 */
export function tvQrPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 4;
  let d = "";
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!qr.isDark(r, c)) {
        c++;
        continue;
      }
      let run = 1;
      while (c + run < n && qr.isDark(r, c + run)) run++;
      d += `M${c + quiet} ${r + quiet}h${run}v1h-${run}z`;
      c += run;
    }
  }
  return { size: n + 2 * quiet, d };
}

export function TvJoinQr({ roomCode, size }: { roomCode: string; size: number }) {
  const link = tvJoinLink(roomCode);
  const qr = useMemo(() => tvQrPath(link), [link]);
  return (
    <div className="tv-qr" data-tv-qr={link}>
      <svg className="tv-qr-code" width={size} height={size} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label={`QR code to join room ${roomCode}`}>
        <rect width={qr.size} height={qr.size} className="tv-qr-light" />
        <path d={qr.d} className="tv-qr-dark" />
      </svg>
      <p className="tv-qr-label">Scan to join</p>
      <p className="tv-qr-code-line">
        or enter <b>{roomCode}</b>
      </p>
    </div>
  );
}

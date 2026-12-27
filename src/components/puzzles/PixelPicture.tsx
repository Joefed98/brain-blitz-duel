import { useEffect, useRef } from "react";
import { canvasRatio } from "@/lib/battery";

/**
 * One of a game's own pixel pictures (a key, a dot), `size` CSS px across. The canvas holds every pixel the picture takes on
 * the screen (the shared cap of 2 a CSS px) and the art is stepped up into it in hard squares, as the game's world is; until
 * 27 Dec 2026 it held the art's own few pixels and the browser enlarged them, so on a computer it was drawn at about half size.
 */
export function PixelPicture({ make, size }: { make: () => HTMLCanvasElement | null; size: number }) {
  const node = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = node.current;
    const art = make();
    const x = c?.getContext("2d");
    if (!c || !art || !x) return;
    const px = Math.round(size * canvasRatio());
    c.width = px;
    c.height = px;
    x.imageSmoothingEnabled = false;
    x.drawImage(art, 0, 0, px, px);
  }, [make, size]);
  return <canvas ref={node} aria-hidden="true" style={{ display: "block", width: size, height: size, imageRendering: "pixelated", pointerEvents: "none" }} />;
}

/**
 * Captain Joulz's landing for the final round (src/components/moments/stage/scenes/final.tsx): forty pictures at thirty a
 * second and one still for his reflection (docs/design/room-moments/captain/, rendered from the app's own model), cropped
 * to what is drawn and packed on one sheet, public/captain/final.webp, with each picture's place in
 * src/components/moments/stage/captainSheet.data.ts.
 *
 *   bun scripts/captain-final-sheet.ts          rebuild
 *   bun scripts/captain-final-sheet.ts --check  rebuild in memory and fail if anything on disk differs
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const ROOT = join(import.meta.dir, "..");
const SOURCE = join(ROOT, "docs/design/room-moments/captain");
const OUT = join(ROOT, "public/captain");
const DATA = join(ROOT, "src/components/moments/stage/captainSheet.data.ts");
const FRAMES = [...Array.from({ length: 40 }, (_, i) => `land-${String(i).padStart(2, "0")}`), "count"];
const WIDTH = 2048;

/** What Reduce Motion shows of him: landed, fist up, and the reflection's still (final.tsx's held pictures). */
const STILLS = [18, 39, 40];

export async function buildCaptainSheet(): Promise<{ files: Map<string, Buffer>; data: string }> {
  const cut: { i: number; img: Awaited<ReturnType<typeof loadImage>>; x: number; y: number; w: number; h: number }[] = [];
  let size = 0;
  for (const [i, name] of FRAMES.entries()) {
    const img = await loadImage(readFileSync(join(SOURCE, `${name}.webp`)));
    size = img.width;
    const c = createCanvas(img.width, img.height), g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, img.width, img.height).data;
    let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
    for (let y = 0; y < img.height; y++)
      for (let x = 0; x < img.width; x++)
        if (px[(y * img.width + x) * 4 + 3]! > 6) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    cut.push(x1 < 0 ? { i, img, x: 0, y: 0, w: 0, h: 0 } : { i, img, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  const files = new Map<string, Buffer>();
  const pack = async (file: string, frames: typeof cut) => {
    // Rows of falling height, one pixel apart.
    const at = new Map<number, [number, number]>();
    let x = 0, y = 0, row = 0, wide = 0;
    for (const f of [...frames].sort((a, b) => b.h - a.h || a.i - b.i)) {
      if (x + f.w > WIDTH) {
        x = 0;
        y += row + 1;
        row = 0;
      }
      at.set(f.i, [x, y]);
      x += f.w + 1;
      wide = Math.max(wide, x);
      row = Math.max(row, f.h);
    }
    const sheet = createCanvas(wide, y + row), g = sheet.getContext("2d");
    for (const f of frames) if (f.w) g.drawImage(f.img, f.x, f.y, f.w, f.h, ...at.get(f.i)!, f.w, f.h);
    const bytes = Buffer.from(await sheet.encode("webp", 86));
    files.set(file, bytes);
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
    const rows = frames.map((f) => `    ${f.i}: [${[...at.get(f.i)!, f.w, f.h, f.x, f.y].join(", ")}],`).join("\n");
    return `{\n  url: "/captain/${file}?v=${hash}",\n  frames: {\n${rows}\n  },\n}`;
  };
  const all = await pack("final.webp", cut), still = await pack("final-still.webp", cut.filter((f) => STILLS.includes(f.i)));
  const data = `// Made by scripts/captain-final-sheet.ts; don't edit.
/** Each picture on a sheet: its place there, its size, and where it sits in its square. Number 40 is his reflection's still. */
export interface CaptainArt {
  url: string;
  frames: Readonly<Record<number, readonly [sx: number, sy: number, w: number, h: number, dx: number, dy: number]>>;
}
/** The side of each square picture before cropping. */
export const CAPTAIN_SIZE = ${size};
export const CAPTAIN_LANDING: CaptainArt = ${all};
/** The three pictures Reduce Motion shows. */
export const CAPTAIN_STILLS: CaptainArt = ${still};
`;
  return { files, data };
}

if (import.meta.main) {
  const { files, data } = await buildCaptainSheet();
  if (process.argv.includes("--check")) {
    const same = [...files].every(([f, b]) => existsSync(join(OUT, f)) && readFileSync(join(OUT, f)).equals(b)) && existsSync(DATA) && readFileSync(DATA, "utf8") === data;
    console.log(same ? "PASS: the Captain's sheet is its pictures" : "FAIL: run bun scripts/captain-final-sheet.ts");
    process.exit(same ? 0 : 1);
  }
  mkdirSync(OUT, { recursive: true });
  for (const [f, b] of files) writeFileSync(join(OUT, f), b);
  writeFileSync(DATA, data);
  for (const [f, b] of files) console.log(f, `${(b.length / 1024).toFixed(0)} KB`);
}

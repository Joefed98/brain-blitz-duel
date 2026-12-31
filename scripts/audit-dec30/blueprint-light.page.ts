import { BP_ART } from "../../src/lib/three/blueprintBoardTypes";
import { createHost } from "../../src/lib/three/host";
import { roomMap } from "../../src/lib/three/lighting";

/** Run outside the game. Read back the diffuse mip of the exact room used for the full-detail view. */
export default function capture(): number[] {
  const host = createHost(document.createElement("canvas"), () => {}, { alpha: true });
  if (!host) throw new Error("Blueprint needs WebGL 2 for the light capture");
  try {
    const { renderer } = host;
    renderer.setClearColor(BP_ART.navyEdge, 0);
    const gl = renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext)) throw new Error("WebGL 2 unavailable");
    const target = roomMap(renderer);
    try {
      const mips = target.texture.mipmaps;
      if (!mips?.length || mips.at(-1)?.width !== 8 || mips.at(-1)?.height !== 8) throw new Error("Check the diffuse mip size");
      const grey: number[] = [];
      const rgba = new Uint16Array(8 * 8 * 4);
      for (let face = 0; face < 6; face++) {
        // Three flips the X axis of a loaded cube map relative to a render target.
        renderer.setRenderTarget(target, face < 2 ? 1 - face : face, mips.length - 1);
        gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.HALF_FLOAT, rgba);
        if (gl.getError() !== gl.NO_ERROR) throw new Error(`Could not read face ${face}`);
        for (let y = 0; y < 8; y++) {
          for (let x = 7; x >= 0; x--) {
            const i = (8 * y + x) * 4;
            if (!rgba[i] || rgba[i] !== rgba[i + 1] || rgba[i] !== rgba[i + 2] || rgba[i + 3] !== 0x3c00)
              throw new Error("Expected an opaque neutral room");
            grey.push(rgba[i]);
          }
        }
      }
      return grey;
    } finally {
      renderer.setRenderTarget(null);
      target.dispose();
    }
  } finally {
    host.dispose();
  }
}

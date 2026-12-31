import { CompressedCubeTexture, HalfFloatType, LinearFilter } from "three";
import { BLUEPRINT_GREY } from "./blueprintLight.data";

/**
 * All of Blueprint's software materials are Lambert. They sample only the diffuse end of the room map.
 * Use the same six 8 × 8 faces directly, without filtering the 256 × 256 room after play has started.
 * The room is neutral. The stored numbers are binary16 samples, with 0x3c00 for opaque alpha.
 */
export function blueprintDiffuse(): CompressedCubeTexture {
  const faces = Array.from({ length: 6 }, (_, face) => {
    const data = new Uint16Array(8 * 8 * 4);
    for (let i = 0; i < 64; i++) {
      const grey = BLUEPRINT_GREY[face * 64 + i]!;
      data.fill(grey, i * 4, i * 4 + 3);
      data[i * 4 + 3] = 0x3c00;
    }
    return { width: 8, height: 8, mipmaps: [{ data, width: 8, height: 8 }] };
  });
  // This Three.js texture type accepts explicit mip levels per face. Use its default RGBA format.
  const map = new CompressedCubeTexture(faces, undefined, HalfFloatType);
  map.minFilter = LinearFilter;
  map.isPMREMTexture = true;
  map.needsUpdate = true;
  return map;
}

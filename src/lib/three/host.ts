/**
 * The 3D engine's scene host (14 Dec 2026; display only). One WebGL renderer on the canvas the arcade stage lays over
 * the world box, a scene and a camera whose matrices are copied from projection.ts (never computed by three.js), so
 * what is drawn and what the checks project are the same numbers.
 */
import { NeutralToneMapping, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from "three";
import type { CameraMatrices } from "./projection";

export interface ThreeHost {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Copies a camera from projection.ts into the three.js camera. */
  setCamera(cam: CameraMatrices): void;
  /** Sizes the drawing buffer (CSS px × ratio) and draws the scene. */
  render(width: number, height: number, ratio: number): void;
  readonly lost: boolean;
  /**
   * Whether WebGL runs in software here (SwiftShader, llvmpipe: no GPU, as in headless Chromium and on a few broken
   * drivers). Views then draw the light tier (lighting.ts `liteMaterials`), whose cost per pixel is a fraction.
   */
  readonly software: boolean;
  dispose(): void;
}

/** The software tier's drawing-buffer scale (the CSS size is unchanged; the browser scales the canvas up). */
export const SOFTWARE_RATIO = 0.7;

/** The renderer's name says it is software GL (WEBGL_debug_renderer_info; false when the browser hides it). */
export function isSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software/i.test(name);
  } catch {
    return false;
  }
}

/** Copies projection.ts's matrices into a three.js camera (its own update is switched off). */
export function applyToThreeCamera(camera: PerspectiveCamera, cam: CameraMatrices): void {
  camera.matrixAutoUpdate = false;
  camera.matrixWorldAutoUpdate = false;
  camera.projectionMatrix.fromArray(cam.proj);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.matrixWorldInverse.fromArray(cam.view);
  camera.matrixWorld.copy(camera.matrixWorldInverse).invert();
  camera.matrix.copy(camera.matrixWorld);
  camera.matrixWorld.decompose(camera.position, camera.quaternion, camera.scale);
}

/** A host on `canvas`, or null when WebGL won't start. `onLost` fires once if the context is lost. */
export function createHost(canvas: HTMLCanvasElement, onLost: () => void): ThreeHost | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  let lost = false;
  // Screenshots (dev builds only) may ask for the full tier on software GL, to show what a phone's GPU draws.
  const fullAsked = import.meta.env.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_FULL__?: boolean }).__DUELZ_3D_FULL__ === true;
  const software = !fullAsked && isSoftwareGl(renderer.getContext());
  const lose = (e: Event) => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lose);
  let w = 0, h = 0, r = 0;
  return {
    renderer,
    scene,
    camera,
    get lost() {
      return lost;
    },
    software,
    setCamera(cam) {
      applyToThreeCamera(camera, cam);
    },
    render(width, height, ratio) {
      if (lost) return;
      if (width !== w || height !== h || ratio !== r) {
        w = width; h = height; r = ratio;
        // Software GL draws at SOFTWARE_RATIO of the ratio asked (every pixel is shaded on the CPU).
        renderer.setPixelRatio(software ? ratio * SOFTWARE_RATIO : ratio);
        renderer.setSize(width, height, false);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", lose);
      scene.traverse((o) => {
        const mesh = o as { geometry?: { dispose(): void }; material?: { dispose(): void } | { dispose(): void }[] };
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) m.dispose();
      });
      renderer.dispose();
    },
  };
}

/**
 * The 3D engine's scene host (14 Dec 2026; display only). One WebGL renderer on the canvas the arcade stage lays over
 * the world box, a scene and a camera whose matrices are copied from projection.ts (never computed by three.js), so
 * what is drawn and what the checks project are the same numbers.
 */
import { Matrix4, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from "three";
import type { CameraMatrices } from "./projection";

export interface ThreeHost {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Copies a camera from projection.ts into the three.js camera. */
  setCamera(cam: CameraMatrices): void;
  /**
   * Sizes the drawing buffer (CSS px × ratio) and draws the scene. `width` × `height` is the world box; a canvas the
   * stage lets bleed past it to the play screen's sides (`data-bleed-l` / `data-bleed-r`, CSS px) is drawn that much
   * wider through a widened frustum, so the world box's own pixels are exactly as without the bleed.
   */
  render(width: number, height: number, ratio: number): void;
  readonly lost: boolean;
  /**
   * Builds every shader the scene needs without holding the page up (30 Dec 2026): the browser compiles them side by side
   * and is asked whether it is done. False when they aren't ready within `maxMs` or one of them can't be built here.
   */
  compile(maxMs: number): Promise<boolean>;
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

/** Whether the picture just drawn is one flat colour, read at 25 places across it (in the frame that drew it). */
function flat(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const px = new Uint8Array(4);
  let first = -1;
  for (let i = 0; i < 25; i++) {
    gl.readPixels(Math.floor((gl.drawingBufferWidth * ((i % 5) + 0.5)) / 5), Math.floor((gl.drawingBufferHeight * (Math.floor(i / 5) + 0.5)) / 5), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const at = (px[0]! << 16) | (px[1]! << 8) | px[2]!;
    if (first < 0) first = at;
    else if (at !== first) return false;
  }
  return true;
}

let softwareProbe: boolean | null = null;
/** Whether this browser's WebGL is software, asked once on a throwaway canvas (before the real context is made). */
function probeSoftware(): boolean {
  if (softwareProbe !== null) return softwareProbe;
  softwareProbe = false;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl) {
      softwareProbe = isSoftwareGl(gl);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    softwareProbe = false;
  }
  return softwareProbe;
}

/**
 * A host on `canvas`, or null when WebGL won't start. `onLost` fires once if the context is lost. The full tier (a
 * GPU, or a capture that asks for it) draws antialiased with soft (PCF, blurred by each light's radius) shadows; the light tier (software GL) neither.
 */
export function createHost(canvas: HTMLCanvasElement, onLost: (why?: "drawing") => void, opts: { alpha?: boolean; mustPaint?: boolean } = {}): ThreeHost | null {
  // Screenshots (dev builds only) may ask for the full tier on software GL, to show what a phone's GPU draws.
  const fullAsked = import.meta.env.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_FULL__?: boolean }).__DUELZ_3D_FULL__ === true;
  const software = !fullAsked && probeSoftware();
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: !software, alpha: opts.alpha ?? false, stencil: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
  } catch {
    return null;
  }
  // A view laid over a page (Topsy-Turvy's board, a DOM puzzle) clears to transparent, so the page shows round it.
  if (opts.alpha) renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  let lost = false;
  const lose = (e: Event) => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    onLost();
  };
  /** The picture can't be drawn on this phone though its context stands: the same way out as a lost one, after this frame. */
  const giveUp = () => {
    if (lost) return;
    lost = true;
    setTimeout(() => onLost("drawing"), 0);
  };
  // A shader this phone can't build draws nothing and throws nothing (30 Dec 2026): three.js only logs it.
  renderer.debug.onShaderError = giveUp;
  let drawn = 0;
  canvas.addEventListener("webglcontextlost", lose);
  let w = 0, h = 0, r = 0, bl = 0, br = 0;
  const base = new Matrix4();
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
      base.copy(camera.projectionMatrix);
    },
    render(width, height, ratio) {
      if (lost) return;
      const l = Math.max(0, Math.round(Number(canvas.dataset["bleedL"] ?? 0) || 0));
      const rr = Math.max(0, Math.round(Number(canvas.dataset["bleedR"] ?? 0) || 0));
      if (width !== w || height !== h || ratio !== r || l !== bl || rr !== br) {
        w = width; h = height; r = ratio; bl = l; br = rr;
        // Software GL draws at SOFTWARE_RATIO of the ratio asked (every pixel is shaded on the CPU).
        renderer.setPixelRatio(software ? ratio * SOFTWARE_RATIO : ratio);
        renderer.setSize(width + l + rr, height, false);
      }
      // The bleed: clip x scaled by width ÷ full and shifted so the world box lands at its own pixels (x' = a·x + b·w).
      camera.projectionMatrix.copy(base);
      if (l || rr) {
        const full = width + l + rr;
        camera.projectionMatrix.premultiply(new Matrix4().set(width / full, 0, 0, (width + 2 * l) / full - 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
      }
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.render(scene, camera);
      // A whole world on an opaque canvas is never one flat colour: such a picture means nothing was drawn (asked once).
      if (opts.mustPaint && ++drawn === 2 && flat(renderer.getContext())) giveUp();
    },
    async compile(maxMs) {
      if (lost) return false;
      const done = await Promise.race([
        renderer.compileAsync(scene, camera).then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), maxMs)),
      ]);
      return done && !lost;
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

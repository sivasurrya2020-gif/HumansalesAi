import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type PerformanceTier = 'high' | 'balanced' | 'low';

const STORAGE_KEY = 'hs_3d_quality';

let cachedSoftwareGl: boolean | null = null;
let cachedWebGLSupport: boolean | null = null;

/** Detect WebGL2 availability once without leaking contexts. */
export function hasWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof document === 'undefined') {
    cachedWebGLSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    cachedWebGLSupport = Boolean(gl);
    if (gl && 'getExtension' in gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

/**
 * Probe the actual GPU renderer string (never UA) to detect software WebGL
 * (SwiftShader, llvmpipe, WARP, Basic Render). Used strictly to tune render cost.
 */
export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function loadPerformanceTier(): PerformanceTier {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'high' || saved === 'balanced' || saved === 'low') return saved;
  } catch {
    // ignore storage errors
  }
  if (!hasWebGLSupport()) return 'low';
  if (window.innerWidth < 768) return 'balanced';
  return 'high';
}

export function savePerformanceTier(tier: PerformanceTier): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // ignore storage errors
  }
}

/** Configure a modern PBR Three.js WebGLRenderer respecting software GL cost caps. */
export function createStudioRenderer(alpha = true): THREE.WebGLRenderer {
  const software = isSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    antialias: !software,
    alpha,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (alpha) {
    renderer.setClearColor(0x000000, 0);
  }
  return renderer;
}

/** Generate a procedural studio reflection environment map (zero external HDR assets). */
export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  const rt = pmrem.fromScene(env, 0.04);
  scene.environment = rt.texture;
  env.dispose();
  pmrem.dispose();
  return rt.texture;
}

/** Add balanced 3-point warm/cool studio lighting (max 3 lights, zero flat white flood). */
export function addStudioLighting(
  scene: THREE.Scene,
  opts?: { keyIntensity?: number; rimColor?: number; keyColor?: number; fillSky?: number }
): { key: THREE.DirectionalLight; hemi: THREE.HemisphereLight; rim: THREE.DirectionalLight } {
  const key = new THREE.DirectionalLight(opts?.keyColor ?? 0xfff5e8, opts?.keyIntensity ?? 2.4);
  key.position.set(4.5, 5.5, 5);
  scene.add(key);

  const hemi = new THREE.HemisphereLight(opts?.fillSky ?? 0x8fb8ff, 0x0f172a, 0.85);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight(opts?.rimColor ?? 0x3b82f6, 1.8);
  rim.position.set(-4.5, 2.5, -4);
  scene.add(rim);

  return { key, hemi, rim };
}

/** Software-WebGL frame pacer using fenceSync so CPU draws never starve the main thread. */
export function afterSoftwareDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  scheduleId: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        scheduleId(window.setTimeout(poll, 6));
      } else {
        if (sync) gl.deleteSync(sync);
        scheduleId(window.setTimeout(cb, 85));
      }
    };
    scheduleId(window.setTimeout(poll, 6));
    return;
  }
  scheduleId(window.setTimeout(cb, 110));
}

/** Thoroughly dispose geometries, materials, textures, and environment map. */
export function disposeSceneResources(scene: THREE.Scene, envTexture?: THREE.Texture | null): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => disposeMaterial(m));
    } else if (mat) {
      disposeMaterial(mat);
    }
  });
  if (envTexture) {
    envTexture.dispose();
  }
  scene.environment = null;
  scene.clear();
}

function disposeMaterial(material: THREE.Material): void {
  const std = material as THREE.MeshStandardMaterial;
  if (std.map) std.map.dispose();
  if (std.roughnessMap) std.roughnessMap.dispose();
  if (std.metalnessMap) std.metalnessMap.dispose();
  if (std.normalMap) std.normalMap.dispose();
  if (std.emissiveMap) std.emissiveMap.dispose();
  material.dispose();
}

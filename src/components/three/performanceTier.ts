export type PerformanceTier = 'high' | 'balanced' | 'low';

const STORAGE_KEY = 'hs_3d_quality';

let cachedWebGLSupport: boolean | null = null;

/** Detect WebGL2 availability once without importing Three.js into the main bundle. */
export function hasWebGLSupportLightweight(): boolean {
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

export function loadPerformanceTier(): PerformanceTier {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'high' || saved === 'balanced' || saved === 'low') return saved;
  } catch {
    // ignore storage errors
  }
  if (!hasWebGLSupportLightweight()) return 'low';
  return 'balanced';
}

export function savePerformanceTier(tier: PerformanceTier): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // ignore storage errors
  }
}

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  afterSoftwareDraw,
  applyStudioEnvironment,
  createStudioRenderer,
  disposeSceneResources,
  hasWebGLSupport,
  isSoftwareWebGL,
  PerformanceTier,
  prefersReducedMotion,
} from './webglUtils';

export interface SceneBuildContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  tier: PerformanceTier;
  isSoftwareGl: boolean;
  isDark: boolean;
  requestRender: () => void;
}

export interface SceneController {
  update?: (delta: number, elapsed: number, pointer: THREE.Vector2) => void;
  onThemeChange?: (isDark: boolean) => void;
  onResize?: (width: number, height: number) => void;
  dispose?: () => void;
}

interface ThreeCanvasProps {
  className?: string;
  tier: PerformanceTier;
  isDark?: boolean;
  continuous?: boolean;
  interactivePointer?: boolean;
  ariaLabel: string;
  fallback: React.ReactNode;
  buildScene: (ctx: SceneBuildContext) => SceneController;
}

const _pointer = new THREE.Vector2(0, 0);

/**
 * Isolated WebGL canvas host that keeps React HUD overlays strictly separated
 * from the Three.js DOM node, handles resize/context loss/reduced-motion/tier
 * switching, and cleans up every GPU resource on unmount.
 */
export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  className = '',
  tier,
  isDark = false,
  continuous = true,
  interactivePointer = true,
  ariaLabel,
  fallback,
  buildScene,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const buildRef = useRef(buildScene);
  buildRef.current = buildScene;

  const [contextLost, setContextLost] = useState(false);
  const [failed, setFailed] = useState(false);
  const controllerRef = useRef<SceneController | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const shouldRender3D = tier !== 'low' && hasWebGLSupport() && !failed && !contextLost;

  useEffect(() => {
    if (controllerRef.current?.onThemeChange) {
      controllerRef.current.onThemeChange(isDark);
    }
  }, [isDark]);

  useEffect(() => {
    if (!shouldRender3D) return;
    const container = mountRef.current;
    if (!container) return;

    const software = isSoftwareWebGL();
    const reduced = prefersReducedMotion();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(true);
    } catch {
      setFailed(true);
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    renderer.setSize(width, height, false);

    let envTex: THREE.Texture | null = null;
    try {
      envTex = applyStudioEnvironment(renderer, scene);
    } catch {
      // keep rendering with directional lighting if PMREM fails
    }

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let renderBusy = false;
    let renderDirty = false;
    const timer = new THREE.Timer();
    timer.connect(document);
    let safeElapsed = 0;

    const stepTimer = (timestamp?: number) => {
      timer.update(timestamp);
      const rawDelta = timer.getDelta();
      const delta = Number.isFinite(rawDelta) ? Math.max(0, Math.min(rawDelta, 0.05)) : 0;
      safeElapsed += delta;
      return delta;
    };

    const clearScheduled = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
        timeoutId = 0;
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame((timestamp) => {
        rafId = 0;
        if (disposed) return;
        renderDirty = false;
        const delta = stepTimer(timestamp);
        controllerRef.current?.update?.(delta, safeElapsed, _pointer);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (software) {
          afterSoftwareDraw(renderer, done, (id) => {
            timeoutId = id;
          });
        } else {
          done();
        }
      });
    };

    const controller = buildRef.current({
      scene,
      camera,
      renderer,
      tier,
      isSoftwareGl: software,
      isDark: isDarkRef.current,
      requestRender,
    });
    controllerRef.current = controller;

    if (!software) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // ignore shader prewarm edge cases
      }
    }

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      controllerRef.current?.onResize?.(w, h);
      if (!continuous || reduced) requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactivePointer || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (!continuous || reduced) requestRender();
    };
    const onPointerLeave = () => {
      _pointer.set(0, 0);
      if (!continuous || reduced) requestRender();
    };
    if (interactivePointer) {
      container.addEventListener('pointermove', onPointerMove, { passive: true });
      container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    let isVisible = true;
    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              const nextVisible = entry ? entry.isIntersecting : true;
              if (nextVisible === isVisible) return;
              isVisible = nextVisible;
              if (!continuous || reduced) return;
              if (isVisible) {
                timer.reset();
                startLoop();
              } else {
                clearScheduled();
              }
            },
            { threshold: 0.05 }
          )
        : null;
    visibilityObserver?.observe(container);

    const startLoop = () => {
      if (disposed || rafId || timeoutId || !isVisible) return;
      const tick = (timestamp?: number) => {
        if (disposed || !isVisible) {
          rafId = 0;
          return;
        }
        const delta = stepTimer(timestamp);
        controllerRef.current?.update?.(delta, safeElapsed, _pointer);
        renderer.render(scene, camera);
        if (software) {
          afterSoftwareDraw(renderer, () => tick(), (id) => {
            timeoutId = id;
          });
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    // Initial render frame
    if (!continuous || reduced) {
      requestRender();
    } else {
      startLoop();
    }

    return () => {
      disposed = true;
      clearScheduled();
      timer.dispose();
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      if (interactivePointer) {
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('pointerleave', onPointerLeave);
      }
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controllerRef.current?.dispose?.();
      controllerRef.current = null;
      disposeSceneResources(scene, envTex);
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [shouldRender3D, tier, continuous, interactivePointer]);

  if (!shouldRender3D) {
    return (
      <div className={`relative w-full h-full ${className}`} role="img" aria-label={ariaLabel}>
        {fallback}
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full select-none ${className}`}
      role="img"
      aria-label={ariaLabel}
    />
  );
};

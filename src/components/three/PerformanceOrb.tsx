import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface PerformanceOrbProps {
  tier: PerformanceTier;
  isDark?: boolean;
  /** Real user score out of 100 (0 when no sessions completed). */
  score: number;
  hasSessions: boolean;
  className?: string;
}

export const PerformanceOrb: React.FC<PerformanceOrbProps> = ({
  tier,
  isDark = false,
  score,
  hasSessions,
  className = '',
}) => {
  const pct = hasSessions ? Math.max(0, Math.min(100, score)) : 0;

  const buildScene = useCallback(
    ({ scene, camera, isDark: dark }: SceneBuildContext) => {
      camera.position.set(0, 0.25, 4.1);
      camera.lookAt(0, 0, 0);
      addStudioLighting(scene, {
        keyIntensity: 2.2,
        rimColor: pct >= 75 ? 0x10b981 : 0x3b82f6,
      });

      const group = new THREE.Group();
      scene.add(group);

      const sphereMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x0f172a : 0xe0ecff,
        metalness: dark ? 0.9 : 0.35,
        roughness: 0.14,
        emissive: pct >= 75 ? 0x10b981 : 0x3b82f6,
        emissiveIntensity: hasSessions ? 0.25 + (pct / 100) * 0.3 : 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.95, 36, 28), sphereMat);
      group.add(sphere);

      // Arc gauge reflecting actual score ratio (0-100)
      const arcAngle = hasSessions ? Math.max(0.15, (pct / 100) * Math.PI * 2) : Math.PI * 0.12;
      const trackMat = new THREE.MeshStandardMaterial({
        color: dark ? 0x334155 : 0xcbd5e1,
        metalness: 0.7,
        roughness: 0.38,
      });
      const track = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.032, 12, 64), trackMat);
      track.rotation.x = Math.PI * 0.36;
      group.add(track);

      const activeMat = new THREE.MeshStandardMaterial({
        color: pct >= 75 ? 0x10b981 : 0x3b82f6,
        metalness: 0.55,
        roughness: 0.2,
        emissive: pct >= 75 ? 0x10b981 : 0x2563eb,
        emissiveIntensity: hasSessions ? 0.65 : 0.1,
      });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.048, 12, 64, arcAngle), activeMat);
      arc.rotation.x = Math.PI * 0.36;
      group.add(arc);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(1.56, 0.012, 10, 64),
        new THREE.MeshStandardMaterial({ color: dark ? 0x94a3b8 : 0x475569, metalness: 0.9, roughness: 0.28 })
      );
      collar.rotation.y = Math.PI * 0.28;
      group.add(collar);

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          group.rotation.y = THREE.MathUtils.damp(group.rotation.y, pointer.x * 0.35 + elapsed * 0.15, 2.5, delta);
          group.rotation.x = THREE.MathUtils.damp(group.rotation.x, -pointer.y * 0.2, 2.5, delta);
          collar.rotation.z = -elapsed * 0.18;
        },
      };
    },
    [pct, hasSessions]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel={hasSessions ? `3D Performance Orb representing score ${pct} out of 100` : '3D Performance Orb waiting for first session'}
      className={className}
      fallback={
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-20 h-20 rounded-full border-2 border-[#2563EB]/30 bg-white/80 backdrop-blur-xl shadow-[0_10px_28px_-8px_rgba(37,99,235,0.25),inset_0_2px_6px_rgba(255,255,255,0.95)] flex items-center justify-center font-mono text-sm font-semibold text-[#0F172A]">
            {hasSessions ? pct : '—'}
          </div>
        </div>
      }
      buildScene={buildScene}
    />
  );
};

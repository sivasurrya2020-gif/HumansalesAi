import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface AchievementObjectProps {
  tier: PerformanceTier;
  isDark?: boolean;
  earned: boolean;
  className?: string;
}

/**
 * Precision-machined hexagonal titanium and sapphire medallion for certifications.
 */
export const AchievementObject: React.FC<AchievementObjectProps> = ({
  tier,
  isDark = false,
  earned,
  className = '',
}) => {
  const buildScene = useCallback(
    ({ scene, camera }: SceneBuildContext) => {
      camera.position.set(0, 0.15, 3.8);
      camera.lookAt(0, 0, 0);
      addStudioLighting(scene, {
        keyIntensity: earned ? 2.6 : 1.7,
        rimColor: earned ? 0x10b981 : 0x3b82f6,
      });

      const badge = new THREE.Group();
      scene.add(badge);

      // Hexagonal outer machined bezel
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.12, 0.22, 6),
        new THREE.MeshStandardMaterial({
          color: earned ? 0xdbe4f0 : 0x475569,
          metalness: 0.94,
          roughness: 0.2,
        })
      );
      bezel.rotation.x = Math.PI / 2;
      badge.add(bezel);

      // Recessed inner sapphire / graphite core plate
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 0.26, 6),
        new THREE.MeshPhysicalMaterial({
          color: earned ? 0x064e3b : 0x0f172a,
          metalness: 0.72,
          roughness: 0.18,
          emissive: earned ? 0x10b981 : 0x1d4ed8,
          emissiveIntensity: earned ? 0.55 : 0.18,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
        })
      );
      plate.rotation.x = Math.PI / 2;
      badge.add(plate);

      // Precision central octahedron emblem
      const crest = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({
          color: earned ? 0x34d399 : 0x60a5fa,
          metalness: 0.86,
          roughness: 0.14,
          emissive: earned ? 0x10b981 : 0x2563eb,
          emissiveIntensity: earned ? 0.7 : 0.25,
        })
      );
      crest.position.z = 0.22;
      badge.add(crest);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.36, 0.018, 12, 64),
        new THREE.MeshStandardMaterial({
          color: earned ? 0x10b981 : 0x3b82f6,
          metalness: 0.7,
          roughness: 0.25,
        })
      );
      badge.add(halo);

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          badge.rotation.y = Math.sin(elapsed * 0.6) * 0.42 + pointer.x * 0.35;
          badge.rotation.x = THREE.MathUtils.damp(badge.rotation.x, -pointer.y * 0.2, 2.5, delta);
          crest.rotation.y = elapsed * 0.7;
          halo.rotation.z = elapsed * 0.22;
        },
      };
    },
    [earned]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel={earned ? '3D Earned Certification Medallion' : '3D Certification Medallion preview'}
      className={className}
      fallback={null}
      buildScene={buildScene}
    />
  );
};

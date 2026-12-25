import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface AiNeuralCoreProps {
  tier: PerformanceTier;
  isDark?: boolean;
  /** Real overall average score (0-100) gently modulates ring tilt/energy. */
  score?: number;
  className?: string;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const NeuralCoreFallback: React.FC<{ isDark?: boolean }> = ({ isDark = false }) => (
  <div className="w-full h-full flex items-center justify-center">
    <svg viewBox="0 0 280 280" className="w-[82%] max-w-[320px] h-auto" aria-hidden="true">
      <defs>
        <radialGradient id="hsCoreGrad" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#6366f1" stopOpacity="0.72" />
          <stop offset="82%" stopColor="#8b5cf6" stopOpacity="0.4" />
          <stop offset="100%" stopColor={isDark ? '#050507' : '#E2E8F0'} stopOpacity="0.08" />
        </radialGradient>
        <linearGradient id="hsRingCyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <circle cx="140" cy="140" r="112" fill="none" stroke={isDark ? '#14161f' : '#CBD5E1'} strokeWidth="1" opacity="0.8" />
      <ellipse cx="140" cy="140" rx="106" ry="40" fill="none" stroke="url(#hsRingCyan)" strokeWidth="1.6" opacity="0.85" transform="rotate(-24 140 140)" />
      <ellipse cx="140" cy="140" rx="96" ry="34" fill="none" stroke="#8b5cf6" strokeWidth="1.2" opacity="0.65" transform="rotate(34 140 140)" />
      <circle cx="140" cy="140" r="48" fill="url(#hsCoreGrad)" />
      <circle cx="140" cy="140" r="24" fill="none" stroke="#f8fafc" strokeWidth="1" opacity="0.65" />
      <circle cx="228" cy="100" r="4.5" fill="#10b981" />
      <circle cx="52" cy="168" r="4" fill="#818cf8" />
      <circle cx="176" cy="48" r="3.5" fill="#B49AFF" opacity="0.9" />
    </svg>
  </div>
);

export const AiNeuralCore: React.FC<AiNeuralCoreProps> = ({
  tier,
  isDark = false,
  score = 0,
  className = '',
}) => {
  const buildScene = useCallback(
    ({ scene, camera, isDark: dark }: SceneBuildContext) => {
      camera.position.set(0, 0.2, 6.2);
      camera.lookAt(0, 0, 0);

      const { key, hemi, rim } = addStudioLighting(scene, {
        keyIntensity: dark ? 2.7 : 2.2,
        rimColor: 0x42d9ff,
        fillSky: dark ? 0x9874ff : 0xdbeafe,
      });

      // Secondary violet fill rim light for cinematic Midnight Luxury contrast
      const violetRim = new THREE.PointLight(0x9874ff, dark ? 3.2 : 1.6, 14);
      violetRim.position.set(-4.2, -2.1, 3.0);
      scene.add(violetRim);

      const root = new THREE.Group();
      scene.add(root);

      // 1. Inner crystalline neural nucleus (Midnight sapphire + electric blue/violet glow)
      const nucleusMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x0d1f45 : 0x2557b8,
        metalness: 0.78,
        roughness: 0.12,
        emissive: 0x4388ff,
        emissiveIntensity: 0.5 + (score / 100) * 0.4,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), nucleusMat);
      root.add(nucleus);

      // 2. Machined titanium inner cage (wireframe geodesic shell)
      const cageMat = new THREE.MeshStandardMaterial({
        color: dark ? 0x42d9ff : 0x334155,
        metalness: 0.92,
        roughness: 0.22,
        wireframe: true,
        transparent: true,
        opacity: dark ? 0.52 : 0.36,
      });
      const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.28, 1), cageMat);
      root.add(cage);

      // 3. Outer subtle translucent glass halo shell
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: dark ? 0x4388ff : 0xdbeafe,
        metalness: 0.08,
        roughness: 0.32,
        transparent: true,
        opacity: dark ? 0.11 : 0.18,
        depthWrite: false,
      });
      const outerShell = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), shellMat);
      outerShell.renderOrder = 2;
      root.add(outerShell);

      // 4. Primary brushed platinum orbital gimbal ring
      const metalLight = new THREE.MeshStandardMaterial({
        color: dark ? 0xf5f7ff : 0x475569,
        metalness: 0.95,
        roughness: 0.2,
      });
      const metalDark = new THREE.MeshStandardMaterial({
        color: 0x151d2e,
        metalness: 0.88,
        roughness: 0.34,
      });
      const ringBlueMat = new THREE.MeshStandardMaterial({
        color: 0x4388ff,
        metalness: 0.8,
        roughness: 0.18,
        emissive: 0x42d9ff,
        emissiveIntensity: 0.42,
      });
      const ringVioletMat = new THREE.MeshStandardMaterial({
        color: 0x9874ff,
        metalness: 0.78,
        roughness: 0.22,
        emissive: 0x9874ff,
        emissiveIntensity: 0.35,
      });

      const ringA = new THREE.Group();
      const torusA = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.032, 16, 88), metalLight);
      ringA.add(torusA);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.15, 12), metalDark);
        collar.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0);
        collar.rotation.z = a;
        ringA.add(collar);
      }
      ringA.rotation.set(Math.PI * 0.36, 0.25, -0.32);
      root.add(ringA);

      // 5. Secondary electric-blue & neon-cyan energy gimbal ring with emerald beacon
      const ringB = new THREE.Group();
      const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.022, 12, 88), ringBlueMat);
      ringB.add(torusB);
      const emeraldBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 12),
        new THREE.MeshStandardMaterial({
          color: 0x35d6a0,
          emissive: 0x35d6a0,
          emissiveIntensity: 0.95,
          roughness: 0.18,
          metalness: 0.3,
        })
      );
      emeraldBeacon.position.set(2.14, 0, 0);
      ringB.add(emeraldBeacon);
      ringB.rotation.set(-Math.PI * 0.28, -0.4, 0.55);
      root.add(ringB);

      // 6. Futuristic violet harmonic ring + precision outer tick ring
      const ringC = new THREE.Group();
      const torusC = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.013, 10, 96), ringVioletMat);
      ringC.add(torusC);
      const tickGeo = new THREE.BoxGeometry(0.022, 0.088, 0.022);
      const ticks = new THREE.InstancedMesh(tickGeo, metalLight, 24);
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        _dummy.position.set(Math.cos(ang) * 2.42, Math.sin(ang) * 2.42, 0);
        _dummy.rotation.set(0, 0, ang + Math.PI / 2);
        const s = i % 6 === 0 ? 1.55 : 0.72;
        _dummy.scale.set(1, s, 1);
        _dummy.updateMatrix();
        ticks.setMatrixAt(i, _dummy.matrix);
      }
      ticks.instanceMatrix.needsUpdate = true;
      ticks.computeBoundingSphere();
      ringC.add(ticks);
      ringC.rotation.set(Math.PI * 0.44, 0.1, 0.2);
      root.add(ringC);

      // 7. Instanced synaptic nodes positioned around geodesic shell
      const nodeCount = 42;
      const nodeGeo = new THREE.SphereGeometry(0.048, 12, 10);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.4,
        roughness: 0.18,
        emissive: 0x4388ff,
        emissiveIntensity: 0.7,
      });
      const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < nodeCount; i++) {
        const y = 1 - (i / (nodeCount - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        const radius = 1.52 + (i % 3 === 0 ? 0.13 : 0);
        _dummy.position.set(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius);
        _dummy.rotation.set(0, 0, 0);
        const scale = i % 5 === 0 ? 1.38 : 0.85;
        _dummy.scale.setScalar(scale);
        _dummy.updateMatrix();
        nodes.setMatrixAt(i, _dummy.matrix);
        _color.setHex(
          i % 8 === 0
            ? 0x35d6a0
            : i % 4 === 0
            ? 0x42d9ff
            : i % 3 === 0
            ? 0x9874ff
            : 0xf5f7ff
        );
        nodes.setColorAt(i, _color);
      }
      nodes.instanceMatrix.needsUpdate = true;
      if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;
      nodes.computeBoundingSphere();
      root.add(nodes);

      // 8. Neural filaments connecting inner nodes
      const linePositions: number[] = [];
      for (let i = 0; i < nodeCount; i += 2) {
        const y1 = 1 - (i / (nodeCount - 1)) * 2;
        const r1 = Math.sqrt(Math.max(0, 1 - y1 * y1));
        const t1 = golden * i;
        const j = (i + 5) % nodeCount;
        const y2 = 1 - (j / (nodeCount - 1)) * 2;
        const r2 = Math.sqrt(Math.max(0, 1 - y2 * y2));
        const t2 = golden * j;
        linePositions.push(
          Math.cos(t1) * r1 * 1.52,
          y1 * 1.52,
          Math.sin(t1) * r1 * 1.52,
          Math.cos(t2) * r2 * 1.52,
          y2 * 1.52,
          Math.sin(t2) * r2 * 1.52
        );
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x42d9ff,
        transparent: true,
        opacity: dark ? 0.36 : 0.25,
      });
      const filaments = new THREE.LineSegments(lineGeo, lineMat);
      root.add(filaments);

      // 9. Controlled ambient floating particles
      const dustCount = 72;
      const dustArr = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        const rad = 2.65 + (((i * 17) % 100) / 100) * 1.9;
        const phi = ((i * 73) % 360) * (Math.PI / 180);
        const theta = (((i * 137) % 180) - 90) * (Math.PI / 180);
        dustArr[i * 3] = Math.cos(phi) * Math.cos(theta) * rad;
        dustArr[i * 3 + 1] = Math.sin(theta) * rad * 0.85;
        dustArr[i * 3 + 2] = Math.sin(phi) * Math.cos(theta) * rad;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
      const dustMat = new THREE.PointsMaterial({
        color: dark ? 0xb49aff : 0x4388ff,
        size: 0.032,
        transparent: true,
        opacity: dark ? 0.52 : 0.3,
      });
      const dust = new THREE.Points(dustGeo, dustMat);
      scene.add(dust);

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          const targetRotY = pointer.x * 0.35;
          const targetRotX = -pointer.y * 0.24;
          root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetRotY, 3.2, delta);
          root.rotation.x = THREE.MathUtils.damp(root.rotation.x, targetRotX, 3.2, delta);

          nucleus.rotation.y = elapsed * 0.18;
          nucleus.rotation.x = elapsed * 0.09;
          // Subtle living energy pulse modulated by real score
          const baseEmissive = 0.45 + (score / 100) * 0.38;
          nucleusMat.emissiveIntensity = baseEmissive + Math.sin(elapsed * 1.9) * 0.12;

          cage.rotation.y = -elapsed * 0.12;
          cage.rotation.z = elapsed * 0.07;
          nodes.rotation.y = elapsed * 0.085;
          filaments.rotation.y = elapsed * 0.085;

          ringA.rotation.z = -0.32 + elapsed * 0.22;
          ringB.rotation.z = 0.55 - elapsed * 0.29;
          ringC.rotation.z = 0.2 + elapsed * 0.08;

          dust.rotation.y = elapsed * 0.035;
          root.position.y = Math.sin(elapsed * 0.85) * 0.075;
        },
        onThemeChange(nextDark: boolean) {
          key.intensity = nextDark ? 2.7 : 2.2;
          hemi.color.setHex(nextDark ? 0x9874ff : 0xdbeafe);
          rim.color.setHex(0x42d9ff);
          violetRim.intensity = nextDark ? 3.2 : 1.6;
          metalLight.color.setHex(nextDark ? 0xf5f7ff : 0x475569);
          cageMat.color.setHex(nextDark ? 0x42d9ff : 0x334155);
          cageMat.opacity = nextDark ? 0.52 : 0.36;
          nucleusMat.color.setHex(nextDark ? 0x0d1f45 : 0x2557b8);
          shellMat.opacity = nextDark ? 0.11 : 0.18;
          dustMat.color.setHex(nextDark ? 0xb49aff : 0x4388ff);
          dustMat.opacity = nextDark ? 0.52 : 0.3;
        },
      };
    },
    [score]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel="Interactive 3D HumanSales AI Neural Core"
      className={className}
      fallback={<NeuralCoreFallback isDark={isDark} />}
      buildScene={buildScene}
    />
  );
};

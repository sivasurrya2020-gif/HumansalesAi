import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext, SceneController } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

export interface SalesIntelligenceCoreProps {
  tier: PerformanceTier;
  isDark?: boolean;
  score?: number;
  className?: string;
}

const STAGE_LABELS = ['Lead', 'Qualified', 'Discovery', 'Proposal', 'Won'];
const STAGE_COLORS = [0x6366f1, 0x818cf8, 0x8b5cf6, 0xf59e0b, 0x10b981];

const _dummy = new THREE.Object3D();
const _tmpVec = new THREE.Vector3();

/** Crisp 2.5D architectural SVG fallback mirroring the consultative 3D Sales Intelligence scene. */
export const SalesIntelligenceFallback: React.FC<{ isDark?: boolean; score?: number }> = ({
  isDark = false,
  score = 68,
}) => {
  const norm = Math.max(0.18, Math.min(1, score / 100));
  const barHeights = [22, 34, 46, 62, 82].map((h) => Math.round(h * (0.55 + norm * 0.45)));
  const ink = isDark ? '#f8fafc' : '#090a0f';
  const muted = isDark ? '#64748b' : '#586985';
  const surface = isDark ? '#0c0d12' : '#FFFFFF';
  const stroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(13,20,34,0.12)';

  return (
    <div className="w-full h-full flex items-center justify-center p-2">
      <svg viewBox="0 0 360 270" className="w-full h-full max-w-[380px]" aria-hidden="true">
        <defs>
          <radialGradient id="hs-si-halo" cx="50%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={isDark ? '0.32' : '0.20'} />
            <stop offset="52%" stopColor="#8b5cf6" stopOpacity={isDark ? '0.16' : '0.09'} />
            <stop offset="100%" stopColor={isDark ? '#050507' : '#EFF6FF'} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hs-si-rail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="35%" stopColor="#818cf8" />
            <stop offset="68%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="hs-si-prism" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="55%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>

        <circle cx="180" cy="146" r="118" fill="url(#hs-si-halo)" />

        {/* Grounding perspective ring */}
        <ellipse
          cx="180"
          cy="192"
          rx="128"
          ry="34"
          fill={isDark ? 'rgba(16,25,42,0.55)' : 'rgba(233,239,248,0.7)'}
          stroke={stroke}
          strokeWidth="1"
        />

        {/* Curved 5-stage CRM Pipeline Rail */}
        <path
          d="M 48 164 Q 180 218 312 164"
          fill="none"
          stroke="url(#hs-si-rail)"
          strokeWidth="2.5"
          strokeOpacity="0.82"
        />
        {STAGE_LABELS.map((label, i) => {
          const t = i / 4;
          const x = 56 + t * 248;
          const y = 166 + Math.sin(t * Math.PI) * 28;
          const colors = ['#6366f1', '#818cf8', '#8b5cf6', '#f59e0b', '#10b981'];
          return (
            <g key={label} transform={`translate(${x}, ${y})`}>
              <rect
                x="-14"
                y="-6"
                width="28"
                height="12"
                rx="4"
                fill={surface}
                stroke={colors[i]}
                strokeWidth="1.2"
              />
              <circle cx="0" cy="0" r="2.2" fill={colors[i]} />
              <text
                x="0"
                y="18"
                textAnchor="middle"
                fill={muted}
                fontSize="8.5"
                fontFamily="Inter, sans-serif"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Relationship filaments */}
        <g stroke="#818cf8" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="3 3">
          <line x1="126" y1="112" x2="180" y2="96" />
          <line x1="234" y1="112" x2="180" y2="96" />
          <line x1="180" y1="96" x2="180" y2="146" />
          <line x1="88" y1="78" x2="180" y2="96" />
          <line x1="274" y1="84" x2="180" y2="96" />
        </g>

        {/* Satellite trust nodes */}
        <circle cx="88" cy="78" r="4.5" fill="#818cf8" opacity="0.85" />
        <circle cx="274" cy="84" r="4.5" fill="#8b5cf6" opacity="0.85" />
        <circle cx="116" cy="54" r="3" fill="#10b981" opacity="0.75" />

        {/* Consultation table */}
        <ellipse
          cx="180"
          cy="148"
          rx="42"
          ry="12"
          fill={isDark ? '#14161f' : '#FFFFFF'}
          stroke="#818cf8"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Executive Figure Left */}
        <g transform="translate(122, 118)">
          <circle cx="0" cy="-16" r="9.5" fill={ink} opacity="0.88" />
          <path d="M -14 26 L -12 -1 Q 0 -7 12 -1 L 14 26 Z" fill="#6366f1" opacity="0.92" />
          <path d="M -9 2 L 0 -3 L 9 2" fill="none" stroke="#818cf8" strokeWidth="1.3" opacity="0.85" />
        </g>

        {/* Executive Figure Right */}
        <g transform="translate(238, 118)">
          <circle cx="0" cy="-16" r="9.5" fill={ink} opacity="0.88" />
          <path d="M -14 26 L -12 -1 Q 0 -7 12 -1 L 14 26 Z" fill="#8b5cf6" opacity="0.88" />
          <path d="M -9 2 L 0 -3 L 9 2" fill="none" stroke="#f8fafc" strokeWidth="1.1" opacity="0.6" />
        </g>

        {/* Refined AI Prism Core above consultation table */}
        <g transform="translate(180, 96)">
          <polygon points="0,-20 14,0 0,20 -14,0" fill="url(#hs-si-prism)" opacity="0.94" />
          <polygon points="0,-20 14,0 0,2" fill="#FFFFFF" opacity="0.32" />
          <circle cx="0" cy="0" r="3.5" fill="#f8fafc" />
        </g>

        {/* 5-Bar Growth Staircase */}
        <g transform="translate(258, 148)">
          {barHeights.map((h, i) => (
            <rect
              key={i}
              x={i * 11}
              y={-h * 0.62}
              width="7.5"
              height={h * 0.62}
              rx="2.5"
              fill={i === 4 ? '#10b981' : i >= 2 ? '#818cf8' : '#6366f1'}
              opacity={0.45 + i * 0.13}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};

/** Helper to sculpt a refined executive bust/silhouette representing a human sales conversation participant. */
function buildExecutiveFigure(
  accentHex: number,
  bodyMat: THREE.MeshPhysicalMaterial,
  headMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();

  // Tapered pedestal base
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.12, 24),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      metalness: 0.72,
      roughness: 0.25,
      emissive: accentHex,
      emissiveIntensity: 0.28,
    })
  );
  pedestal.position.y = 0.06;
  g.add(pedestal);

  // Sculpted torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.66, 20), bodyMat);
  torso.position.y = 0.45;
  torso.scale.set(1.12, 1, 0.72);
  g.add(torso);

  // Shoulder arc
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), bodyMat);
  shoulders.position.y = 0.74;
  shoulders.scale.set(1.18, 0.44, 0.72);
  g.add(shoulders);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.14, 16), headMat);
  neck.position.y = 0.88;
  g.add(neck);

  // Sculpted head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 20), headMat);
  head.position.y = 1.07;
  head.scale.set(0.94, 1.08, 0.96);
  g.add(head);

  // Subtle rim halo ring behind shoulders (intelligence presence cue)
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.012, 10, 32),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.85,
      metalness: 0.6,
      roughness: 0.2,
    })
  );
  collarRing.position.set(0, 0.81, 0);
  collarRing.rotation.x = Math.PI / 2 - 0.15;
  g.add(collarRing);

  return g;
}

/**
 * Signature 3D Sales Intelligence Core:
 * Replaces the generic atom with a consultative sales conversation diorama,
 * curved 5-stage CRM pipeline rail, trust network filaments, traveling deal pulses,
 * real-score growth staircase, and refined central AI prism.
 */
export const SalesIntelligenceCore: React.FC<SalesIntelligenceCoreProps> = ({
  tier,
  isDark = false,
  score = 68,
  className = '',
}) => {
  const normalizedScore = Math.max(0.2, Math.min(1, score / 100));

  const buildScene = useCallback(
    (ctx: SceneBuildContext): SceneController => {
      const { scene, camera, tier: activeTier, isDark: startDark } = ctx;
      camera.position.set(0, 1.65, 6.2);
      camera.lookAt(0, 0.28, 0);

      const lights = addStudioLighting(scene, {
        keyColor: 0xf0f7ff,
        keyIntensity: startDark ? 2.35 : 2.5,
        fillSky: startDark ? 0x38bdf8 : 0xdde9ff,
        rimColor: startDark ? 0x38bdf8 : 0x818cf8,
      });

      const violetRim = new THREE.DirectionalLight(0x7c3aed, startDark ? 1.45 : 0.75);
      violetRim.position.set(4.5, 2.8, -3.5);
      scene.add(violetRim);

      const root = new THREE.Group();
      root.position.y = -0.35;
      scene.add(root);

      // Materials
      const plateMat = new THREE.MeshPhysicalMaterial({
        color: startDark ? 0x0e1627 : 0xdbe6f6,
        metalness: 0.48,
        roughness: 0.32,
        clearcoat: 0.5,
        transparent: true,
        opacity: startDark ? 0.88 : 0.94,
      });

      const glassSlabMat = new THREE.MeshPhysicalMaterial({
        color: startDark ? 0x14161f : 0xffffff,
        metalness: 0.12,
        roughness: 0.14,
        transmission: 0.28,
        clearcoat: 0.9,
        transparent: true,
        opacity: startDark ? 0.78 : 0.86,
      });

      const leftBodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x2659c7,
        metalness: 0.52,
        roughness: 0.26,
        clearcoat: 0.6,
      });

      const rightBodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x6b4ed6,
        metalness: 0.5,
        roughness: 0.28,
        clearcoat: 0.6,
      });

      const headMat = new THREE.MeshStandardMaterial({
        color: startDark ? 0xdbe6fb : 0x23314d,
        metalness: 0.35,
        roughness: 0.28,
      });

      // 1. Grounding architectural dais
      const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.08, 48), plateMat);
      baseDisc.position.y = -0.04;
      root.add(baseDisc);

      const baseRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.38, 0.015, 10, 72),
        new THREE.MeshStandardMaterial({
          color: startDark ? 0x38bdf8 : 0x6366f1,
          emissive: startDark ? 0x0284c7 : 0x6366f1,
          emissiveIntensity: startDark ? 0.95 : 0.45,
          metalness: 0.7,
          roughness: 0.2,
        })
      );
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.01;
      root.add(baseRing);

      // 2. Consultative Holographic Table (centerpiece)
      const tableGroup = new THREE.Group();
      const tableStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.32, 0.46, 24),
        new THREE.MeshStandardMaterial({
          color: startDark ? 0x14161f : 0x9bb0cf,
          metalness: 0.78,
          roughness: 0.22,
        })
      );
      tableStem.position.y = 0.23;
      tableGroup.add(tableStem);

      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.055, 36), glassSlabMat);
      tableTop.position.y = 0.48;
      tableGroup.add(tableTop);

      const tableGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.016, 10, 48),
        new THREE.MeshStandardMaterial({
          color: 0x818cf8,
          emissive: 0x818cf8,
          emissiveIntensity: startDark ? 1.0 : 0.5,
          metalness: 0.6,
          roughness: 0.18,
        })
      );
      tableGlow.rotation.x = Math.PI / 2;
      tableGlow.position.y = 0.5;
      tableGroup.add(tableGlow);
      root.add(tableGroup);

      // 3. Two Consultative Executive Figures facing each other across the table
      const repFigure = buildExecutiveFigure(0x818cf8, leftBodyMat, headMat);
      repFigure.position.set(-1.18, 0, -0.05);
      repFigure.rotation.y = Math.PI * 0.42;
      root.add(repFigure);

      const buyerFigure = buildExecutiveFigure(0x8b5cf6, rightBodyMat, headMat);
      buyerFigure.position.set(1.18, 0, -0.05);
      buyerFigure.rotation.y = -Math.PI * 0.42;
      root.add(buyerFigure);

      // 4. Refined central AI Prism Core hovering above the consultation table
      const prismGroup = new THREE.Group();
      prismGroup.position.set(0, 1.18, 0);

      const outerPrism = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshPhysicalMaterial({
          color: 0x818cf8,
          emissive: 0x6366f1,
          emissiveIntensity: startDark ? 0.55 : 0.3,
          metalness: 0.25,
          roughness: 0.1,
          transmission: 0.35,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.88,
        })
      );
      outerPrism.scale.set(0.86, 1.24, 0.86);
      prismGroup.add(outerPrism);

      const innerCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf4f6fc,
          emissive: 0x818cf8,
          emissiveIntensity: startDark ? 1.5 : 0.85,
          metalness: 0.1,
          roughness: 0.12,
        })
      );
      prismGroup.add(innerCore);

      const prismOrbit = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.01, 8, 48),
        new THREE.MeshStandardMaterial({
          color: 0x8b5cf6,
          emissive: 0x8b5cf6,
          emissiveIntensity: 0.75,
          metalness: 0.75,
          roughness: 0.2,
        })
      );
      prismOrbit.rotation.x = Math.PI * 0.38;
      prismOrbit.rotation.z = 0.22;
      prismGroup.add(prismOrbit);
      root.add(prismGroup);

      // 5. Curved 5-Stage CRM Pipeline Rail in front foreground
      const curvePts = [
        new THREE.Vector3(-2.0, 0.16, 1.05),
        new THREE.Vector3(-1.02, 0.26, 1.62),
        new THREE.Vector3(0, 0.32, 1.82),
        new THREE.Vector3(1.02, 0.26, 1.62),
        new THREE.Vector3(2.0, 0.16, 1.05),
      ];
      const pipelineCurve = new THREE.CatmullRomCurve3(curvePts);
      const railTube = new THREE.Mesh(
        new THREE.TubeGeometry(pipelineCurve, 44, 0.018, 8, false),
        new THREE.MeshStandardMaterial({
          color: startDark ? 0x38bdf8 : 0x818cf8,
          emissive: startDark ? 0x2563eb : 0x6366f1,
          emissiveIntensity: startDark ? 0.85 : 0.36,
          metalness: 0.7,
          roughness: 0.22,
        })
      );
      root.add(railTube);

      const stageMeshes: THREE.Mesh[] = [];
      curvePts.forEach((pt, idx) => {
        const col = STAGE_COLORS[idx];
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.06, 0.26),
          new THREE.MeshPhysicalMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: startDark ? 0.38 : 0.18,
            metalness: 0.32,
            roughness: 0.18,
            clearcoat: 0.8,
            transparent: true,
            opacity: 0.9,
          })
        );
        slab.position.set(pt.x, pt.y + 0.06, pt.z);
        slab.lookAt(0, pt.y + 0.06, 0);
        root.add(slab);
        stageMeshes.push(slab);
      });

      // 6. Floating 5-Bar Sales Growth Staircase behind right shoulder
      const growthGroup = new THREE.Group();
      growthGroup.position.set(1.52, 0.04, -1.05);
      growthGroup.rotation.y = -0.35;
      const barBaseHeights = [0.28, 0.44, 0.64, 0.88, 1.18];
      const growthBars: THREE.Mesh[] = [];
      barBaseHeights.forEach((h, i) => {
        const scaledH = h * (0.58 + normalizedScore * 0.42);
        const col = i === 4 ? 0x10b981 : i >= 2 ? 0x818cf8 : 0x6366f1;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, scaledH, 0.14),
          new THREE.MeshPhysicalMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: startDark ? 0.34 : 0.15,
            metalness: 0.42,
            roughness: 0.2,
            clearcoat: 0.75,
            transparent: true,
            opacity: 0.9,
          })
        );
        bar.position.set((i - 2) * 0.21, scaledH / 2, 0);
        growthGroup.add(bar);
        growthBars.push(bar);
      });
      root.add(growthGroup);

      // 7. Customer Relationship Network Nodes & Filaments behind left side
      const relNodes: THREE.Vector3[] = [
        new THREE.Vector3(-1.82, 0.92, -0.82),
        new THREE.Vector3(-1.35, 1.56, -0.96),
        new THREE.Vector3(-0.66, 1.85, -0.78),
        new THREE.Vector3(0.62, 1.82, -0.86),
        new THREE.Vector3(1.42, 1.52, -0.94),
      ];
      const nodeGeo = new THREE.SphereGeometry(0.068, 16, 14);
      const linePositions: number[] = [];
      relNodes.forEach((p, idx) => {
        const col = STAGE_COLORS[idx % STAGE_COLORS.length];
        const node = new THREE.Mesh(
          nodeGeo,
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: startDark ? 0.85 : 0.45,
            metalness: 0.45,
            roughness: 0.2,
          })
        );
        node.position.copy(p);
        root.add(node);

        // filament to AI prism
        linePositions.push(p.x, p.y, p.z, 0, 1.18, 0);
        if (idx > 0) {
          const prev = relNodes[idx - 1];
          linePositions.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        }
      });

      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      const filaments = new THREE.LineSegments(
        lineGeo,
        new THREE.LineBasicMaterial({
          color: 0x818cf8,
          transparent: true,
          opacity: startDark ? 0.34 : 0.42,
        })
      );
      root.add(filaments);

      // 8. Instanced traveling signal packets along the CRM pipeline rail
      const packetCount = activeTier === 'high' ? 12 : 6;
      const packetMesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.042, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x818cf8 }),
        packetCount
      );
      packetMesh.frustumCulled = false;
      for (let i = 0; i < packetCount; i++) {
        pipelineCurve.getPointAt(i / packetCount, _tmpVec);
        _dummy.position.set(_tmpVec.x, _tmpVec.y + 0.05, _tmpVec.z);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        packetMesh.setMatrixAt(i, _dummy.matrix);
      }
      packetMesh.instanceMatrix.needsUpdate = true;
      root.add(packetMesh);

      // Theme sync helper
      const applyTheme = (dark: boolean) => {
        lights.key.intensity = dark ? 2.2 : 2.5;
        lights.hemi.color.setHex(dark ? 0x8fb8ff : 0xdde9ff);
        lights.hemi.groundColor.setHex(dark ? 0x0b1220 : 0x94a3b8);
        violetRim.intensity = dark ? 1.35 : 0.75;
        plateMat.color.setHex(dark ? 0x0e1627 : 0xdbe6f6);
        glassSlabMat.color.setHex(dark ? 0x14161f : 0xffffff);
        headMat.color.setHex(dark ? 0xdbe6fb : 0x23314d);
        (filaments.material as THREE.LineBasicMaterial).opacity = dark ? 0.34 : 0.42;
      };

      let rotY = -0.18;
      let rotX = 0.06;

      return {
        onThemeChange: applyTheme,
        update: (delta, elapsed, pointer) => {
          const targetRotY = -0.18 + pointer.x * 0.28 + Math.sin(elapsed * 0.28) * 0.08;
          const targetRotX = 0.06 - pointer.y * 0.14;
          rotY = THREE.MathUtils.damp(rotY, targetRotY, 3.2, delta);
          rotX = THREE.MathUtils.damp(rotX, targetRotX, 3.2, delta);
          root.rotation.y = rotY;
          root.rotation.x = rotX;

          // Subtle breathing on prism core
          prismGroup.position.y = 1.18 + Math.sin(elapsed * 1.45) * 0.06;
          outerPrism.rotation.y = elapsed * 0.55;
          innerCore.rotation.y = -elapsed * 0.9;
          prismOrbit.rotation.z = 0.22 + elapsed * 0.35;

          // Gentle pulse on CRM stage slabs
          for (let i = 0; i < stageMeshes.length; i++) {
            const wave = Math.sin(elapsed * 1.9 - i * 0.85) * 0.5 + 0.5;
            stageMeshes[i].position.y = curvePts[i].y + 0.06 + wave * 0.045;
          }

          // Subtle harmonic height breathing on growth bars
          for (let i = 0; i < growthBars.length; i++) {
            const s = 0.96 + Math.sin(elapsed * 1.2 + i * 0.55) * 0.04;
            growthBars[i].scale.y = s;
          }

          // Traveling deal pulses along pipeline curve
          for (let i = 0; i < packetCount; i++) {
            const rawT = (elapsed * 0.14 + i / packetCount) % 1;
            const t = Number.isFinite(rawT) ? (rawT < 0 ? rawT + 1 : rawT) : 0;
            pipelineCurve.getPointAt(t, _tmpVec);
            _dummy.position.set(_tmpVec.x, _tmpVec.y + 0.055, _tmpVec.z);
            const pulse = 0.75 + Math.sin(t * Math.PI) * 0.45;
            _dummy.scale.setScalar(pulse);
            _dummy.updateMatrix();
            packetMesh.setMatrixAt(i, _dummy.matrix);
          }
          packetMesh.instanceMatrix.needsUpdate = true;
        },
      };
    },
    [normalizedScore]
  );

  const fallback = useMemo(
    () => <SalesIntelligenceFallback isDark={isDark} score={score} />,
    [isDark, score]
  );

  return (
    <div className={`w-full h-full ${className}`}>
      <ThreeCanvas
        tier={tier}
        isDark={isDark}
        continuous
        interactivePointer
        ariaLabel="Interactive 3D Sales Intelligence Core depicting consultative sales conversation, 5-stage CRM pipeline, and growth progression"
        fallback={fallback}
        buildScene={buildScene}
      />
    </div>
  );
};

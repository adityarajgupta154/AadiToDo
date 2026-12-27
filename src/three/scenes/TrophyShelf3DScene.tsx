// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-FS3MTUNJSO
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAnimationLoop } from '@/motion';
import type { AchievementTone } from '@/utils/gamification';

export interface TrophyMedalItem {
  id: string;
  title: string;
  tone: AchievementTone;
  unlocked: boolean;
  isNew: boolean;
}

const TONE_HEX: Record<AchievementTone, string> = {
  red: '#D7263D',
  gold: '#F5B301',
  blue: '#3B82F6',
  purple: '#7C3AED',
  green: '#34A853',
  cyan: '#22B8CF',
};

function SparkleParticles({ enabled }: { enabled: boolean }) {
  const pointsRef = useRef<THREE.Points | null>(null);
  const clockRef = useRef(0);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const count = 18;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 0.6 + (i % 3) * 0.45;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.1 + ((i % 4) - 1.5) * 0.28;
      positions[i * 3 + 2] = Math.sin(a) * 0.45;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geom;
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useAnimationLoop(
    (deltaMs) => {
      if (!pointsRef.current) return;
      clockRef.current += Math.min(0.05, deltaMs / 1000);
      pointsRef.current.rotation.y = clockRef.current * 0.85;
      pointsRef.current.position.y = Math.sin(clockRef.current * 2.5) * 0.08;
    },
    { enabled }
  );

  if (!enabled) return null;

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial size={0.09} color="#FDE047" transparent opacity={0.9} />
    </points>
  );
}

function ShelfContent({
  active,
  items,
  onSelectMedal,
}: {
  active: boolean;
  items: TrophyMedalItem[];
  onSelectMedal?: (item: TrophyMedalItem) => void;
}) {
  const { invalidate } = useThree();
  const medalRefs = useRef<(THREE.Group | null)[]>([]);
  const clockRef = useRef(0);
  const hasNew = items.some((i) => i.isNew);

  useAnimationLoop(
    (deltaMs) => {
      const dt = Math.min(0.05, deltaMs / 1000);
      clockRef.current += dt;
      items.forEach((item, idx) => {
        const grp = medalRefs.current[idx];
        if (!grp) return;
        if (item.isNew) {
          grp.rotation.y += dt * 2.6;
          grp.position.y = 0.14 + Math.sin(clockRef.current * 4 + idx) * 0.07;
        } else if (item.unlocked) {
          grp.rotation.y = Math.sin(clockRef.current * 0.9 + idx * 0.6) * 0.25;
        }
      });
      invalidate();
    },
    { enabled: active }
  );

  const count = items.length;
  const cols = Math.min(5, Math.max(3, Math.ceil(count / 2)));

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight position={[4, 5, 5]} intensity={1.4} color="#FFFBF0" />
      <directionalLight position={[-3, 2, -3]} intensity={0.5} color="#BAE6FD" />

      {/* Shelf plank */}
      <mesh position={[0, -0.58, 0]}>
        <boxGeometry args={[cols * 0.85 + 0.5, 0.14, 1.3]} />
        <meshStandardMaterial color="#B45309" metalness={0.18} roughness={0.55} />
      </mesh>

      {items.map((item, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = (col - (cols - 1) / 2) * 0.82;
        const y = row === 0 ? 0.18 : -0.22;
        const z = row === 0 ? -0.18 : 0.24;
        const hex = item.unlocked ? TONE_HEX[item.tone] : '#94A3B8';

        return (
          <group
            key={item.id}
            ref={(el) => {
              medalRefs.current[idx] = el;
            }}
            position={[x, y, z]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectMedal?.(item);
            }}
          >
            {/* Outer gold/grey coin cylinder */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.08, 24]} />
              <meshStandardMaterial
                color={item.unlocked ? '#F5B301' : '#94A3B8'}
                metalness={item.unlocked ? 0.65 : 0.15}
                roughness={item.unlocked ? 0.24 : 0.72}
                transparent={!item.unlocked}
                opacity={item.unlocked ? 1 : 0.42}
              />
            </mesh>
            {/* Colored crest disc */}
            <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.02, 20]} />
              <meshStandardMaterial
                color={hex}
                emissive={item.isNew ? hex : '#000000'}
                emissiveIntensity={item.isNew ? 0.5 : 0}
                metalness={0.3}
                roughness={0.28}
                transparent={!item.unlocked}
                opacity={item.unlocked ? 1 : 0.35}
              />
            </mesh>
          </group>
        );
      })}

      <SparkleParticles enabled={active && hasNew} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI * 0.56}
        minPolarAngle={Math.PI * 0.28}
        onChange={() => invalidate()}
      />
    </>
  );
}

export function TrophyShelf3DScene({
  active,
  isMobile,
  maxDpr,
  items,
  onSelectMedal,
}: {
  active: boolean;
  isMobile: boolean;
  maxDpr: number;
  items: TrophyMedalItem[];
  onSelectMedal?: (item: TrophyMedalItem) => void;
}) {
  const [mounted, setMounted] = useState(true);
  if (!mounted) return null;

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows={false}
      style={{ width: '100%', maxWidth: '100%', height: '100%', display: 'block' }}
      camera={{ position: [0, 0.45, 3.6], fov: 42 }}
      gl={{ antialias: !isMobile, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl?.domElement?.addEventListener('webglcontextlost', () => setMounted(false), { once: true });
      }}
    >
      <ShelfContent active={active} items={items} onSelectMedal={onSelectMedal} />
    </Canvas>
  );
}

export default TrophyShelf3DScene;

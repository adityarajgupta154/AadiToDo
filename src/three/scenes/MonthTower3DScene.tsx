// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZDXGRLEAMM
import { useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { MONTH_THEMES, type MonthNumber } from '@/components/ui/monthThemes';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useAnimationLoop } from '@/motion';
import type { ProgressCounts } from '@/utils/progress';

interface TowerBlockProps {
  month: MonthNumber;
  colour: string;
  position: [number, number, number];
  width: number;
  done: boolean;
  current: boolean;
  future: boolean;
  onSelect: (month: MonthNumber) => void;
  setBlockRef: (el: THREE.Group | null) => void;
}

function TowerBlock({
  month,
  colour,
  position,
  width,
  done,
  current,
  future,
  onSelect,
  setBlockRef,
}: TowerBlockProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <group
      ref={setBlockRef}
      position={position}
      rotation={[0, (month - 1) * 0.22, 0]}
      scale={hovered ? 1.06 : 1}
    >
      <RoundedBox
        args={[width, 0.38, width * 0.72]}
        radius={0.07}
        smoothness={3}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(month);
        }}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial
          color={colour}
          emissive={done || current ? colour : '#000000'}
          emissiveIntensity={done ? 0.42 : current ? 0.28 : 0.04}
          transparent={future}
          opacity={future ? 0.48 : 1}
          metalness={done ? 0.35 : 0.18}
          roughness={future ? 0.35 : 0.28}
        />
      </RoundedBox>
    </group>
  );
}

function TowerScene({
  active,
  monthProgress,
  currentMonth,
  onSelectMonth,
}: {
  active: boolean;
  monthProgress: Record<MonthNumber, ProgressCounts>;
  currentMonth: MonthNumber;
  onSelectMonth?: (month: MonthNumber) => void;
}) {
  const towerRef = useRef<THREE.Group | null>(null);
  const blockRefs = useRef<(THREE.Group | null)[]>([]);
  const clockSecRef = useRef(0);
  const { invalidate } = useThree();

  useAnimationLoop(
    (deltaMs) => {
      const dt = Math.min(0.05, deltaMs / 1000);
      clockSecRef.current += dt;
      if (towerRef.current) {
        towerRef.current.rotation.y += dt * 0.22;
      }
      const currentBlock = blockRefs.current[currentMonth - 1];
      if (currentBlock) {
        const s = 1 + Math.sin(clockSecRef.current * 3.4) * 0.05;
        currentBlock.scale.set(s, s, s);
      }
      invalidate();
    },
    { enabled: active }
  );

  return (
    <>
      <ambientLight intensity={0.92} />
      <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FFFDF7" />
      <directionalLight position={[-4, -1, -3]} intensity={0.55} color="#FDE68A" />
      <group ref={towerRef} position={[0, -1.05, 0]}>
        {SEED_MONTHS.map((m, idx) => {
          const mt = MONTH_THEMES[m.month];
          const prog = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };
          const isDone = prog.percent >= 100;
          const isCurrent = m.month === currentMonth;
          const isFuture = !isDone && m.month > currentMonth && prog.done === 0;
          const angle = idx * 0.42;
          const radiusOffset = 0.22;

          return (
            <TowerBlock
              key={m.month}
              month={m.month}
              colour={mt.accentHex}
              position={[
                Math.sin(angle) * radiusOffset,
                idx * 0.44,
                Math.cos(angle) * radiusOffset * 0.5,
              ]}
              width={1.7 - idx * 0.14}
              done={isDone}
              current={isCurrent}
              future={isFuture}
              setBlockRef={(el) => {
                blockRefs.current[idx] = el;
              }}
              onSelect={(selected) => onSelectMonth?.(selected)}
            />
          );
        })}
      </group>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI * 0.58}
        minPolarAngle={Math.PI * 0.28}
        onChange={() => invalidate()}
      />
    </>
  );
}

export function MonthTower3DScene({
  active,
  isMobile,
  maxDpr,
  monthProgress,
  currentMonth,
  onSelectMonth,
}: {
  active: boolean;
  isMobile: boolean;
  maxDpr: number;
  monthProgress: Record<MonthNumber, ProgressCounts>;
  currentMonth: MonthNumber;
  onSelectMonth?: (month: MonthNumber) => void;
}) {
  const [mounted, setMounted] = useState(true);
  if (!mounted) return null;

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows={false}
      style={{ width: '100%', maxWidth: '100%', height: '100%', display: 'block' }}
      camera={{ position: [0, 0.4, 4.1], fov: 44 }}
      gl={{ antialias: !isMobile, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl?.domElement?.addEventListener('webglcontextlost', () => setMounted(false), { once: true });
      }}
    >
      <TowerScene
        active={active}
        monthProgress={monthProgress}
        currentMonth={currentMonth}
        onSelectMonth={onSelectMonth}
      />
    </Canvas>
  );
}

export default MonthTower3DScene;

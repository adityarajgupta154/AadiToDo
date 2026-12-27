// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RRCND5YTMD
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAnimationLoop } from '@/motion';

function createLetterAShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.02);
  shape.lineTo(0.84, -0.92);
  shape.lineTo(0.46, -0.92);
  shape.lineTo(0.31, -0.5);
  shape.lineTo(-0.31, -0.5);
  shape.lineTo(-0.46, -0.92);
  shape.lineTo(-0.84, -0.92);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0, 0.34);
  hole.lineTo(0.21, -0.18);
  hole.lineTo(-0.21, -0.18);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

function EmblemMesh({
  active,
  tiltX,
  tiltY,
  bounceToken,
}: {
  active: boolean;
  tiltX: number;
  tiltY: number;
  bounceToken: number;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const { invalidate } = useThree();
  const bounceVelRef = useRef(0);
  const prevTokenRef = useRef(bounceToken);
  const angleRef = useRef(0);
  const clockSecRef = useRef(0);

  const aGeometry = useMemo(() => {
    const geom = new THREE.ExtrudeGeometry(createLetterAShape(), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 8,
    });
    geom.center();
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      aGeometry.dispose();
    };
  }, [aGeometry]);

  useEffect(() => {
    if (bounceToken > prevTokenRef.current) {
      prevTokenRef.current = bounceToken;
      bounceVelRef.current = 1;
      invalidate();
    }
  }, [bounceToken, invalidate]);

  useAnimationLoop(
    (deltaMs) => {
      const grp = groupRef.current;
      if (!grp) return;
      const dt = Math.min(0.05, deltaMs / 1000);
      clockSecRef.current += dt;
      angleRef.current += dt * 0.65;

      let bounceLift = 0;
      let bounceScale = 1;
      if (bounceVelRef.current > 0.01) {
        bounceVelRef.current = Math.max(0, bounceVelRef.current - dt * 2.4);
        const s = Math.sin(bounceVelRef.current * Math.PI);
        bounceLift = s * 0.24;
        bounceScale = 1 + s * 0.16;
        angleRef.current += dt * 4.8 * bounceVelRef.current;
      }

      grp.rotation.y =
        Math.sin(angleRef.current * 0.7) * 0.42 + (tiltY * Math.PI) / 180;
      grp.rotation.x = Math.cos(clockSecRef.current * 0.9) * 0.09 + (tiltX * Math.PI) / 180;
      grp.position.y = Math.sin(clockSecRef.current * 2.1) * 0.08 + bounceLift;
      grp.scale.setScalar(bounceScale);
      invalidate();
    },
    { enabled: active }
  );

  return (
    <group ref={groupRef}>
      {/* Gold outer chamfered ring */}
      <mesh>
        <torusGeometry args={[1.28, 0.09, 14, 48]} />
        <meshStandardMaterial color="#F5B301" metalness={0.62} roughness={0.22} />
      </mesh>
      {/* Crimson metallic extruded "A" */}
      <mesh geometry={aGeometry}>
        <meshStandardMaterial color="#D7263D" metalness={0.35} roughness={0.24} />
      </mesh>
      {/* Gold horizontal power bar */}
      <mesh position={[0, -0.28, 0]}>
        <boxGeometry args={[1.04, 0.14, 0.44]} />
        <meshStandardMaterial color="#F5B301" metalness={0.58} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function HeroLogo3DScene({
  active,
  isMobile,
  maxDpr,
  tiltX,
  tiltY,
  bounceToken,
}: {
  active: boolean;
  isMobile: boolean;
  maxDpr: number;
  tiltX: number;
  tiltY: number;
  bounceToken: number;
}) {
  const [mounted, setMounted] = useState(true);
  if (!mounted) return null;

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows={false}
      style={{ width: '100%', maxWidth: '100%', height: '100%', display: 'block' }}
      camera={{ position: [0, 0, 3.8], fov: 42 }}
      gl={{ antialias: !isMobile, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl?.domElement?.addEventListener(
          'webglcontextlost',
          () => setMounted(false),
          { once: true }
        );
      }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={1.55} color="#FFF8E7" />
      <directionalLight position={[-3, -2, 3]} intensity={0.7} color="#FFD1D9" />
      <EmblemMesh active={active} tiltX={tiltX} tiltY={tiltY} bounceToken={bounceToken} />
    </Canvas>
  );
}

export default HeroLogo3DScene;

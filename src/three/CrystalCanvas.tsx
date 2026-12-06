import React, { useRef, useMemo, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffects } from "../components/effects/EffectsContext";

function CrystalMesh() {
  const meshRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!meshRef.current || document.hidden) return;
    meshRef.current.rotation.x += delta * 0.1;
    meshRef.current.rotation.y += delta * 0.15;
    // Mouse subtle parallax tilt
    const targetX = (state.pointer.x * Math.PI) / 10;
    const targetY = (state.pointer.y * Math.PI) / 10;
    meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, targetX, 0.04);
    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetY, 0.02);
  });

  return (
    <group ref={meshRef} position={[0, 0, 0]}>
      {/* Translucent Frosted Crystal Core */}
      <mesh>
        <octahedronGeometry args={[1.65, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          opacity={0.06}
          transparent
          roughness={0.2}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>
      {/* Subtle Monochrome Crystal Wireframe Outline */}
      <mesh>
        <octahedronGeometry args={[1.66, 0]} />
        <meshBasicMaterial
          color="#ffffff"
          opacity={0.2}
          transparent
          wireframe
        />
      </mesh>
    </group>
  );
}

function ParticleField({ count = 60 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return [pos];
  }, [count]);

  useFrame((_, delta) => {
    if (!pointsRef.current || document.hidden) return;
    pointsRef.current.rotation.y += delta * 0.02;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        color="#ffffff"
        transparent
        opacity={0.3}
        sizeAttenuation
      />
    </points>
  );
}

export const CrystalCanvas: React.FC = () => {
  const { mode } = useEffects();
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVisibilityChange = () => {
      setTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  if (mode === "off" || mode === "reduced" || tabHidden) {
    return (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
        <div className="w-48 h-48 rounded-full border border-white/10" />
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Canvas
          camera={{ position: [0, 0, 5], fov: 45 }}
          dpr={[1, 1.5]}
          frameloop="always"
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} color="#ffffff" />
          <CrystalMesh />
          <ParticleField />
        </Canvas>
      </Suspense>
    </div>
  );
};

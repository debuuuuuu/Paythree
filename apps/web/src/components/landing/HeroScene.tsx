"use client";

import { Environment, Lightformer, Line } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group } from "three";

const NODES: [number, number, number][] = [
  [-2.2, 0.9, -0.8],
  [-0.9, -0.8, 0.4],
  [0.8, 1.1, -0.3],
  [2.1, 0.2, 0.6],
  [1.2, -1.1, -0.9],
  [0.0, 0.0, 0.0],
];

const EDGES: [number, number][] = [
  [0, 5],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [0, 2],
  [1, 4],
  [2, 3],
];

function SpatialRig() {
  const groupRef = useRef<Group>(null);
  const { invalidate } = useThree();
  const target = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.35;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 0.25;
      target.current = { x: ny, y: nx };
      if (groupRef.current) {
        groupRef.current.rotation.x = target.current.x;
        groupRef.current.rotation.y = target.current.y;
      }
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [invalidate]);

  const edgePoints = useMemo(
    () => EDGES.map(([a, b]) => [NODES[a], NODES[b]] as [[number, number, number], [number, number, number]]),
    []
  );

  return (
    <group ref={groupRef} position={[1.1, 0, -0.5]}>
      {/* Central frosted glass core */}
      <mesh>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshPhysicalMaterial
          color="#d4d4d8"
          metalness={0.25}
          roughness={0.18}
          transmission={0.55}
          thickness={0.9}
          ior={1.45}
          clearcoat={0.6}
          clearcoatRoughness={0.2}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Subtle brushed-metal orbital rings */}
      <mesh rotation={[Math.PI / 2.6, 0.35, 0]}>
        <torusGeometry args={[1.65, 0.014, 16, 96]} />
        <meshStandardMaterial color="#a1a1aa" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 3.4, -0.45, 0.2]}>
        <torusGeometry args={[2.1, 0.01, 16, 96]} />
        <meshStandardMaterial color="#71717a" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Connected node geometry */}
      {NODES.slice(0, 5).map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.11, 24, 24]} />
          <meshStandardMaterial color="#e4e4e7" metalness={0.85} roughness={0.2} />
        </mesh>
      ))}

      {edgePoints.map((pts, idx) => (
        <Line key={idx} points={pts} color="#ffffff" lineWidth={0.75} transparent opacity={0.18} />
      ))}
    </group>
  );
}

/** On-demand monochrome R3F scene: renders only on mount, resize, or pointer move. */
export default function HeroScene() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5.4], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      aria-hidden
      className="pointer-events-none h-full w-full"
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 4]} intensity={1.1} color="#ffffff" />
      <directionalLight position={[-4, -3, -2]} intensity={0.35} color="#a1a1aa" />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[0, 4, 2]}
          scale={[8, 2, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="circle"
          intensity={0.8}
          position={[-4, -2, -2]}
          scale={4}
          color="#a1a1aa"
        />
      </Environment>
      <SpatialRig />
    </Canvas>
  );
}

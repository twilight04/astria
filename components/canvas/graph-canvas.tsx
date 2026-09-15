"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { NodeSphere } from "@/components/canvas/node-sphere";
import { EdgeLines } from "@/components/canvas/edge-lines";
import { PostEffects } from "@/components/canvas/post-effects";

export function GraphCanvas() {
  const graph = useGraphStore((s) => s.graph);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const neighbours = useGraphStore((s) => s.neighbours);

  const active = hoveredNodeId ?? selectedNodeId;
  const related = active
    ? new Set([active, ...(neighbours[active] ?? [])])
    : null;
  const nodeById = new Map((graph?.nodes ?? []).map((n) => [n.id, n]));

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 7, 24], fov: 42, near: 0.1, far: 500 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
    >
      <color attach="background" args={["#04050a"]} />
      <fog attach="fog" args={["#04050a", 34, 130]} />

      {/* Key light — cool cyan from below creates rim drama */}
      <ambientLight intensity={0.22} />
      <pointLight
        position={[0, -8, 0]}
        intensity={1.6}
        color="#22d3ee"
        distance={60}
      />
      <pointLight
        position={[24, 18, 24]}
        intensity={0.9}
        color="#a78bfa"
        distance={80}
      />
      <directionalLight
        position={[-10, 6, -8]}
        intensity={0.35}
        color="#f0f2f8"
      />

      <Suspense fallback={null}>
        <Stars
          radius={140}
          depth={60}
          count={2800}
          factor={3.2}
          saturation={0}
          fade
          speed={0.25}
        />

        {graph && (
          <>
            <EdgeLines edges={graph.edges} nodeById={nodeById} />
            {graph.nodes.map((node) => (
              <NodeSphere
                key={node.id}
                node={node}
                dimmed={related !== null && !related.has(node.id)}
              />
            ))}
          </>
        )}
      </Suspense>

      <OrbitControls
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.55}
        zoomSpeed={0.8}
        minDistance={5}
        maxDistance={140}
      />

      <PostEffects />
    </Canvas>
  );
}

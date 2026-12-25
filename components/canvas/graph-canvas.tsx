"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { CANVAS_BG } from "@/lib/theme";
import { NodeSphere } from "@/components/canvas/node-sphere";
import { EdgeLines } from "@/components/canvas/edge-lines";
import { OrbitalRings } from "@/components/canvas/orbital-rings";
import { CameraRig } from "@/components/canvas/camera-rig";
import { PostEffects } from "@/components/canvas/post-effects";

/** Subtle warm-obsidian atmospheric dome so the background breathes with depth. */
function ObservatoryDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color("#07080b") },
          uHorizon: { value: new THREE.Color("#111319") },
          uBottom: { value: new THREE.Color("#060709") },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          uniform vec3 uBottom;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float horizonBand = exp(-abs(h) * 3.8);
            vec3 base = h >= 0.0 ? mix(uHorizon, uTop, smoothstep(0.0, 0.75, h))
                                 : mix(uHorizon, uBottom, smoothstep(0.0, 0.75, -h));
            vec3 col = mix(base, uHorizon * 1.18, horizonBand * 0.45);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );

  return (
    <mesh material={material} scale={220} raycast={() => null}>
      <sphereGeometry args={[1, 24, 24]} />
    </mesh>
  );
}

export function GraphCanvas() {
  const graph = useGraphStore((s) => s.graph);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const neighbours = useGraphStore((s) => s.neighbours);
  const visibleCategories = useGraphStore((s) => s.visibleCategories);
  const searchQuery = useGraphStore((s) => s.searchQuery);
  const searchMatches = useGraphStore((s) => s.searchMatches);
  const selectNode = useGraphStore((s) => s.selectNode);

  const active = hoveredNodeId ?? selectedNodeId;
  const related = useMemo(() => {
    if (!active) return null;
    return new Set([active, ...(neighbours[active] ?? [])]);
  }, [active, neighbours]);

  const matchSet = useMemo(() => new Set(searchMatches), [searchMatches]);
  const hasActiveSearch = searchQuery.trim().length > 0;

  const nodeById = useMemo(
    () => new Map((graph?.nodes ?? []).map((n) => [n.id, n])),
    [graph],
  );

  const visibleNodes = useMemo(
    () => (graph?.nodes ?? []).filter((n) => visibleCategories[n.category]),
    [graph, visibleCategories],
  );

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [12, 10, 22], fov: 40, near: 0.1, far: 400 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      onPointerMissed={() => selectNode(null)}
    >
      <color attach="background" args={[CANVAS_BG]} />
      <fog attach="fog" args={[CANVAS_BG, 40, 145]} />

      <ObservatoryDome />

      {/* Three-point mineral lighting: warm brass key, cool celestial rim, soft fill */}
      <ambientLight intensity={0.42} color="#dedcd5" />
      <directionalLight
        position={[18, 22, 16]}
        intensity={1.15}
        color="#f5e6cc"
      />
      <directionalLight
        position={[-20, -6, -14]}
        intensity={0.55}
        color="#b8cde0"
      />
      <pointLight
        position={[0, 10, 0]}
        intensity={0.75}
        color="#f4f3ef"
        distance={50}
        decay={2}
      />

      <Suspense fallback={null}>
        <Stars
          radius={120}
          depth={55}
          count={1400}
          factor={2.1}
          saturation={0.05}
          fade
          speed={0.08}
        />

        {graph && (
          <>
            <OrbitalRings maxDepth={graph.metadata.maxDepth} />
            <EdgeLines edges={graph.edges} nodeById={nodeById} />
            {visibleNodes.map((node) => (
              <NodeSphere
                key={node.id}
                node={node}
                dimmed={related !== null && !related.has(node.id)}
                isSearchMatch={hasActiveSearch && matchSet.has(node.id)}
                hasActiveSearch={hasActiveSearch}
              />
            ))}
          </>
        )}
      </Suspense>

      <CameraRig />
      <PostEffects />
    </Canvas>
  );
}

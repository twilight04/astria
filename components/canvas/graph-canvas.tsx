"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/store/use-graph-store";
import { CANVAS_BG } from "@/lib/theme";
import { NodeSphere } from "@/components/canvas/node-sphere";
import { EdgeLines } from "@/components/canvas/edge-lines";
import { OrbitalRings } from "@/components/canvas/orbital-rings";
import { CameraRig } from "@/components/canvas/camera-rig";
import { StarField } from "@/components/canvas/star-field";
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

function OrreryScene() {
  const stageRef = useRef<THREE.Group>(null);
  const spinSpeedRef = useRef(0.042);
  const [userInteracting, setUserInteracting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const graph = useGraphStore((s) => s.graph);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const neighbours = useGraphStore((s) => s.neighbours);
  const visibleCategories = useGraphStore((s) => s.visibleCategories);
  const searchQuery = useGraphStore((s) => s.searchQuery);
  const searchMatches = useGraphStore((s) => s.searchMatches);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const raf = requestAnimationFrame(() => setReducedMotion(mq.matches));
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", onChange);
    };
  }, []);

  const motionScale = reducedMotion ? 0.16 : 1;
  const active = hoveredNodeId ?? selectedNodeId;
  const shouldPauseDrift =
    userInteracting || hoveredNodeId !== null || selectedNodeId !== null;

  // Silky exponential ramp between gentle idle drift and crisp stillness when inspecting.
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const targetSpeed = shouldPauseDrift ? 0 : 0.042 * motionScale;
    spinSpeedRef.current +=
      (targetSpeed - spinSpeedRef.current) * (1 - Math.exp(-3.2 * dt));
    if (stageRef.current && Math.abs(spinSpeedRef.current) > 0.0001) {
      stageRef.current.rotation.y += dt * spinSpeedRef.current;
    }
  });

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

  const directCount = useMemo(
    () => (graph?.nodes ?? []).filter((n) => n.depth === 1).length,
    [graph],
  );

  return (
    <>
      <ObservatoryDome />

      {/* Three-point mineral lighting: warm brass key, cool celestial rim, soft fill */}
      <ambientLight intensity={0.44} color="#dedcd5" />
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
        <StarField motionScale={motionScale} />

        <group ref={stageRef}>
          {graph && (
            <>
              <OrbitalRings
                maxDepth={graph.metadata.maxDepth}
                directCount={directCount}
              />
              <EdgeLines edges={graph.edges} nodeById={nodeById} />
              {visibleNodes.map((node) => (
                <NodeSphere
                  key={node.id}
                  node={node}
                  dimmed={related !== null && !related.has(node.id)}
                  isNeighborOfActive={
                    related !== null && node.id !== active && related.has(node.id)
                  }
                  isSearchMatch={hasActiveSearch && matchSet.has(node.id)}
                  hasActiveSearch={hasActiveSearch}
                />
              ))}
            </>
          )}
        </group>
      </Suspense>

      <CameraRig
        stageRef={stageRef}
        onUserInteract={setUserInteracting}
      />
      <PostEffects />
    </>
  );
}

export function GraphCanvas() {
  const selectNode = useGraphStore((s) => s.selectNode);
  const triggerResetCamera = useGraphStore((s) => s.triggerResetCamera);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [10, 12, 24], fov: 40, near: 0.1, far: 400 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      onPointerMissed={() => selectNode(null)}
      onDoubleClick={(e) => {
        if (
          (e.target as HTMLElement)?.tagName === "CANVAS" &&
          useGraphStore.getState().hoveredNodeId === null
        ) {
          triggerResetCamera();
        }
      }}
    >
      <color attach="background" args={[CANVAS_BG]} />
      <fog attach="fog" args={[CANVAS_BG, 46, 150]} />
      <OrreryScene />
    </Canvas>
  );
}

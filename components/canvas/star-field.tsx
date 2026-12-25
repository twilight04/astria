"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const STAR_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.58 + 0.42 * sin(uTime * 0.95 + aPhase);
    vAlpha = twinkle;
    gl_PointSize = aSize * uPixelRatio * (165.0 / max(-mvPos.z, 1.0));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(uColor, glow * vAlpha * uOpacity);
  }
`;

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function makeLayerGeometry(
  count: number,
  minRadius: number,
  maxRadius: number,
  minSize: number,
  maxSize: number,
  seed: number,
): THREE.BufferGeometry {
  const rand = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = minRadius + rand() * (maxRadius - minRadius);
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sizes[i] = minSize + rand() * (maxSize - minSize);
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  return geo;
}

/**
 * Dual-layer soft twinkling dust field inspired by optical star plates.
 */
export function StarField({ motionScale = 1 }: { motionScale?: number }) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const primaryRef = useRef<THREE.Points>(null);
  const brassRef = useRef<THREE.Points>(null);
  const dpr = Math.min(gl.getPixelRatio(), 2);

  const primary = useMemo(() => {
    const geometry = makeLayerGeometry(720, 26, 118, 0.7, 1.9, 1337);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uColor: { value: new THREE.Color("#ece9df") },
        uOpacity: { value: 0.48 },
      },
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry, material };
  }, [dpr]);

  const brassDust = useMemo(() => {
    const geometry = makeLayerGeometry(130, 14, 52, 0.9, 2.3, 4242);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uColor: { value: new THREE.Color("#e2b872") },
        uOpacity: { value: 0.34 },
      },
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry, material };
  }, [dpr]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime * motionScale;
    if (primaryRef.current) {
      (primaryRef.current.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    }
    if (brassRef.current) {
      (brassRef.current.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 1.15;
    }
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.008 * motionScale;
    }
  });

  return (
    <group ref={groupRef}>
      <points
        ref={primaryRef}
        geometry={primary.geometry}
        material={primary.material}
        raycast={() => null}
      />
      <points
        ref={brassRef}
        geometry={brassDust.geometry}
        material={brassDust.material}
        raycast={() => null}
      />
    </group>
  );
}

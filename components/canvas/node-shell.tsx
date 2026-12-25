"use client";

import { useMemo, useRef } from "react";
import { useFrame, extend, type ThreeElement } from "@react-three/fiber";
import { shaderMaterial } from "@react-three/drei";
import * as THREE from "three";

const NodeShellMaterial = shaderMaterial(
  {
    uColor: new THREE.Color("#a8c7e4"),
    uIntensity: 0.65,
    uPower: 3.1,
    uTime: 0,
  },
  /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPosition.xyz);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  /* glsl */ `
    uniform vec3 uColor;
    uniform float uIntensity;
    uniform float uPower;
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vViewDir;

    void main() {
      float ndotv = clamp(abs(dot(vNormal, vViewDir)), 0.0, 1.0);
      float fres = pow(1.0 - ndotv, uPower);
      float breath = 0.94 + 0.06 * sin(uTime * 0.9);
      float alpha = clamp(fres * uIntensity * breath, 0.0, 0.85);
      gl_FragColor = vec4(uColor * (0.45 + fres * 0.9), alpha);
    }
  `,
);

extend({ NodeShellMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    nodeShellMaterial: ThreeElement<typeof NodeShellMaterial>;
  }
}

interface NodeShellProps {
  radius: number;
  color: string;
  intensity?: number;
  scaleFactor?: number;
}

export function NodeShell({
  radius,
  color,
  intensity = 0.65,
  scaleFactor = 1.65,
}: NodeShellProps) {
  const matRef = useRef<InstanceType<typeof NodeShellMaterial>>(null);
  const colorObj = useMemo(() => new THREE.Color(color), [color]);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uTime = state.clock.elapsedTime;
    }
  });

  return (
    <mesh scale={radius * scaleFactor} raycast={() => null}>
      <sphereGeometry args={[1, 32, 32]} />
      <nodeShellMaterial
        ref={matRef}
        uColor={colorObj}
        uIntensity={intensity}
        uPower={3.1}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.FrontSide}
        toneMapped={false}
      />
    </mesh>
  );
}

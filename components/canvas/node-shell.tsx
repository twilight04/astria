"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { shaderMaterial } from "@react-three/drei";
import { extend, type ThreeElement } from "@react-three/fiber";
import * as THREE from "three";

const NodeShellMaterial = shaderMaterial(
  {
    uColor: new THREE.Color("#22d3ee"),
    uIntensity: 1.8,
    uPower: 2.6,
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
      float fres = pow(1.0 - abs(dot(vNormal, vViewDir)), uPower);
      float pulse = 0.92 + 0.08 * sin(uTime * 1.6);
      float alpha = clamp(fres * uIntensity * pulse, 0.0, 1.0);
      gl_FragColor = vec4(uColor * (0.6 + fres * 1.4), alpha);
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
}

export function NodeShell({ radius, color, intensity = 1.8 }: NodeShellProps) {
  const matRef = useRef<InstanceType<typeof NodeShellMaterial>>(null);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uTime = state.clock.elapsedTime;
    }
  });

  return (
    <mesh scale={radius * 1.9}>
      <sphereGeometry args={[1, 48, 48]} />
      <nodeShellMaterial
        ref={matRef}
        uColor={new THREE.Color(color)}
        uIntensity={intensity}
        uPower={2.6}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.FrontSide}
        toneMapped={false}
      />
    </mesh>
  );
}

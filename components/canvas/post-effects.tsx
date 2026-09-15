"use client";

import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

export function PostEffects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={1.6}
        luminanceThreshold={0.28}
        luminanceSmoothing={0.85}
        mipmapBlur
        blendFunction={BlendFunction.ADD}
      />
      <Vignette eskil={false} offset={0.15} darkness={0.85} />
    </EffectComposer>
  );
}

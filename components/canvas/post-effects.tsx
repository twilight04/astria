"use client";

import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

export function PostEffects() {
  return (
    <EffectComposer multisampling={0}>
      {/* Calibrated optical bloom — only focal cores and pulses catch the lens */}
      <Bloom
        intensity={0.36}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.48}
        mipmapBlur
        blendFunction={BlendFunction.ADD}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.62} />
    </EffectComposer>
  );
}

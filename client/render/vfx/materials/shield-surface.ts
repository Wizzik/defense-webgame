import { clamp, dot, float, mix, normalLocal, normalView, PI, positionLocal, positionViewDirection, pow, sin, smoothstep, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, overlay, TIME, type TslNode, type VfxInputs } from "./common";

/**
 * Port of Binbun3D `shield_surface` (Battle FX, CC0): a bubble of twisted scrolling noise, doubled by an overlay of
 * itself, bright at the silhouette (fresnel) with a running wave; `sec` in the dim parts, `prim` in the bright ones.
 * Additive; `decay` dissolves it.
 */
export function shieldSurfaceMaterial(inputs: VfxInputs, strength = 0.7): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const sampleUv = (base: TslNode): TslNode => {
    const s = base.add(vec2(-0.2, 0.4).mul(TIME));
    return vec2(s.x.add(s.y), s.y);
  };
  const material = fxMaterial(true);
  const mask = sin(uv().y.mul(PI));
  material.positionNode = positionLocal.add(normalLocal.mul(noiseAt(sampleUv(uv())).mul(0.05).mul(mask)));
  const n1 = noiseAt(sampleUv(uv()));
  const noise = overlay(n1, noiseAt(sampleUv(uv()).mul(2)));
  const value0 = smoothstep(0.5, 1, noise).mul(0.5).add(pow(smoothstep(0, 0.5, noise), 1.5).mul(0.5));
  const fresnel = pow(float(1).sub(clamp(dot(positionViewDirection, normalView), 0, 1)), 3);
  const wave = sin(sampleUv(uv()).x.mul(Math.PI * 8).add(TIME.mul(4))).mul(0.4).add(0.6);
  const value = value0.mul(wave).add(fresnel);
  const color = mix(inputs.sec.xyz.mul(0.4), inputs.sec.xyz, smoothstep(0, 0.2, value));
  material.colorNode = mix(color, inputs.prim.xyz, smoothstep(0, 1, value));
  material.opacityNode = clamp(noise.add(1).sub(decay.mul(2)), 0, 1).mul(value.mul(0.6).add(0.15)).mul(strength);
  return material;
}

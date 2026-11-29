import { abs, float, floor, mix, smoothstep, step, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, TIME, type VfxInputs } from "./common";

/**
 * After Binbun3D `zap` (Electric FX, CC0): a jagged strip (the zigzag is in the geometry, `crossStrip`) with a
 * white-hot core in `prim` and an edge in `sec`, its noise re-rolled twenty times a second so the bolt crackles, and
 * eaten by the noise as `decay` rises. Additive, both sides. No `positionNode`: in three it runs after the instance
 * matrix, so a local-space bend would land at the world origin.
 */
export function lightningStripMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const seed = inputs.sec.w;
  const flicker = floor(TIME.mul(20)).mul(0.37).add(seed.mul(7));
  const material = fxMaterial(true, true);
  const core = float(1).sub(abs(uv().x.mul(2).sub(1)));
  const noise = noiseAt(vec2(uv().x.mul(0.3), uv().y.mul(2)).add(vec2(seed, flicker.mul(0.1))));
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, step(0.55, core)).mul(3);
  material.opacityNode = step(decay, noise.add(0.15)).mul(smoothstep(0, 0.6, core));
  return material;
}

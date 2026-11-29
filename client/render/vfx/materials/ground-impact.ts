import { abs, atan, clamp, float, floor, max, mix, sin, smoothstep, uv } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, type VfxInputs } from "./common";

const FREQUENCY = 4;
const EDGE_HARDNESS = 0.5;
const EDGE_POSITION = 0.3;

/**
 * After Binbun3D `ground_impact` (Electric FX, CC0): a ring on the floor with a jagged edge (four sine waves around
 * the angle, phase from the seed) that runs outwards and widens as `decay` rises, banded into steps. Additive.
 */
export function groundImpactMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const seed = inputs.sec.w;
  const c = uv().mul(2).sub(1);
  const radius = c.length();
  const angle = atan(c.x, c.y);
  const w1 = sin(angle.mul(FREQUENCY).add(radius).add(seed.mul(Math.PI))).mul(0.5).add(0.5).mul(2);
  const w2 = sin(angle.mul(FREQUENCY * 1.76).sub(radius).sub(seed.mul(0.5))).mul(0.5).add(0.5).mul(1.5);
  const w3 = sin(angle.mul(FREQUENCY * Math.PI).add(radius).add(seed.mul(Math.PI))).mul(0.5).add(0.5);
  const w4 = sin(angle.mul(FREQUENCY * 10 + 1).add(radius).sub(seed.mul(0.5))).mul(0.5).add(0.5).mul(0.2);
  const wave = w1.add(w2).add(w3).add(w4);
  // the front: from near the middle out to the rim, ever wider
  const grow = float(1).sub(float(1).sub(decay).mul(float(1).sub(decay)));
  const front = grow.mul(0.78).add(0.08);
  const width = decay.mul(0.22).add(0.1);
  let value = max(float(1).sub(abs(radius.add(wave.mul(0.05)).sub(front)).div(width)), 0);
  value = clamp(value.sub(EDGE_POSITION).div(1 - EDGE_POSITION), 0, 1);
  const alpha = smoothstep(0.1 * EDGE_HARDNESS, 1 - 0.9 * EDGE_HARDNESS, value).mul(float(1).sub(decay));
  const banded = mix(value, floor(value.mul(4)).div(3), EDGE_HARDNESS);
  const material = fxMaterial(true);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, banded).mul(banded.mul(2).add(1).mul(0.7));
  material.opacityNode = alpha.mul(radius.lessThan(1).select(1, 0));
  return material;
}

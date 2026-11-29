import { atan, clamp, float, mix, pow, sin, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, overlay, TIME, type VfxInputs } from "./common";

const SWING_CENTER = 0.9;
const EDGE_HARDNESS = 0.6;

/**
 * After Binbun3D `swing` (Battle FX, CC0): a crescent on a flat quad facing local +x (uv x > 0.5), a band between
 * radius 0.2 and the rim whose leading edge sweeps round as `decay` rises (`swing_factor`), noise in the band and a
 * hot `prim` head fading to a `sec` tail. Additive, both sides.
 */
export function swingArcMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const c = uv().mul(2).sub(1);
  const radius = c.length();
  // the angle from local -z round through +x: the arc lies where sin(angle) > 0
  const angle = atan(c.x, c.y);
  const factor = decay.mul(0.6).add(0.1).mul(Math.PI * 2).sub(Math.PI);
  const shapeMask = sin(angle.add(factor)).max(0);
  const baseMask = sin(angle).max(0);
  const colorMask = float(1).sub(sin(angle.div(2).add(factor.div(2)))).mul(3);
  let shape = clamp(radius.sub(0.2).div(0.8 - (1 - SWING_CENTER)), 0, 1)
    .sub(clamp(radius.sub(SWING_CENTER).div(1 - SWING_CENTER), 0, 1));
  shape = pow(shape.max(0), 2);
  const noise = noiseAt(vec2(angle.div(Math.PI * 2), radius.mul(0.5)).add(vec2(0.5, 0).mul(TIME)).add(vec2(inputs.sec.w, 0)));
  let value = overlay(shape, noise);
  value = value.sub(float(1).sub(shapeMask).mul(0.5)).mul(shapeMask).mul(baseMask);
  value = clamp(value.sub(decay.mul(0.35)), 0, 1);
  const material = fxMaterial(true, true);
  const color = mix(inputs.sec.xyz, inputs.prim.xyz, value);
  material.colorNode = mix(inputs.prim.xyz, color, clamp(colorMask, 0, 1)).mul(2.4);
  material.opacityNode = clamp(value.div(1 - EDGE_HARDNESS), 0, 1).mul(float(1).sub(decay));
  return material;
}

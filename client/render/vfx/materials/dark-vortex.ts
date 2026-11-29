import { atan, float, max, mix, positionLocal, pow, sin, smoothstep, sqrt, uv, vec2, vec3 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, overlay, TIME, type VfxInputs } from "./common";

const WAVE_FREQUENCY = 5;
const WAVE_STRENGTH = 0.5;
const EDGE_POSITION = 0.05;

/**
 * Port of Binbun3D `dark_vortex` (Dark Magic FX, CC0): a swirling disc on the floor, noise scrolled around the
 * angle and bent by two radial waves, five turning streaks, brightest in the middle. Additive.
 */
export function darkVortexMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const c = uv().mul(2).sub(1);
  const radius = c.length();
  const angle = atan(c.x, c.y);
  const material = fxMaterial(true);
  // a slow ripple lifts the disc a little (the mesh is flat in local x, z)
  const ripple = sin(radius.mul(9).sub(TIME.mul(3))).mul(0.5).add(0.5).mul(sqrt(radius));
  material.positionNode = positionLocal.add(vec3(0, ripple.mul(0.04), 0));
  const wave = sin(radius.mul(WAVE_FREQUENCY).sub(TIME.mul(2))).add(sin(radius.mul(WAVE_FREQUENCY / 5 * 9).sub(TIME.mul(2))));
  const streaks = sin(angle.mul(5).add(TIME)).mul(0.5).add(0.5);
  const noiseUv = vec2(radius.mul(0.5), angle.div(Math.PI * 2)).sub(vec2(0.2, 0).mul(TIME))
    .add(vec2(0, wave.mul(0.1 * WAVE_STRENGTH))).add(vec2(inputs.sec.w, 0));
  let value = noiseAt(noiseUv).add(pow(float(1).sub(radius.min(1)), 4).mul(1.5));
  value = value.mul(sqrt(max(float(1).sub(radius), 0))).sub(streaks.mul(0.2));
  value = smoothstep(0, 1, value);
  value = overlay(value, value.mul(value));
  value = max(value.sub(decay).sub(EDGE_POSITION), 0);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, value).mul(1.6);
  material.opacityNode = value.min(1);
  return material;
}

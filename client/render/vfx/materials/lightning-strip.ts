import { abs, clamp, float, floor, fract, mix, positionLocal, pow, sin, smoothstep, step, uv, vec2, vec3 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, TIME, type TslNode, type VfxInputs } from "./common";

/** Width of the bright core relative to the strip's jitter band (the matrix scales x, y to the band). */
const CORE = 0.16;
const FREQUENCY = 3.2;

/** The triangle wave of the original `zap` shader, in [-0.5, 0.5]. */
function wave(y: TslNode, freq: number, offset: TslNode): TslNode {
  return abs(fract(y.mul(freq).add(offset)).mul(2).sub(1)).sub(0.5);
}

/**
 * After Binbun3D `zap` (Electric FX, CC0): a strip along local z (from -0.5 to 0.5) bent sideways by four triangle
 * waves whose phase jumps twenty times a second, so the bolt crackles; tapered at both ends, a white-hot core in
 * `prim` and an edge in `sec`, eaten by noise as `decay` rises. Additive, both sides.
 */
export function lightningStripMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const seed = inputs.sec.w;
  const along = positionLocal.z;
  const flicker = floor(TIME.mul(20)).mul(0.37).add(seed.mul(7));
  const ox = wave(along, FREQUENCY, flicker).add(wave(along, FREQUENCY * 2.1, flicker.mul(1.3).add(Math.PI)));
  const oy = wave(along, FREQUENCY, flicker.add(2.1)).add(wave(along, FREQUENCY * 2.1, flicker.mul(0.7).sub(Math.PI)));
  const taper = pow(clamp(sin(along.add(0.5).mul(Math.PI)), 0, 1), 0.5);
  const material = fxMaterial(true, true);
  material.positionNode = vec3(
    positionLocal.x.mul(CORE).add(ox.mul(0.5).mul(taper)),
    positionLocal.y.mul(CORE).add(oy.mul(0.5).mul(taper)),
    along,
  );
  const across = abs(uv().x.mul(2).sub(1));
  const core = float(1).sub(across);
  const noise = noiseAt(vec2(uv().x.mul(0.3), uv().y.mul(2)).add(vec2(seed, flicker.mul(0.1))));
  const alpha = step(decay, noise.add(0.15)).mul(smoothstep(0, 0.6, core)).mul(taper.add(0.2).min(1));
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, step(0.55, core)).mul(3);
  material.opacityNode = alpha;
  return material;
}

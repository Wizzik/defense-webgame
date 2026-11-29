import { attribute, float, texture, time, vec2 } from "three/tsl";
import { AdditiveBlending, DoubleSide, MeshBasicNodeMaterial, NormalBlending } from "three/webgpu";
import { noiseTexture } from "../noise";

/** A TSL node (the shader graph's value type). */
export type TslNode = any;

/**
 * What every effect material reads per instance: `prim` = primary rgb + decay (0 = born, 1 = gone),
 * `sec` = secondary rgb + seed (0..1). Instanced layers read them from attributes, a single mesh from uniforms.
 */
export interface VfxInputs {
  prim: TslNode;
  sec: TslNode;
}

export const PRIM_ATTRIBUTE = "vfxPrim";
export const SEC_ATTRIBUTE = "vfxSec";

export function instancedInputs(): VfxInputs {
  return { prim: attribute(PRIM_ATTRIBUTE, "vec4"), sec: attribute(SEC_ATTRIBUTE, "vec4") };
}

/** The shared fbm noise (red channel) at `uv`; the texture repeats. */
export function noiseAt(uv: TslNode): TslNode {
  return texture(noiseTexture(), uv).r;
}

/** The second noise seed (green channel). */
export function noise2At(uv: TslNode): TslNode {
  return texture(noiseTexture(), uv).g;
}

/** Seconds since start, as the Godot shaders' TIME. */
export const TIME: TslNode = time;

/** A scroll offset that differs per instance, so two effects side by side do not look alike. */
export function seedOffset(inputs: VfxInputs): TslNode {
  return vec2(inputs.sec.w.mul(3.7), inputs.sec.w.mul(1.9));
}

/** The Godot overlay blend of two values in [0, 1]. */
export function overlay(base: TslNode, blend: TslNode): TslNode {
  const low = base.mul(blend).mul(2);
  const high = float(1).sub(float(1).sub(base).mul(float(1).sub(blend)).mul(2));
  return base.lessThan(0.5).select(low, high);
}

/** An unlit, depth-tested material that does not write depth: additive (glow) or normal (smoke, scorch). */
export function fxMaterial(additive: boolean, doubleSided = false): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial();
  material.transparent = true;
  material.depthWrite = false;
  material.blending = additive ? AdditiveBlending : NormalBlending;
  if (doubleSided) material.side = DoubleSide;
  material.fog = false;
  return material;
}


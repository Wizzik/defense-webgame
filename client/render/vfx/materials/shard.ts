import { clamp, mix, positionLocal } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import type { VfxInputs } from "./common";

/**
 * A solid spike (rock, ice, bone) that grows from the floor and sinks back: `sec` at the foot, `prim` at the tip.
 * Opaque, so the shards hide what stands behind them; the layer scales them in and out instead of fading.
 */
export function shardMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial();
  material.fog = false;
  // the cone runs from y = 0 (foot) to y = 1 (tip) in local units
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, clamp(positionLocal.y, 0, 1));
  return material;
}

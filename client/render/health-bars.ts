import { Color, InstancedMesh, Matrix4, MeshBasicNodeMaterial, PlaneGeometry, Quaternion, Vector3, type Camera } from "three/webgpu";
import { CrisisRole, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { MODEL_HEIGHT_FACTOR, SCENE_SCALE } from "./coords";
import { GOLEM_LOOK } from "./enemy-crowd";
import { hasHealthBar } from "./health-bar-rule";

/** Bars drawn at most (three quads each: the gold edge, the dark back, the fill). */
export const HEALTH_BAR_CAPACITY = 96;
/** A bar's size in sim units, and the gold edge around it. */
const BAR_WIDTH = 80;
const BAR_HEIGHT = 9;
const EDGE = 2.5;
/** The bar floats this share above the model's top. */
const ABOVE = 1.15;
const EDGE_COLOR = new Color(0xe8c050);
const BACK_COLOR = new Color(0x1a1410);
const FULL_COLOR = new Color(0x6fdc5a);
const LOW_COLOR = new Color(0xe0442e);

/**
 * Health bars over the elites (crisis step 9, plan rule 6; rule in health-bar-rule.ts): camera-facing quads in one
 * InstancedMesh drawn over everything in instance order (edge, back, fill per bar), so one draw call; `update` does
 * not allocate.
 */
export class HealthBars implements RunView {
  readonly mesh: InstancedMesh;
  /** Bars drawn in the last frame (window.__game.render.healthBars). */
  count = 0;
  private readonly camera: Camera;
  private readonly geometry = new PlaneGeometry(1, 1);
  private readonly material = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, transparent: true });
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  private readonly right = new Vector3();
  private readonly turn = new Quaternion();
  private readonly color = new Color();

  constructor(camera: Camera) {
    this.camera = camera;
    this.mesh = new InstancedMesh(this.geometry, this.material, HEALTH_BAR_CAPACITY * 3);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    for (let k = 0; k < HEALTH_BAR_CAPACITY * 3; k++) this.mesh.setColorAt(k, BACK_COLOR);
  }

  update(run: Run, alpha: number): void {
    const e = run.enemies;
    const s = SCENE_SCALE;
    this.camera.getWorldQuaternion(this.turn);
    this.right.set(1, 0, 0).applyQuaternion(this.turn);
    let n = 0;
    for (let slot = 0; slot < e.capacity && n < HEALTH_BAR_CAPACITY; slot++) {
      if (!hasHealthBar(run, slot)) continue;
      const x = (e.prevX[slot]! + (e.x[slot]! - e.prevX[slot]!) * alpha) * s;
      const z = -(e.prevY[slot]! + (e.y[slot]! - e.prevY[slot]!) * alpha) * s;
      const look = e.crisis[slot] === CrisisRole.Golem ? GOLEM_LOOK : 1;
      const y = MODEL_HEIGHT_FACTOR * 2 * run.data.enemies[e.type[slot]!]!.collision * s * look * ABOVE;
      const share = Math.max(0, Math.min(1, e.hp[slot]! / e.maxHp[slot]!));
      const w = BAR_WIDTH * s;
      const h = BAR_HEIGHT * s;
      const o = n * 3;
      this.put(o, x, y, z, 0, w + 2 * EDGE * s, h + 2 * EDGE * s, EDGE_COLOR);
      this.put(o + 1, x, y, z, 0, w, h, BACK_COLOR);
      this.color.copy(LOW_COLOR).lerp(FULL_COLOR, share);
      // the fill keeps to the bar's left end
      this.put(o + 2, x, y, z, -(1 - share) * w * 0.5, Math.max(1e-4, w * share), h, this.color);
      n++;
    }
    this.count = n;
    this.mesh.count = n * 3;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private put(k: number, x: number, y: number, z: number, shift: number, w: number, h: number, color: Color): void {
    this.position.set(x + this.right.x * shift, y + this.right.y * shift, z + this.right.z * shift);
    this.scale.set(w, h, 1);
    this.matrix.compose(this.position, this.turn, this.scale);
    this.mesh.setMatrixAt(k, this.matrix);
    this.mesh.setColorAt(k, color);
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}

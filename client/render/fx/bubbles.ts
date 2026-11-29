import { Group, Mesh, MeshBasicNodeMaterial, RingGeometry } from "three/webgpu";
import type { Run } from "../../../sim";
import { SCENE_SCALE } from "../coords";
import { heroAccent } from "../hero-tints";

const PULSE_SPEED = 6;
const PULSE_SIZE = 0.03;
const ON_HIT_COLOR = 0xff7a3d;
const AURA_OPACITY = 0.35;
/** Radius of the ring under the hero, relative to the hero's collision radius. */
const AURA_RING = 2;
const ON_HIT_RING = 2.5;
const RING_WIDTH = 0.12;

function glass(color: number, opacity: number): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial({ color });
  material.transparent = true;
  material.opacity = opacity;
  material.depthWrite = false;
  return material;
}

/** The rings under the hero for a learned aura and a charged on_hit (the shield bubbles are drawn by the VFX engine). */
export class Bubbles {
  readonly object = new Group();
  private readonly auraRing: Mesh;
  private readonly onHitRing: Mesh;
  private lastRun: Run | null = null;

  constructor() {
    const ring = (): RingGeometry => new RingGeometry(1 - RING_WIDTH, 1, 40).rotateX(-Math.PI / 2);
    this.auraRing = new Mesh(ring(), glass(0xffffff, AURA_OPACITY));
    this.onHitRing = new Mesh(ring(), glass(ON_HIT_COLOR, AURA_OPACITY));
    for (const mesh of [this.auraRing, this.onHitRing]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.object.add(mesh);
    }
    this.auraRing.position.y = this.onHitRing.position.y = 0.05;
  }

  /** `seconds` is the interpolated simulation time. */
  update(run: Run, alpha: number, seconds: number): void {
    const { hero } = run;
    if (run !== this.lastRun) {
      this.lastRun = run;
      (this.auraRing.material as MeshBasicNodeMaterial).color.setHex(heroAccent(hero.def.id));
    }
    const x = (hero.prevX + (hero.x - hero.prevX) * alpha) * SCENE_SCALE;
    const z = -(hero.prevY + (hero.y - hero.prevY) * alpha) * SCENE_SCALE;
    const pulse = Math.sin(seconds * PULSE_SPEED);

    let aura = false;
    let charged = false;
    for (let i = 0; i < run.abilities.length; i++) {
      const slot = run.abilities[i]!;
      if (slot.level < 1) continue;
      if (slot.def.kind === "aura") aura = true;
      else if (slot.def.kind === "on_hit" && slot.active) charged = true;
    }
    const radius = hero.stats.collision * SCENE_SCALE;
    this.auraRing.visible = aura;
    if (aura) {
      this.auraRing.scale.setScalar(radius * AURA_RING);
      this.auraRing.position.x = x;
      this.auraRing.position.z = z;
    }
    this.onHitRing.visible = charged;
    if (charged) {
      this.onHitRing.scale.setScalar(radius * ON_HIT_RING * (1 + PULSE_SIZE * pulse));
      this.onHitRing.position.x = x;
      this.onHitRing.position.z = z;
    }
  }

  dispose(): void {
    this.object.removeFromParent();
    for (const mesh of [this.auraRing, this.onHitRing]) {
      mesh.geometry.dispose();
      (mesh.material as MeshBasicNodeMaterial).dispose();
    }
  }
}

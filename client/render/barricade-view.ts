import { BoxGeometry, Group, Mesh, MeshStandardNodeMaterial } from "three/webgpu";
import { barricadeMaxHp, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { SCENE_SCALE } from "./coords";

/** Blue-grey wood with pale iron bands: the game's palette, nothing orange. */
const WOOD_COLOR = 0x6f7a90;
const IRON_COLOR = 0xc8ccd8;
/** A stake every this many sim units across a gate, and their height in scene units at full hp (a broken barricade is gone). */
const STAKE_GAP = 48;
const STAKE_HEIGHT = 2.2;
/** The fence is this share of the palisade's length wide (it closes the gate). */
const WIDTH_SHARE = 0.98;

/**
 * The barricades of the castle's ring wall (crisis step 3, sim/walls.ts): a fence of stakes with two cross beams
 * across each gate, tangent to the ring; it sinks with the barricade's hp (down to 40 %) and is gone when it breaks.
 * Procedural, no model. `update` does not allocate.
 */
/**
 * The fence's turn about the vertical: its local x runs along the palisade (ex, ey) (2026-12-05: was perpendicular
 * to the way from the castle, which is right only for gates on the axes), its beams (local +z) face out, away from
 * the castle (rx, ry). A turn t sends local x to the sim direction (cos t, sin t) and local z to (sin t, -cos t).
 */
export function fenceTurn(ex: number, ey: number, rx: number, ry: number): number {
  const t = Math.atan2(ey, ex);
  return Math.sin(t) * rx - Math.cos(t) * ry >= 0 ? t : t + Math.PI;
}

export class BarricadeView implements RunView {
  readonly object = new Group();
  private readonly fences: Group[] = [];
  private readonly wood = new MeshStandardNodeMaterial({ color: WOOD_COLOR, roughness: 0.85 });
  private readonly iron = new MeshStandardNodeMaterial({ color: IRON_COLOR, roughness: 0.4, metalness: 0.6 });
  private readonly stake = new BoxGeometry(0.28, STAKE_HEIGHT, 0.28);
  private beam: BoxGeometry | null = null;
  private builtFor: Run | null = null;

  update(run: Run, _alpha: number, _dt: number): void {
    const { walls } = run;
    if (this.builtFor !== run) this.build(run);
    for (let b = 0; b < this.fences.length; b++) {
      const fence = this.fences[b]!;
      const hp = walls.hp[b]!;
      fence.visible = hp > 0;
      if (hp > 0) fence.scale.y = 0.4 + 0.6 * Math.min(1, hp / barricadeMaxHp(run, b));
    }
  }

  /** One fence per gate of this run (allocates; once a run). */
  private build(run: Run): void {
    this.builtFor = run;
    this.object.clear();
    this.fences.length = 0;
    const { walls, castle } = run;
    // the palisade spans the whole gate (crisis step 8b: gates 900 wide)
    const length = walls.halfLength * 2 * WIDTH_SHARE;
    const width = length * SCENE_SCALE;
    const stakes = Math.max(3, Math.round(length / STAKE_GAP));
    const stake = this.stake;
    this.beam?.dispose();
    const beam = new BoxGeometry(width, 0.22, 0.18);
    this.beam = beam;
    for (let b = 0; b < walls.count; b++) {
      const fence = new Group();
      for (let k = 0; k < stakes; k++) {
        const mesh = new Mesh(stake, this.wood);
        mesh.position.set(-width / 2 + (width * (k + 0.5)) / stakes, STAKE_HEIGHT / 2, 0);
        mesh.castShadow = true;
        fence.add(mesh);
      }
      for (const y of [STAKE_HEIGHT * 0.3, STAKE_HEIGHT * 0.75]) {
        const mesh = new Mesh(beam, this.iron);
        mesh.position.set(0, y, 0.16);
        mesh.castShadow = true;
        fence.add(mesh);
      }
      fence.position.set(walls.x[b]! * SCENE_SCALE, 0, -walls.y[b]! * SCENE_SCALE);
      fence.rotation.y = fenceTurn(walls.bx[b]! - walls.ax[b]!, walls.by[b]! - walls.ay[b]!, walls.x[b]! - castle.x, walls.y[b]! - castle.y);
      this.object.add(fence);
      this.fences.push(fence);
    }
  }

  dispose(): void {
    this.object.clear();
    this.stake.dispose();
    this.beam?.dispose();
    this.wood.dispose();
    this.iron.dispose();
  }
}

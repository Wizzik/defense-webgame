import { CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RingGeometry } from "three/webgpu";
import { FIRE_PATCHES, KnightState, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { SCENE_SCALE } from "./coords";

const FIRE_COLOR = 0xff6a1a;
const EMBER_COLOR = 0xffc23a;
const KNIGHT_COLOR = 0xc8ccd6;
const CHAIN_COLOR = 0x9a9aa8;
const ESCORT_COLOR = 0x7fe08a;
const ALONE_COLOR = 0xe8c860;
const GUARD_COLOR = 0x6fb4ff;

/**
 * The forest fire's patches (a flickering orange disc with a growing ring as a hero beats it out) and the lost knight
 * (a tall figure; a grey chain ring while held, an escort ring and an hp ring while walking, a blue ring as the gate's
 * guard) (Petr 2026-12-05). Built once; `update` does not allocate.
 */
export class FireKnightView implements RunView {
  readonly object = new Group();
  private readonly patches: Group[] = [];
  private readonly fills: Mesh[] = [];
  private readonly flames: Mesh[] = [];
  private readonly knight = new Group();
  private readonly ring: Mesh;
  private readonly ringMaterial = new MeshBasicNodeMaterial({ color: CHAIN_COLOR, transparent: true, opacity: 0.7, depthWrite: false });
  private readonly hp: Mesh;
  private readonly hpMaterial = new MeshBasicNodeMaterial({ color: ESCORT_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
  private readonly geometries: { dispose(): void }[] = [];
  private readonly materials: { dispose(): void }[] = [];
  private now = 0;

  constructor() {
    const s = SCENE_SCALE;
    const disc = new CylinderGeometry(1, 1, 1, 24);
    const thick = new RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
    const body = new CylinderGeometry(20 * s, 26 * s, 110 * s, 10);
    this.geometries.push(disc, thick, body);
    const fire = new MeshBasicNodeMaterial({ color: FIRE_COLOR, transparent: true, opacity: 0.55, depthWrite: false });
    const ember = new MeshBasicNodeMaterial({ color: EMBER_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
    const steel = new MeshStandardNodeMaterial({ color: KNIGHT_COLOR, roughness: 0.4, metalness: 0.6 });
    this.materials.push(fire, ember, steel, this.ringMaterial, this.hpMaterial);
    for (let k = 0; k < FIRE_PATCHES; k++) {
      const group = new Group();
      const flame = new Mesh(disc, fire);
      flame.position.y = 10 * s;
      this.flames.push(flame);
      const fill = new Mesh(thick, ember);
      fill.position.y = 0.07;
      this.fills.push(fill);
      group.add(flame, fill);
      group.visible = false;
      this.patches.push(group);
      this.object.add(group);
    }
    const figure = new Mesh(body, steel);
    figure.position.y = 55 * s;
    figure.castShadow = true;
    this.ring = new Mesh(thick, this.ringMaterial);
    this.ring.position.y = 0.06;
    this.hp = new Mesh(thick, this.hpMaterial);
    this.hp.position.y = 0.065;
    this.knight.add(figure, this.ring, this.hp);
    this.knight.visible = false;
    this.object.add(this.knight);
  }

  update(run: Run, _alpha: number, dt: number): void {
    this.now += dt;
    const s = SCENE_SCALE;
    const c = run.crises;
    const fire = run.data.rules.crises?.fire;
    for (let k = 0; k < FIRE_PATCHES; k++) {
      const shown = fire !== undefined && c.fireActive === 1 && k < c.fireCount && c.fireOn[k] === 1;
      this.patches[k]!.visible = shown;
      if (!shown) continue;
      this.patches[k]!.position.set(c.fireX[k]! * s, 0, -c.fireY[k]! * s);
      const r = fire.radius * (1 + 0.06 * Math.sin(this.now * 9 + k * 1.7)) * s;
      this.flames[k]!.scale.set(r, (20 + 10 * Math.sin(this.now * 7 + k)) * s, r);
      this.fills[k]!.scale.setScalar(Math.max(0.05, c.fireFill[k]!) * fire.radius * s);
    }
    const state = c.knightState;
    const rule = run.data.rules.crises?.knight;
    this.knight.visible = state !== KnightState.None && rule !== undefined;
    if (!this.knight.visible || rule === undefined) return;
    this.knight.position.set(c.knightX * s, 0, -c.knightY * s);
    const walking = state === KnightState.Walking;
    this.hp.visible = walking;
    if (state === KnightState.Chained) {
      this.ringMaterial.color.setHex(CHAIN_COLOR);
      this.ring.scale.setScalar(rule.freeRange * s);
    } else if (walking) {
      this.ringMaterial.color.setHex(c.knightEscorted === 1 ? ESCORT_COLOR : ALONE_COLOR);
      this.ring.scale.setScalar(rule.escortRange * s);
      const share = Math.max(0, c.knightHp / c.knightMaxHp);
      this.hpMaterial.color.setRGB(1 - share * 0.5, 0.3 + share * 0.6, 0.3);
      this.hp.scale.setScalar((40 + 30 * share) * s);
    } else {
      this.ringMaterial.color.setHex(GUARD_COLOR);
      this.ring.scale.setScalar(rule.guard.range * s);
    }
  }

  dispose(): void {
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}

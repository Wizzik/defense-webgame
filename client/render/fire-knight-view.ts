import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, RingGeometry } from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { FIRE_PATCHES, KnightState, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { placed, size } from "./castle";
import { SCENE_SCALE } from "./coords";
import { Figure } from "./figure";

/** The knight's model (the kit's knight) and the banner on his back. */
export interface KnightModels {
  knight: GLTF;
  flag: GLTF;
}

const EMBER_COLOR = 0xffc23a;
/** Petr 2026-12-05 "ty ohně nedělat jako kruh, ale trochu random tvar": a patch is a ragged cluster of flames. */
const FLAME_COLORS = [0xff4a12, 0xff7a1a, 0xffa82a, 0xffd04a];
const FLAMES = 11;
const SCORCH_COLOR = 0x2a1a10;
/** The knight is gilded, so he never passes for an enemy of the same kit. */
const KNIGHT_TINT = 0xffd86a;
/** He is drawn this much larger than a common foot soldier. */
const KNIGHT_SIZE = 95;
const CHAIN_COLOR = 0x9a9aa8;
const ESCORT_COLOR = 0x7fe08a;
const ALONE_COLOR = 0xe8c860;
const GUARD_COLOR = 0x6fb4ff;

/** An enemy model names its clips for the crowd (Walking): give Figure its Running (and a Death) from them. */
function figureClips(gltf: GLTF): GLTF {
  const clips = [...gltf.animations];
  const alias = (want: string, from: string): void => {
    if (clips.some((c) => c.name === want)) return;
    const source = clips.find((c) => c.name === from);
    if (!source) return;
    const copy = source.clone();
    copy.name = want;
    clips.push(copy);
  };
  alias("Running", "Walking");
  alias("Death", "Idle");
  alias("Punch", "Idle");
  return { ...gltf, animations: clips };
}

/**
 * The forest fire's patches (a ragged cluster of flickering flame cones on scorched ground, a growing ring as a hero
 * beats it out) and the lost knight
 * (the kit's knight, gilded and large, a banner on his back; a grey chain ring while held, an escort ring and an hp
 * ring while walking, a blue ring as the gate's guard; he swings at each strike) (Petr 2026-12-05). Built once; `update` does not allocate.
 */
export class FireKnightView implements RunView {
  readonly object = new Group();
  private readonly patches: Group[] = [];
  private readonly fills: Mesh[] = [];
  /** Per patch FLAMES cones: x, z offset (share of the radius), size, phase; fixed per index, so no allocation. */
  private readonly flames: Mesh[][] = [];
  private readonly flameShape: number[][] = [];
  private readonly knight = new Group();
  private readonly figure: Figure;
  private strikes = 0;
  private lastX = 0;
  private lastY = 0;
  private readonly ring: Mesh;
  private readonly ringMaterial = new MeshBasicNodeMaterial({ color: CHAIN_COLOR, transparent: true, opacity: 0.7, depthWrite: false });
  private readonly hp: Mesh;
  private readonly hpMaterial = new MeshBasicNodeMaterial({ color: ESCORT_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
  private readonly geometries: { dispose(): void }[] = [];
  private readonly materials: { dispose(): void }[] = [];
  private now = 0;

  constructor(models: KnightModels) {
    const s = SCENE_SCALE;
    const disc = new CylinderGeometry(1, 1, 1, 24);
    const thick = new RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
    this.geometries.push(disc, thick);
    const ember = new MeshBasicNodeMaterial({ color: EMBER_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
    this.materials.push(ember, this.ringMaterial, this.hpMaterial);
    const cone = new ConeGeometry(1, 1, 7);
    cone.translate(0, 0.5, 0);
    this.geometries.push(cone);
    const flameMaterials = FLAME_COLORS.map((color) => new MeshBasicNodeMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
    const scorch = new MeshBasicNodeMaterial({ color: SCORCH_COLOR, transparent: true, opacity: 0.55, depthWrite: false });
    this.materials.push(...flameMaterials, scorch);
    let seed = 0x9e3779b1;
    const rand = (): number => {
      seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0;
      return seed / 4294967296;
    };
    for (let k = 0; k < FIRE_PATCHES; k++) {
      const group = new Group();
      const cones: Mesh[] = [];
      const shape: number[] = [];
      for (let f = 0; f < FLAMES; f++) {
        // a ragged blob: angle and distance at random, some flames out on tongues
        const a = rand() * Math.PI * 2;
        const d = f === 0 ? 0 : Math.sqrt(rand()) * (rand() < 0.3 ? 1.15 : 0.8);
        const big = 0.25 + rand() * 0.35;
        shape.push(Math.cos(a) * d, Math.sin(a) * d, big, rand() * Math.PI * 2);
        const flame = new Mesh(cone, flameMaterials[Math.floor(rand() * flameMaterials.length)]!);
        cones.push(flame);
        group.add(flame);
        // the scorched ground under it
        const burnt = new Mesh(disc, scorch);
        burnt.position.set(Math.cos(a) * d, 0.02, Math.sin(a) * d);
        burnt.scale.set(big * 1.3, 0.01, big * 1.3);
        group.add(burnt);
      }
      this.flames.push(cones);
      this.flameShape.push(shape);
      const fill = new Mesh(thick, ember);
      fill.position.y = 0.07;
      this.fills.push(fill);
      group.add(fill);
      group.visible = false;
      this.patches.push(group);
      this.object.add(group);
    }
    this.figure = new Figure(figureClips(models.knight));
    this.figure.setTint(KNIGHT_TINT);
    this.figure.fit(KNIGHT_SIZE * s);
    const tall = 2.2 * KNIGHT_SIZE * s;
    const banner = placed(models.flag, (tall * 0.9) / size(models.flag).y).object;
    banner.position.set(0, tall * 0.35, -0.3 * KNIGHT_SIZE * s);
    this.figure.object.add(banner);
    this.ring = new Mesh(thick, this.ringMaterial);
    this.ring.position.y = 0.06;
    this.hp = new Mesh(thick, this.hpMaterial);
    this.hp.position.y = 0.065;
    this.knight.add(this.figure.object, this.ring, this.hp);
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
      const group = this.patches[k]!;
      const r = fire.radius * s;
      group.position.set(c.fireX[k]! * s, 0, -c.fireY[k]! * s);
      // the burnt-out share shrinks the flames
      const alive = 1 - 0.7 * c.fireFill[k]!;
      group.scale.set(r, r, r);
      const shape = this.flameShape[k]!;
      const cones = this.flames[k]!;
      for (let f = 0; f < cones.length; f++) {
        const o = f * 4;
        const big = shape[o + 2]! * alive;
        const flicker = 1 + 0.25 * Math.sin(this.now * 8 + shape[o + 3]!) + 0.1 * Math.sin(this.now * 19 + f);
        const flame = cones[f]!;
        flame.position.set(shape[o]!, 0, shape[o + 1]!);
        flame.scale.set(big * 0.55, big * 1.6 * flicker, big * 0.55);
      }
      this.fills[k]!.scale.setScalar(Math.max(0.05, c.fireFill[k]!));
    }
    const state = c.knightState;
    const rule = run.data.rules.crises?.knight;
    this.knight.visible = state !== KnightState.None && rule !== undefined;
    if (!this.knight.visible || rule === undefined) return;
    this.knight.position.set(c.knightX * s, 0, -c.knightY * s);
    const walking = state === KnightState.Walking;
    const dx = c.knightX - this.lastX;
    const dy = c.knightY - this.lastY;
    // the saved knight walks with the heroes (2026-12-06)
    const moving = (walking || state === KnightState.Guard) && Math.abs(dx) + Math.abs(dy) > 0.01;
    this.lastX = c.knightX;
    this.lastY = c.knightY;
    if (moving) this.figure.object.rotation.y = Math.atan2(dx, -dy);
    this.figure.setMoving(moving);
    if (c.knightStrikes !== this.strikes) {
      if (c.knightStrikes > this.strikes) this.figure.punch();
      this.strikes = c.knightStrikes;
    }
    this.figure.update(dt);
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
    this.figure.dispose();
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}

import { DynamicDrawUsage, Group, InstancedMesh, MeshBasicNodeMaterial, RingGeometry } from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { AllyKind, TICKS_PER_SECOND, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { SCENE_SCALE } from "./coords";
import { Figure } from "./figure";
import { rgb, type Rgb } from "./fx/instances";
import { heroAccent, heroBodyColor } from "./hero-tints";
import { type SummonLookId, SummonMeshes, summonLook } from "./summon-looks";

/** Most shadow copies shown at once (three per cast; a recast replaces the old ones). */
export const IMAGE_POOL = 6;

const BODY_FACTOR = 1.4;
const COPY_OPACITY = 0.55;
const FADE_IN = 0.2;
const FADE_OUT = 1;

const STRETCH = 1.15;
const STRETCH_SECONDS = 0.1;
/** A walking pet bobs this high (scene units) this many times a second. */
const PET_BOB = 0.05;
const PET_BOB_RATE = 9;
/** A floating wisp drifts up and down this much. */
const WISP_DRIFT = 0.06;
/** The ring in the owner's colour under every ward and pet (co-op: whose summon it is). */
const OWNER_RING_RADIUS = 0.5;
/** The looks are modelled small; this makes them read at the game's camera distance. */
const LOOK_SCALE = 1.8;
const OWNER_RING_LIFT = 0.03;
const LOOK_IDS: readonly SummonLookId[] = ["totem", "sentry", "wisp", "wolf"];

/**
 * Wards and pets (instanced looks of their own per summon, sim/allies.ts) and shadow copies (a pool of translucent
 * hero figures). `update` does not allocate.
 */
export class AllyView implements RunView {
  /** Every instanced mesh of the wards and pets, in one group. */
  private readonly summons = new Group();
  private readonly looks = new Map<SummonLookId, SummonMeshes>();
  private readonly ring: InstancedMesh;
  private ringCount = 0;
  /** Per player: the owner's colour. */
  private ownerColors: Rgb[] = [];
  /** One stable holder per copy; `setModels` puts a fresh figure into each. */
  private readonly holders: Group[] = [];
  private figures: Figure[] = [];
  /** Per player: the hero model; a copy takes its owner's (Petr 2026-12-06: co-op copies showed the local hero). */
  private models: GLTF[] = [];
  /** Per figure: the player whose model it holds, and 1 once it is fitted to that hero's size. */
  private readonly modelOf = new Int32Array(IMAGE_POOL);
  private readonly fitted = new Uint8Array(IMAGE_POOL);
  /** Ally slot shown by each figure, or -1; and the last attack tick the figure has punched for. */
  private readonly owner = new Int32Array(IMAGE_POOL).fill(-1);
  private readonly punched = new Int32Array(IMAGE_POOL).fill(-1);
  private readonly shown = new Uint8Array(IMAGE_POOL);
  private readonly opacity = new Float32Array(IMAGE_POOL).fill(-1);
  private readonly spawn = new Int32Array(IMAGE_POOL).fill(-1);
  private lastRun: Run | null = null;

  constructor(capacity: number) {
    for (const id of LOOK_IDS) {
      const look = new SummonMeshes(id, capacity);
      this.looks.set(id, look);
      this.summons.add(...look.meshes);
    }
    const material = new MeshBasicNodeMaterial({ color: 0xffffff });
    material.transparent = true;
    material.opacity = 0.75;
    material.depthWrite = false;
    this.ring = new InstancedMesh(new RingGeometry(0.78, 1, 32).rotateX(-Math.PI / 2), material, capacity);
    this.ring.setColorAt(0, material.color);
    this.ring.instanceMatrix.setUsage(DynamicDrawUsage);
    this.ring.instanceColor!.setUsage(DynamicDrawUsage);
    this.ring.frustumCulled = false;
    this.ring.count = 0;
    this.summons.add(this.ring);
    for (let i = 0; i < IMAGE_POOL; i++) this.holders.push(new Group());
  }

  /** One hero's model for every copy (a solo run). */
  setModel(gltf: GLTF): void {
    this.setModels([gltf]);
  }

  /**
   * The heroes' models in player order: every copy's figure is replaced with one of the first player's model (the old
   * ones free their materials and mixers); a copy of another player's hero swaps to its owner's model when it appears.
   */
  setModels(gltfs: readonly GLTF[]): void {
    for (const figure of this.figures) figure.dispose();
    this.models = [...gltfs];
    this.figures = this.holders.map((holder) => this.makeFigure(holder, gltfs[0]!));
    this.modelOf.fill(0);
    this.fitted.fill(0);
    this.lastRun = null;
  }

  private makeFigure(holder: Group, gltf: GLTF): Figure {
    const figure = new Figure(gltf);
    figure.object.visible = false;
    figure.setOpacity(COPY_OPACITY);
    holder.add(figure.object);
    return figure;
  }

  /** The things to add to the scene. */
  get objects(): readonly Group[] {
    return [this.summons, ...this.holders];
  }

  update(run: Run, alpha: number, dt: number): void {
    const { allies } = run;
    if (run !== this.lastRun) this.start(run);
    const nowTick = run.tick + alpha;
    this.shown.fill(0);

    const seconds = nowTick / TICKS_PER_SECOND;
    for (let slot = 0; slot < allies.capacity; slot++) {
      if (allies.alive[slot] === 0) continue;
      const x = (allies.prevX[slot]! + (allies.x[slot]! - allies.prevX[slot]!) * alpha) * SCENE_SCALE;
      const z = -(allies.prevY[slot]! + (allies.y[slot]! - allies.prevY[slot]!) * alpha) * SCENE_SCALE;
      const kind = allies.kind[slot];
      if (kind === AllyKind.Image) {
        this.drawImage(run, slot, x, z, nowTick);
        continue;
      }
      const owner = allies.owner[slot]!;
      // looked up each frame: a shared spell (Sentry Ward) is learned in the middle of a run
      const look = this.looks.get(summonLook(run.players[owner]?.abilities[allies.ability[slot]!]?.def.id))!;
      const since = (nowTick - allies.lastAttackTick[slot]!) / TICKS_PER_SECOND;
      const struck = allies.lastAttackTick[slot]! >= 0 && since >= 0 && since < STRETCH_SECONDS;
      const appear = Math.max(0, Math.min(1, (nowTick - allies.spawnTick[slot]!) / TICKS_PER_SECOND / FADE_IN));
      let lift = 0;
      if (kind === AllyKind.Pet && allies.moving[slot] !== 0) lift = Math.abs(Math.sin((seconds + slot * 0.13) * PET_BOB_RATE)) * PET_BOB;
      if (look === this.looks.get("wisp")) lift = Math.sin(seconds * 2 + slot) * WISP_DRIFT;
      look.write(x, z, allies.facingX[slot]!, allies.facingY[slot]!, lift, struck ? STRETCH : 1, appear * LOOK_SCALE);
      this.writeRing(x, z, owner);
    }
    for (const look of this.looks.values()) look.finish();
    this.ring.count = this.ringCount;
    this.ringCount = 0;
    this.ring.instanceMatrix.needsUpdate = true;
    this.ring.instanceColor!.needsUpdate = true;

    for (let i = 0; i < IMAGE_POOL; i++) {
      const figure = this.figures[i];
      if (!figure) break;
      if (this.shown[i] === 0) {
        figure.object.visible = false;
        this.owner[i] = -1;
        continue;
      }
      figure.update(dt);
    }
  }

  dispose(): void {
    for (const look of this.looks.values()) look.dispose();
    this.ring.removeFromParent();
    this.ring.geometry.dispose();
    (this.ring.material as MeshBasicNodeMaterial).dispose();
    this.ring.dispose();
    this.summons.removeFromParent();
    for (const figure of this.figures) figure.dispose();
    for (const holder of this.holders) holder.removeFromParent();
  }

  /** A new run: every copy hides and takes the new hero's colour; the owners' ring colours. */
  private start(run: Run): void {
    this.lastRun = run;
    this.ownerColors = run.players.map((player) => rgb(heroAccent(player.hero.def.id)));
    const color = heroBodyColor(run.hero.def.id);
    this.owner.fill(-1);
    this.punched.fill(-1);
    this.opacity.fill(-1);
    for (const figure of this.figures) {
      figure.setTint(color);
      figure.reset();
      figure.object.visible = false;
    }
  }

  /** The owner's ring under a ward or pet. */
  private writeRing(x: number, z: number, owner: number): void {
    const i = this.ringCount++;
    const m = this.ring.instanceMatrix.array as Float32Array;
    const o = i * 16;
    m.fill(0, o, o + 16);
    m[o] = OWNER_RING_RADIUS;
    m[o + 5] = 1;
    m[o + 10] = OWNER_RING_RADIUS;
    m[o + 12] = x;
    m[o + 13] = OWNER_RING_LIFT;
    m[o + 14] = z;
    m[o + 15] = 1;
    const color = this.ownerColors[owner] ?? this.ownerColors[0];
    const c = this.ring.instanceColor!.array as Float32Array;
    c[i * 3] = color?.[0] ?? 1;
    c[i * 3 + 1] = color?.[1] ?? 1;
    c[i * 3 + 2] = color?.[2] ?? 1;
  }

  private drawImage(run: Run, slot: number, x: number, z: number, nowTick: number): void {
    const { allies } = run;
    if (this.figures.length === 0) return;
    let i = -1;
    let free = -1;
    for (let f = 0; f < IMAGE_POOL; f++) {
      if (this.owner[f] === slot && this.spawn[f] === allies.spawnTick[slot]) {
        i = f;
        break;
      }
      if (free < 0 && this.owner[f] === -1) free = f;
    }
    if (i < 0) {
      if (free < 0) return;
      i = free;
      this.owner[i] = slot;
      this.spawn[i] = allies.spawnTick[slot]!;
      this.punched[i] = allies.lastAttackTick[slot]!;
      // co-op: a copy takes its owner's model (a new figure only when the copy appears) and colour
      const p = run.players[allies.owner[slot]!] !== undefined ? allies.owner[slot]! : 0;
      const model = this.models[p];
      if (model !== undefined && this.modelOf[i] !== p) {
        this.figures[i]!.dispose();
        this.figures[i] = this.makeFigure(this.holders[i]!, model);
        this.modelOf[i] = p;
        this.fitted[i] = 0;
      }
      const owner = run.players[p]?.hero ?? run.hero;
      if (this.fitted[i] === 0) {
        this.figures[i]!.fit(2 * owner.stats.collision * BODY_FACTOR * SCENE_SCALE);
        this.fitted[i] = 1;
      }
      this.figures[i]!.reset();
      this.figures[i]!.setTint(heroBodyColor(owner.def.id));
      this.figures[i]!.setOpacity(COPY_OPACITY);
      this.opacity[i] = -1;
    }
    this.shown[i] = 1;
    const figure = this.figures[i]!;
    figure.object.visible = true;
    figure.setMoving(allies.moving[slot] !== 0);
    figure.setPose(x, z, allies.facingX[slot]!, allies.facingY[slot]!);
    if (allies.lastAttackTick[slot] !== this.punched[i]) {
      this.punched[i] = allies.lastAttackTick[slot]!;
      figure.punch();
    }
    const appear = (nowTick - allies.spawnTick[slot]!) / TICKS_PER_SECOND / FADE_IN;
    const vanish = (allies.expiresTick[slot]! - nowTick) / TICKS_PER_SECOND / FADE_OUT;
    const k = Math.max(0, Math.min(1, appear, vanish));
    const opacity = COPY_OPACITY * k;
    if (opacity !== this.opacity[i]) {
      this.opacity[i] = opacity;
      figure.setOpacity(opacity);
    }
  }
}

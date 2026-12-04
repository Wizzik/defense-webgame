import {
  ConeGeometry, Group, type Material, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, RingGeometry, Shape,
  ShapeGeometry, SphereGeometry,
} from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { BuildJob, repairPrice, type Run, siteReach, siteX, siteY, TowerKind, upgradePrice } from "../../sim";
import type { RunView } from "../game/session";
import { placed, size } from "./castle";
import { SCENE_SCALE } from "./coords";

/** The kit's towers for the three kinds (assets/models/env: tower, tower-b, tower-catapult). */
export interface TowerModels {
  frost: GLTF;
  lightning: GLTF;
  ballista: GLTF;
}

/**
 * A tower stands this high (sim units): well over the ring wall (120) and its gate posts (175), so it reads as a tower
 * (Petr 2026-12-04). Frost and Lightning carry their crystal or orb on top; a shot starts at TOWER_TOP (scene units).
 */
const TOWER_HEIGHT = 300;
const CROWN = 60;
export const TOWER_TOP = ((TOWER_HEIGHT + CROWN * 0.6) * SCENE_SCALE);
/** Within this distance (sim units) of the local hero a tower fades to FADED_OPACITY, so it never hides the fight. */
const FADE_DISTANCE = 420;
const FADED_OPACITY = 0.3;
/** Opacity change per second while it fades in or out. */
const FADE_SPEED = 4;

/** Ring colours: a site with nothing to do, one that needs work (a damaged barricade, a free spot), a job running. */
const IDLE_COLOR = 0x6f7b8c;
const NEEDS_COLOR = 0xe8c860;
const WORK_COLOR = 0x7fe08a;
/** The progress arc is drawn as this many segments. */
const SEGMENTS = 24;
/** Tower colours per kind (Frost, Lightning, Ballista): their crowns and range rings. */
const FROST_COLOR = 0x9fe4ff;
const LIGHTNING_COLOR = 0xb9a4ff;
const BALLISTA_COLOR = 0x8a6a4a;

/**
 * The building sites of the ring wall (crisis step 4, sim/build.ts): a flat ring at each site (grey idle, gold when it
 * needs work, green while a job runs) with the job's progress as an arc, and the tower of each spot (a kit tower per
 * kind with a glowing crown, fading when the local hero comes near), growing while it is built, and a faint ring at a built tower's range. Procedural, no model. `update` does not allocate.
 */
export class BuildView implements RunView {
  readonly object = new Group();
  private readonly rings: Mesh[] = [];
  private readonly ringMaterials: MeshBasicNodeMaterial[] = [];
  private readonly arcs: Mesh[][] = [];
  /** Per gate: the three tower models (Frost, Lightning, Ballista). */
  private readonly towers: Group[][] = [];
  /** Per gate: the materials of its tower models (own copies, so each tower fades alone) and its opacity now. */
  private readonly towerMaterials: Material[][] = [];
  private readonly opacity: number[] = [];
  /** Per gate: the range ring of each kind, shown around a built tower. */
  private readonly ranges: Mesh[][] = [];
  private readonly rangeMaterials: MeshBasicNodeMaterial[] = [];
  private readonly arcMaterial = new MeshBasicNodeMaterial({ color: WORK_COLOR, transparent: true, opacity: 0.9 });
  private readonly frost = new MeshStandardNodeMaterial({ color: FROST_COLOR, emissive: FROST_COLOR, emissiveIntensity: 0.35, roughness: 0.3 });
  private readonly lightning = new MeshStandardNodeMaterial({ color: LIGHTNING_COLOR, emissive: LIGHTNING_COLOR, emissiveIntensity: 0.45, roughness: 0.3 });
  private readonly geometries: { dispose(): void }[] = [];
  private builtFor: Run | null = null;

  /** `local` is the player this window steers (his hero fades the towers near him). */
  constructor(private readonly models: TowerModels, private readonly local: () => number = () => 0) {}

  update(run: Run, _alpha: number, dt: number): void {
    if (this.builtFor !== run) this.build(run);
    const b = run.build;
    const hero = (run.players[this.local()] ?? run.players[0]!).hero;
    for (let g = 0; g < b.spots; g++) {
      const dx = hero.x - b.spotX[g]!;
      const dy = hero.y - b.spotY[g]!;
      const goal = dx * dx + dy * dy < FADE_DISTANCE * FADE_DISTANCE ? FADED_OPACITY : 1;
      const now = this.opacity[g]!;
      if (now === goal) continue;
      const step = FADE_SPEED * dt;
      const next = now < goal ? Math.min(goal, now + step) : Math.max(goal, now - step);
      this.opacity[g] = next;
      for (const material of this.towerMaterials[g]!) {
        material.opacity = next;
        material.depthWrite = next >= 1;
      }
    }
    for (let s = 0; s < b.sites; s++) {
      const job = b.job[s]!;
      const tower = s >= b.gates;
      const g = tower ? s - b.gates : s;
      let color = IDLE_COLOR;
      if (job !== BuildJob.None) color = WORK_COLOR;
      else if (tower ? b.tower[g] === TowerKind.None || upgradePrice(run, g) > 0 : repairPrice(run, g) > 0) color = NEEDS_COLOR;
      const material = this.ringMaterials[s]!;
      if (material.color.getHex() !== color) material.color.setHex(color);
      // a built tower's ring fades out of the way once nothing is left to upgrade (crisis step 8)
      this.rings[s]!.visible = !(tower && b.tower[g] !== TowerKind.None && upgradePrice(run, g) === 0 && job === BuildJob.None);
      const shown = job === BuildJob.None ? 0 : Math.floor(b.progress[s]! * SEGMENTS);
      const arcs = this.arcs[s]!;
      for (let k = 0; k < SEGMENTS; k++) arcs[k]!.visible = k < shown;
      if (!tower) continue;
      const models = this.towers[g]!;
      const kind = b.tower[g] !== TowerKind.None ? b.tower[g]! : job !== BuildJob.None ? job : 0;
      const grow = b.tower[g] !== TowerKind.None ? 1 : 0.25 + 0.75 * b.progress[s]!;
      const ranges = this.ranges[g]!;
      for (let k = 0; k < 3; k++) {
        const model = models[k]!;
        model.visible = kind === k + 1;
        if (model.visible) model.scale.setScalar(grow);
        ranges[k]!.visible = b.tower[g] === k + 1;
      }
    }
  }

  /** The rings, arcs and tower models of this run's sites (allocates; once a run). */
  private build(run: Run): void {
    this.builtFor = run;
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    for (const m of this.ringMaterials) m.dispose();
    this.rings.length = 0;
    this.ringMaterials.length = 0;
    this.arcs.length = 0;
    this.towers.length = 0;
    for (const list of this.towerMaterials) for (const m of list) m.dispose();
    this.towerMaterials.length = 0;
    this.opacity.length = 0;
    this.ranges.length = 0;
    for (const m of this.rangeMaterials) m.dispose();
    this.rangeMaterials.length = 0;
    const b = run.build;
    const { towers } = run.data.rules.build;
    const kinds = [
      { range: towers.frost.range, color: FROST_COLOR },
      { range: towers.lightning.range, color: LIGHTNING_COLOR },
      { range: towers.ballista.range, color: BALLISTA_COLOR },
    ];
    for (const kind of kinds) {
      this.rangeMaterials.push(new MeshBasicNodeMaterial({ color: kind.color, transparent: true, opacity: 0.28, depthWrite: false }));
    }
    for (let s = 0; s < b.sites; s++) {
      const r = siteReach(run, s) * SCENE_SCALE;
      const x = siteX(run, s) * SCENE_SCALE;
      const z = -siteY(run, s) * SCENE_SCALE;
      // a barricade's site runs along its palisade across the gate (crisis step 8b): a stadium; a tower spot's a ring
      const barricade = s < b.gates;
      const ringGeometry = barricade
        ? stadium(run.walls.halfLength * SCENE_SCALE, r, 0.12)
        : new RingGeometry(r - 0.12, r, 48).rotateX(-Math.PI / 2);
      this.geometries.push(ringGeometry);
      const material = new MeshBasicNodeMaterial({ color: IDLE_COLOR, transparent: true, opacity: 0.55 });
      this.ringMaterials.push(material);
      const ring = new Mesh(ringGeometry, material);
      ring.position.set(x, 0.05, z);
      // along the palisade: the scene's x axis turned to the sim direction from end a to end b
      const turn = barricade ? Math.atan2(run.walls.by[s]! - run.walls.ay[s]!, run.walls.bx[s]! - run.walls.ax[s]!) : 0;
      ring.rotation.y = turn;
      this.object.add(ring);
      this.rings.push(ring);
      const arcs: Mesh[] = [];
      if (barricade) {
        // the progress as a bar of SEGMENTS pieces along the palisade's inner side, from end a to end b
        const length = run.walls.halfLength * 2 * SCENE_SCALE;
        const piece = new PlaneGeometry((length / SEGMENTS) * 0.85, 0.3).rotateX(-Math.PI / 2);
        this.geometries.push(piece);
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        for (let k = 0; k < SEGMENTS; k++) {
          const along = -length / 2 + (length * (k + 0.5)) / SEGMENTS;
          const side = r + 0.25;
          const arc = new Mesh(piece, this.arcMaterial);
          // local (along, 0, side) turned by `turn` about y
          arc.position.set(x + along * cos + side * sin, 0.06, z - along * sin + side * cos);
          arc.rotation.y = turn;
          arc.visible = false;
          this.object.add(arc);
          arcs.push(arc);
        }
        this.arcs.push(arcs);
        continue;
      }
      const step = (Math.PI * 2) / SEGMENTS;
      for (let k = 0; k < SEGMENTS; k++) {
        // clockwise from the top (north), as a clock
        const geometry = new RingGeometry(r + 0.05, r + 0.35, 2, 1, Math.PI / 2 - (k + 1) * step + 0.02, step - 0.04).rotateX(-Math.PI / 2);
        this.geometries.push(geometry);
        const arc = new Mesh(geometry, this.arcMaterial);
        arc.position.set(x, 0.06, z);
        arc.visible = false;
        this.object.add(arc);
        arcs.push(arc);
      }
      this.arcs.push(arcs);
    }
    for (let g = 0; g < b.spots; g++) {
      const materials: Material[] = [];
      const models = [
        this.tower(this.models.frost, this.frost, "cone", materials),
        this.tower(this.models.lightning, this.lightning, "orb", materials),
        this.tower(this.models.ballista, null, "none", materials),
      ];
      this.towerMaterials.push(materials);
      this.opacity.push(1);
      for (const model of models) {
        model.position.set(b.spotX[g]! * SCENE_SCALE, 0, -b.spotY[g]! * SCENE_SCALE);
        model.visible = false;
        this.object.add(model);
      }
      this.towers.push(models);
      // a faint ring at the edge of each kind's reach, so a player sees what a built tower covers
      const ranges: Mesh[] = [];
      for (let k = 0; k < kinds.length; k++) {
        const r = kinds[k]!.range * SCENE_SCALE;
        const geometry = new RingGeometry(r - 0.1, r, 72).rotateX(-Math.PI / 2);
        this.geometries.push(geometry);
        const ring = new Mesh(geometry, this.rangeMaterials[k]!);
        ring.position.set(b.spotX[g]! * SCENE_SCALE, 0.04, -b.spotY[g]! * SCENE_SCALE);
        ring.visible = false;
        this.object.add(ring);
        ranges.push(ring);
      }
      this.ranges.push(ranges);
    }
  }

  /**
   * A kit tower scaled to TOWER_HEIGHT with its own copies of the materials (collected in `materials`, transparent
   * so it can fade) and, for Frost and Lightning, a glowing crown on top.
   */
  private tower(gltf: GLTF, crownMaterial: MeshStandardNodeMaterial | null, crown: "cone" | "orb" | "none", materials: Material[]): Group {
    const { object } = placed(gltf, (TOWER_HEIGHT * SCENE_SCALE) / size(gltf).y);
    object.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const material = (node.material as Material).clone();
      material.transparent = true;
      node.material = material;
      materials.push(material);
    });
    const top = TOWER_HEIGHT * SCENE_SCALE;
    if (crownMaterial && crown !== "none") {
      const height = CROWN * SCENE_SCALE;
      const geometry = crown === "cone" ? new ConeGeometry(height * 0.35, height, 6) : new SphereGeometry(height * 0.4, 14, 10);
      this.geometries.push(geometry);
      const mesh = new Mesh(geometry, crownMaterial);
      mesh.position.y = top + height * (crown === "cone" ? 0.5 : 0.4);
      object.add(mesh);
    }
    return object;
  }

  dispose(): void {
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    for (const m of this.ringMaterials) m.dispose();
    for (const m of this.rangeMaterials) m.dispose();
    for (const list of this.towerMaterials) for (const m of list) m.dispose();
    this.arcMaterial.dispose();
    this.frost.dispose();
    this.lightning.dispose();
  }
}

/**
 * A flat stadium outline (crisis step 8b): two straight sides `half` long either side of the centre along x and two
 * half circles of `radius`, `thickness` wide, lying on the floor.
 */
function stadium(half: number, radius: number, thickness: number): ShapeGeometry {
  const outline = (r: number): Shape => {
    const shape = new Shape();
    shape.moveTo(-half, -r);
    shape.lineTo(half, -r);
    shape.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-half, r);
    shape.absarc(-half, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
    return shape;
  };
  const shape = outline(radius);
  shape.holes.push(outline(radius - thickness));
  return new ShapeGeometry(shape, 24).rotateX(-Math.PI / 2);
}

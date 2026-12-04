import {
  BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial,
  RingGeometry, SphereGeometry,
} from "three/webgpu";
import { BuildJob, repairPrice, type Run, siteReach, siteX, siteY, TowerKind } from "../../sim";
import type { RunView } from "../game/session";
import { SCENE_SCALE } from "./coords";

/** Ring colours: a site with nothing to do, one that needs work (a damaged barricade, a free spot), a job running. */
const IDLE_COLOR = 0x6f7b8c;
const NEEDS_COLOR = 0xe8c860;
const WORK_COLOR = 0x7fe08a;
/** The progress arc is drawn as this many segments. */
const SEGMENTS = 24;
/** Tower colours per kind (Frost, Lightning, Ballista) and the shared stone base. */
const BASE_COLOR = 0x8a93a3;
const FROST_COLOR = 0x9fe4ff;
const LIGHTNING_COLOR = 0xb9a4ff;
const BALLISTA_COLOR = 0x8a6a4a;

/**
 * The building sites of the ring wall (crisis step 4, sim/build.ts): a flat ring at each site (grey idle, gold when it
 * needs work, green while a job runs) with the job's progress as an arc, and the tower of each spot (simple shapes per
 * kind), growing while it is built, and a faint ring at a built tower's range. Procedural, no model. `update` does not allocate.
 */
export class BuildView implements RunView {
  readonly object = new Group();
  private readonly rings: Mesh[] = [];
  private readonly ringMaterials: MeshBasicNodeMaterial[] = [];
  private readonly arcs: Mesh[][] = [];
  /** Per gate: the three tower models (Frost, Lightning, Ballista). */
  private readonly towers: Group[][] = [];
  /** Per gate: the range ring of each kind, shown around a built tower. */
  private readonly ranges: Mesh[][] = [];
  private readonly rangeMaterials: MeshBasicNodeMaterial[] = [];
  private readonly arcMaterial = new MeshBasicNodeMaterial({ color: WORK_COLOR, transparent: true, opacity: 0.9 });
  private readonly base = new MeshStandardNodeMaterial({ color: BASE_COLOR, roughness: 0.85 });
  private readonly frost = new MeshStandardNodeMaterial({ color: FROST_COLOR, emissive: FROST_COLOR, emissiveIntensity: 0.35, roughness: 0.3 });
  private readonly lightning = new MeshStandardNodeMaterial({ color: LIGHTNING_COLOR, emissive: LIGHTNING_COLOR, emissiveIntensity: 0.45, roughness: 0.3 });
  private readonly wood = new MeshStandardNodeMaterial({ color: BALLISTA_COLOR, roughness: 0.8 });
  private readonly geometries: { dispose(): void }[] = [];
  private builtFor: Run | null = null;

  update(run: Run, _alpha: number, _dt: number): void {
    if (this.builtFor !== run) this.build(run);
    const b = run.build;
    for (let s = 0; s < b.sites; s++) {
      const job = b.job[s]!;
      const tower = s >= b.gates;
      const g = tower ? s - b.gates : s;
      let color = IDLE_COLOR;
      if (job !== BuildJob.None) color = WORK_COLOR;
      else if (tower ? b.tower[g] === TowerKind.None : repairPrice(run, g) > 0) color = NEEDS_COLOR;
      const material = this.ringMaterials[s]!;
      if (material.color.getHex() !== color) material.color.setHex(color);
      // a built tower's ring fades out of the way
      this.rings[s]!.visible = !(tower && b.tower[g] !== TowerKind.None);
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
      const ringGeometry = new RingGeometry(r - 0.12, r, 48).rotateX(-Math.PI / 2);
      this.geometries.push(ringGeometry);
      const material = new MeshBasicNodeMaterial({ color: IDLE_COLOR, transparent: true, opacity: 0.55 });
      this.ringMaterials.push(material);
      const ring = new Mesh(ringGeometry, material);
      ring.position.set(x, 0.05, z);
      this.object.add(ring);
      this.rings.push(ring);
      const arcs: Mesh[] = [];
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
    for (let g = 0; g < b.gates; g++) {
      const models = [this.frostTower(), this.lightningTower(), this.ballista()];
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

  private mesh(geometry: BoxGeometry | ConeGeometry | CylinderGeometry | SphereGeometry, material: MeshStandardNodeMaterial, y: number): Mesh {
    this.geometries.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = true;
    return mesh;
  }

  /** A stone drum with an ice spike. */
  private frostTower(): Group {
    const group = new Group();
    group.add(this.mesh(new CylinderGeometry(0.7, 0.85, 1.6, 10), this.base, 0.8));
    group.add(this.mesh(new ConeGeometry(0.5, 1.8, 6), this.frost, 2.5));
    return group;
  }

  /** A slim column with a glowing orb. */
  private lightningTower(): Group {
    const group = new Group();
    group.add(this.mesh(new CylinderGeometry(0.35, 0.6, 2.6, 8), this.base, 1.3));
    group.add(this.mesh(new SphereGeometry(0.5, 12, 8), this.lightning, 3));
    return group;
  }

  /** A low stone block with a wooden bow and bolt. */
  private ballista(): Group {
    const group = new Group();
    group.add(this.mesh(new BoxGeometry(1.4, 0.9, 1.4), this.base, 0.45));
    group.add(this.mesh(new BoxGeometry(2.2, 0.18, 0.25), this.wood, 1.2));
    group.add(this.mesh(new BoxGeometry(0.18, 0.18, 1.8), this.wood, 1.35));
    return group;
  }

  dispose(): void {
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    for (const m of this.ringMaterials) m.dispose();
    for (const m of this.rangeMaterials) m.dispose();
    this.arcMaterial.dispose();
    this.base.dispose();
    this.frost.dispose();
    this.lightning.dispose();
    this.wood.dispose();
  }
}

import { BoxGeometry, Group, Mesh, MeshBasicNodeMaterial, type Object3D } from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { Action, golemCracked, type Run } from "../../sim";
import type { RunView } from "../game/session";
import { placed, size } from "./castle";
import { MODEL_HEIGHT_FACTOR, SCENE_SCALE } from "./coords";
import { GOLEM_LOOK } from "./enemy-crowd";

/** The kit's rocks the golem is built of. */
export interface GolemModels {
  torso: GLTF;
  head: GLTF;
  arm: GLTF;
  leg: GLTF;
}

const EYE_COLOR = 0xff8a2a;
const CRACK_COLOR = 0x7fe6ff;

/**
 * The golem (Petr 2026-12-05: "golemovi udělej nový visual"): a walking pile of the kit's rocks instead of the
 * faction's elite (client/render/enemy-crowd.ts skips it): legs and arms swing as it walks, the arms slam when it hits,
 * the eyes and the rune core glow orange, cyan while it is cracked. Built once; `update` does not allocate.
 */
export class GolemView implements RunView {
  readonly object = new Group();
  private readonly body = new Group();
  private readonly legs: Group[] = [];
  private readonly arms: Group[] = [];
  private readonly torso = new Group();
  private readonly glow = new MeshBasicNodeMaterial({ color: EYE_COLOR });
  private readonly geometries: { dispose(): void }[] = [];
  /** The body's height at scale 1 (sim units are applied in update). */
  private readonly height = 1;
  private walk = 0;
  private lastX = 0;
  private lastY = 0;
  private now = 0;

  constructor(models: GolemModels) {
    const h = this.height;
    // a rock of the kit is wider than tall: its largest side fits the part
    const part = (gltf: GLTF, tall: number): Object3D => {
      const box = size(gltf);
      return placed(gltf, tall / Math.max(box.x, box.y, box.z)).object;
    };
    for (const side of [-1, 1]) {
      const leg = new Group();
      const rock = part(models.leg, 0.36 * h);
      rock.position.y = -0.36 * h;
      leg.add(rock);
      leg.position.set(side * 0.16 * h, 0.36 * h, 0);
      this.legs.push(leg);
      this.body.add(leg);
    }
    const chest = part(models.torso, 0.42 * h);
    chest.scale.x *= 1.25;
    this.torso.add(chest);
    const head = part(models.head, 0.18 * h);
    head.position.y = 0.42 * h;
    this.torso.add(head);
    const eye = new BoxGeometry(0.045 * h, 0.03 * h, 0.02 * h);
    const core = new BoxGeometry(0.09 * h, 0.09 * h, 0.02 * h);
    this.geometries.push(eye, core);
    for (const side of [-1, 1]) {
      const e = new Mesh(eye, this.glow);
      e.position.set(side * 0.045 * h, 0.51 * h, 0.1 * h);
      this.torso.add(e);
    }
    const rune = new Mesh(core, this.glow);
    rune.position.set(0, 0.24 * h, 0.17 * h);
    rune.rotation.z = Math.PI / 4;
    this.torso.add(rune);
    this.torso.position.y = 0.34 * h;
    this.body.add(this.torso);
    for (const side of [-1, 1]) {
      const arm = new Group();
      const rock = part(models.arm, 0.4 * h);
      rock.position.y = -0.4 * h;
      arm.add(rock);
      arm.position.set(side * 0.34 * h, 0.72 * h, 0);
      this.arms.push(arm);
      this.body.add(arm);
    }
    this.object.add(this.body);
    this.object.visible = false;
  }

  update(run: Run, alpha: number, dt: number): void {
    this.now += dt;
    const c = run.crises;
    const slot = c.golemSlot;
    const e = run.enemies;
    const shown = slot >= 0 && e.alive[slot] === 1;
    this.object.visible = shown;
    if (!shown) return;
    const s = SCENE_SCALE;
    const x = e.prevX[slot]! + (e.x[slot]! - e.prevX[slot]!) * alpha;
    const y = e.prevY[slot]! + (e.y[slot]! - e.prevY[slot]!) * alpha;
    const tall = MODEL_HEIGHT_FACTOR * 2 * run.data.enemies[e.type[slot]!]!.collision * GOLEM_LOOK * s;
    this.object.position.set(x * s, 0, -y * s);
    this.object.scale.setScalar(tall / this.height);
    this.object.rotation.y = Math.atan2(e.facingX[slot]!, -e.facingY[slot]!);
    const moved = Math.abs(x - this.lastX) + Math.abs(y - this.lastY) > 0.01;
    this.lastX = x;
    this.lastY = y;
    if (moved) this.walk += dt * 4;
    const swing = moved ? Math.sin(this.walk) * 0.45 : 0;
    this.legs[0]!.rotation.x = swing;
    this.legs[1]!.rotation.x = -swing;
    const hitting = e.action[slot] === Action.Attack;
    // the slam: both arms up and down together
    const slam = hitting ? -1.2 + Math.cos(this.now * 5) * 1.0 : 0;
    this.arms[0]!.rotation.x = hitting ? slam : -swing * 0.8;
    this.arms[1]!.rotation.x = hitting ? slam : swing * 0.8;
    this.torso.position.y = 0.34 * this.height + (moved ? Math.abs(Math.sin(this.walk)) * 0.02 * this.height : 0);
    const cracked = golemCracked(run);
    this.glow.color.setHex(cracked ? CRACK_COLOR : EYE_COLOR);
    this.glow.color.multiplyScalar(cracked ? 1 + 0.4 * Math.sin(this.now * 10) : 1);
  }

  dispose(): void {
    this.object.clear();
    this.glow.dispose();
    for (const g of this.geometries) g.dispose();
  }
}

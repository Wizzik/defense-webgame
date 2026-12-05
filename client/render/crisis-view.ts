import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RingGeometry,
} from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  EventKind, OBELISK_STONES, REFUGEE_SLOTS, RefugeeState, ritualSecondsLeft, type Run, SABOTEUR_SLOTS, THIEF_SLOTS,
  TICKS_PER_SECOND,
} from "../../sim";
import type { RunView } from "../game/session";
import { placed, size } from "./castle";
import { SCENE_SCALE } from "./coords";

/** The caravan's load from the kit (assets/models/env). */
export interface CaravanModels {
  crate: GLTF;
  barrel: GLTF;
  sack: GLTF;
  lumber: GLTF;
}

const WOOD_COLOR = 0x8a6a4a;
const WHEEL_COLOR = 0x3d3328;
const ESCORT_COLOR = 0x7fe08a;
const ALONE_COLOR = 0xe8c860;
const RAM_COLOR = 0xff5a4f;
const WARN_COLOR = 0xffb14a;
/** Crisis step 7: saboteurs' marks, the portal and the ritual circle. */
const SABOTEUR_COLOR = 0xff8a3a;
const PORTAL_COLOR = 0xb36bff;
const RITUAL_COLOR = 0x7dff9a;
const PORTAL_RADIUS = 160;
/** Crisis step 7: a ring under an elite with an affix or a boss with a modifier, by Affix 1-7. */
const AFFIX_COLORS = [0, 0x7fe0ff, 0xb0b8c8, 0xd0304a, 0xff9a2a, 0xff3a2a, 0x6fb4ff, 0xb36bff];
const AFFIX_POOL = 24;
/** Crisis step 7b: an obelisk's rune stone (a block, a ring, a fill ring growing to the full one). */
const STONE_COLOR = 0x9fb8ff;
const STONE_LIT_COLOR = 0xffe27a;
const STONE_RING = 120;
/** Crisis step 7c: refugees (a small figure and a ring), the nest's ring, a mark under each thief. */
const REFUGEE_COLOR = 0xf2efe6;
const NEST_COLOR = 0x8a5a2a;
const THIEF_COLOR = 0xffd23a;
const NEST_RADIUS = 180;
const RITUAL_RADIUS = 220;
/** Ping colours by PingKind 1-6: Danger, Defend, Assist, On my way, Retreat, Repair. */
const PING_COLORS = [0xff5a4f, 0x6fb4ff, 0xffd27a, 0x7fe08a, 0xc490ff, 0x9fe4ff];
/** How long a ping's marker stays, seconds; markers in the pool. */
const PING_SECONDS = 4;
const PING_POOL = 8;
/** The cart's size in sim units (its length runs along the way to the gate). */
const CART_LENGTH = 150;
const CART_WIDTH = 90;
const WHEEL_RADIUS = 26;
/** The ram's log, sim units. */
const LOG_LENGTH = 150;
const LOG_RADIUS = 16;

/**
 * The crises on the field (crisis step 5, sim/crises.ts): the caravan (a cart with the kit's crates, barrel, sack
 * and lumber) with a ring at the escort range (gold alone, green escorted) and an hp arc; a log and a red ring on the
 * ram; a pulsing ring at a warned gate; and every player's ping as a coloured ring and beam that fade. Built once a
 * run; `update` does not allocate.
 */
export class CrisisView implements RunView {
  readonly object = new Group();
  private readonly cart = new Group();
  private readonly escortRing: Mesh;
  private readonly escortMaterial = new MeshBasicNodeMaterial({ color: ALONE_COLOR, transparent: true, opacity: 0.45, depthWrite: false });
  private readonly hpRing: Mesh;
  private readonly hpMaterial = new MeshBasicNodeMaterial({ color: ESCORT_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
  private readonly ram = new Group();
  private readonly warn: Mesh;
  private readonly warnMaterial = new MeshBasicNodeMaterial({ color: WARN_COLOR, transparent: true, opacity: 0.6, depthWrite: false });
  private warnUntil = -1;
  private readonly saboteurs: Mesh[] = [];
  private readonly portal = new Group();
  private readonly ritual = new Group();
  private readonly ritualTimer: Mesh;
  private ritualSeconds = 1;
  private readonly stones: Group[] = [];
  private readonly stoneFills: Mesh[] = [];
  private readonly stoneMaterials: MeshBasicNodeMaterial[] = [];
  private readonly refugees: Group[] = [];
  private readonly nest: Mesh;
  private readonly thieves: Mesh[] = [];
  private readonly affixRings: Mesh[] = [];
  private readonly affixMaterials: MeshBasicNodeMaterial[] = [];
  private readonly pings: Group[] = [];
  private readonly pingMaterials: MeshBasicNodeMaterial[] = [];
  private readonly pingStart = new Float64Array(PING_POOL).fill(-1e9);
  private nextPing = 0;
  private readonly geometries: { dispose(): void }[] = [];
  private readonly materials: { dispose(): void }[] = [];
  private builtFor: Run | null = null;
  private hpShown = -1;
  private escortRange = 1;
  private now = 0;

  constructor(models: CaravanModels) {
    const wood = new MeshStandardNodeMaterial({ color: WOOD_COLOR, roughness: 0.85 });
    const dark = new MeshStandardNodeMaterial({ color: WHEEL_COLOR, roughness: 0.9 });
    this.materials.push(wood, dark, this.escortMaterial, this.hpMaterial, this.warnMaterial);
    const s = SCENE_SCALE;
    // the cart: a bed on four wheels, its length along local z
    const bed = new BoxGeometry(CART_WIDTH * s, 14 * s, CART_LENGTH * s);
    const wheel = new CylinderGeometry(WHEEL_RADIUS * s, WHEEL_RADIUS * s, 10 * s, 14).rotateZ(Math.PI / 2);
    this.geometries.push(bed, wheel);
    const bedMesh = new Mesh(bed, wood);
    bedMesh.position.y = (WHEEL_RADIUS + 8) * s;
    bedMesh.castShadow = true;
    this.cart.add(bedMesh);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const mesh = new Mesh(wheel, dark);
        mesh.position.set(sx * (CART_WIDTH / 2 + 6) * s, WHEEL_RADIUS * s, sz * CART_LENGTH * 0.32 * s);
        this.cart.add(mesh);
      }
    }
    // the load: each model to a height, set on the bed
    const top = (WHEEL_RADIUS + 15) * s;
    const load: [GLTF, number, number, number][] = [
      [models.crate, 50, -18, -35], [models.barrel, 45, 22, -30], [models.sack, 30, 22, 15], [models.lumber, 30, -15, 35],
    ];
    for (const [gltf, height, x, z] of load) {
      const { object } = placed(gltf, (height * s) / size(gltf).y);
      object.position.set(x * s, top, z * s);
      this.cart.add(object);
    }
    const unit = new RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2);
    const thick = new RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2);
    this.geometries.push(unit, thick);
    this.escortRing = new Mesh(unit, this.escortMaterial);
    this.escortRing.position.y = 0.05;
    this.hpRing = new Mesh(thick, this.hpMaterial);
    this.hpRing.position.y = 0.06;
    this.cart.visible = false;
    this.escortRing.visible = false;
    this.hpRing.visible = false;
    // the ram's log and its ring
    const log = new CylinderGeometry(LOG_RADIUS * s, LOG_RADIUS * 1.2 * s, LOG_LENGTH * s, 10).rotateX(Math.PI / 2);
    this.geometries.push(log);
    const logMesh = new Mesh(log, wood);
    logMesh.position.y = 40 * s;
    logMesh.castShadow = true;
    const ramRingMaterial = new MeshBasicNodeMaterial({ color: RAM_COLOR, transparent: true, opacity: 0.7, depthWrite: false });
    this.materials.push(ramRingMaterial);
    const ramRing = new Mesh(thick, ramRingMaterial);
    ramRing.scale.setScalar(70 * s);
    ramRing.position.y = 0.05;
    this.ram.add(logMesh, ramRing);
    this.ram.visible = false;
    this.warn = new Mesh(thick, this.warnMaterial);
    this.warn.position.y = 0.07;
    this.warn.visible = false;
    // pings: a ring and a thin beam
    const beam = new CylinderGeometry(4 * s, 4 * s, 260 * s, 6);
    this.geometries.push(beam);
    for (let k = 0; k < PING_POOL; k++) {
      const material = new MeshBasicNodeMaterial({ color: PING_COLORS[0], transparent: true, opacity: 0.9, depthWrite: false });
      this.pingMaterials.push(material);
      this.materials.push(material);
      const group = new Group();
      const ring = new Mesh(thick, material);
      ring.scale.setScalar(60 * s);
      ring.position.y = 0.08;
      const pole = new Mesh(beam, material);
      pole.position.y = 130 * s;
      group.add(ring, pole);
      group.visible = false;
      this.pings.push(group);
      this.object.add(group);
    }
    // crisis step 7: a mark under each saboteur, the portal's two rings, the ritual's circle and its shrinking timer
    const sabMaterial = new MeshBasicNodeMaterial({ color: SABOTEUR_COLOR, transparent: true, opacity: 0.8, depthWrite: false });
    const portalMaterial = new MeshBasicNodeMaterial({ color: PORTAL_COLOR, transparent: true, opacity: 0.75, depthWrite: false });
    const ritualMaterial = new MeshBasicNodeMaterial({ color: RITUAL_COLOR, transparent: true, opacity: 0.6, depthWrite: false });
    this.materials.push(sabMaterial, portalMaterial, ritualMaterial);
    for (let k = 0; k < SABOTEUR_SLOTS; k++) {
      const mark = new Mesh(thick, sabMaterial);
      mark.scale.setScalar(45 * s);
      mark.position.y = 0.06;
      mark.visible = false;
      this.saboteurs.push(mark);
      this.object.add(mark);
    }
    for (const r of [1, 0.65]) {
      const ring = new Mesh(thick, portalMaterial);
      ring.scale.setScalar(PORTAL_RADIUS * r * s);
      ring.position.y = 0.06 + r * 0.01;
      this.portal.add(ring);
    }
    this.portal.visible = false;
    const block = new BoxGeometry(70 * s, 220 * s, 70 * s);
    this.geometries.push(block);
    const rock = new MeshStandardNodeMaterial({ color: 0x5a6070, roughness: 0.9 });
    this.materials.push(rock);
    for (let k = 0; k < OBELISK_STONES; k++) {
      const material = new MeshBasicNodeMaterial({ color: STONE_COLOR, transparent: true, opacity: 0.8, depthWrite: false });
      this.stoneMaterials.push(material);
      this.materials.push(material);
      const group = new Group();
      const body = new Mesh(block, rock);
      body.position.y = 110 * s;
      body.castShadow = true;
      const ring = new Mesh(unit, material);
      ring.scale.setScalar(STONE_RING * s);
      ring.position.y = 0.06;
      const fill = new Mesh(thick, material);
      fill.position.y = 0.065;
      this.stoneFills.push(fill);
      group.add(body, ring, fill);
      group.visible = false;
      this.stones.push(group);
      this.object.add(group);
    }
    const villager = new CylinderGeometry(14 * s, 18 * s, 60 * s, 8);
    this.geometries.push(villager);
    const cloth = new MeshStandardNodeMaterial({ color: REFUGEE_COLOR, roughness: 0.9 });
    const refugeeRing = new MeshBasicNodeMaterial({ color: REFUGEE_COLOR, transparent: true, opacity: 0.7, depthWrite: false });
    const nestMaterial = new MeshBasicNodeMaterial({ color: NEST_COLOR, transparent: true, opacity: 0.8, depthWrite: false });
    const thiefMaterial = new MeshBasicNodeMaterial({ color: THIEF_COLOR, transparent: true, opacity: 0.85, depthWrite: false });
    this.materials.push(cloth, refugeeRing, nestMaterial, thiefMaterial);
    for (let k = 0; k < REFUGEE_SLOTS; k++) {
      const group = new Group();
      const body = new Mesh(villager, cloth);
      body.position.y = 30 * s;
      body.castShadow = true;
      const ring = new Mesh(thick, refugeeRing);
      ring.scale.setScalar(32 * s);
      ring.position.y = 0.06;
      group.add(body, ring);
      group.visible = false;
      this.refugees.push(group);
      this.object.add(group);
    }
    this.nest = new Mesh(thick, nestMaterial);
    this.nest.scale.setScalar(NEST_RADIUS * s);
    this.nest.position.y = 0.06;
    this.nest.visible = false;
    this.object.add(this.nest);
    for (let k = 0; k < THIEF_SLOTS; k++) {
      const mark = new Mesh(thick, thiefMaterial);
      mark.scale.setScalar(45 * s);
      mark.position.y = 0.06;
      mark.visible = false;
      this.thieves.push(mark);
      this.object.add(mark);
    }
    for (let k = 0; k < AFFIX_POOL; k++) {
      const material = new MeshBasicNodeMaterial({ color: AFFIX_COLORS[1], transparent: true, opacity: 0.75, depthWrite: false });
      this.affixMaterials.push(material);
      this.materials.push(material);
      const ring = new Mesh(thick, material);
      ring.position.y = 0.055;
      ring.visible = false;
      this.affixRings.push(ring);
      this.object.add(ring);
    }
    const circle = new Mesh(unit, ritualMaterial);
    circle.scale.setScalar(RITUAL_RADIUS * s);
    circle.position.y = 0.06;
    this.ritualTimer = new Mesh(thick, ritualMaterial);
    this.ritualTimer.position.y = 0.07;
    this.ritual.add(circle, this.ritualTimer);
    this.ritual.visible = false;
    this.object.add(this.cart, this.escortRing, this.hpRing, this.ram, this.warn, this.portal, this.ritual);
  }

  onEvents(run: Run): void {
    const { events } = run;
    const now = run.tick / TICKS_PER_SECOND;
    for (let i = 0; i < events.count; i++) {
      const kind = events.kind[i];
      if (kind === EventKind.CrisisWarning) {
        this.warnUntil = now + events.value[i]!;
        this.warn.position.x = events.x[i]! * SCENE_SCALE;
        this.warn.position.z = -events.y[i]! * SCENE_SCALE;
      } else if (kind === EventKind.CrisisStart) {
        this.warnUntil = -1;
      } else if (kind === EventKind.Ping) {
        const k = this.nextPing;
        this.nextPing = (k + 1) % PING_POOL;
        this.pingStart[k] = now;
        this.pingMaterials[k]!.color.setHex(PING_COLORS[(events.a[i]! - 1) % PING_COLORS.length]!);
        this.pings[k]!.position.set(events.x[i]! * SCENE_SCALE, 0, -events.y[i]! * SCENE_SCALE);
      }
    }
  }

  update(run: Run, alpha: number, dt: number): void {
    if (this.builtFor !== run) {
      this.builtFor = run;
      this.escortRange = run.data.rules.crises?.caravan.escortRange ?? 1;
      this.ritualSeconds = run.data.rules.crises?.ritual?.seconds ?? 1;
      this.warnUntil = -1;
      this.pingStart.fill(-1e9);
    }
    this.now += dt;
    const now = run.tick / TICKS_PER_SECOND;
    const s = SCENE_SCALE;
    const c = run.crises;
    const active = c.caravanActive === 1;
    this.cart.visible = active;
    this.escortRing.visible = active;
    this.hpRing.visible = active;
    if (active) {
      const x = c.caravanX * s;
      const z = -c.caravanY * s;
      this.cart.position.set(x, 0, z);
      // face the gate
      const gx = run.walls.x[c.caravanGate]! - c.caravanX;
      const gy = run.walls.y[c.caravanGate]! - c.caravanY;
      this.cart.rotation.y = Math.atan2(gx, gy);
      this.escortRing.position.x = x;
      this.escortRing.position.z = z;
      this.escortRing.scale.setScalar(this.escortRange * s);
      this.escortMaterial.color.setHex(c.caravanEscorted === 1 ? ESCORT_COLOR : ALONE_COLOR);
      const share = Math.max(0, c.caravanHp / c.caravanMaxHp);
      if (share !== this.hpShown) {
        this.hpShown = share;
        this.hpMaterial.color.setRGB(1 - share * 0.5, 0.3 + share * 0.6, 0.3);
      }
      this.hpRing.position.x = x;
      this.hpRing.position.z = z;
      this.hpRing.scale.setScalar((60 + 40 * share) * s);
    }
    const slot = c.ramSlot;
    this.ram.visible = slot >= 0;
    if (slot >= 0) {
      const e = run.enemies;
      const x = e.prevX[slot]! + (e.x[slot]! - e.prevX[slot]!) * alpha;
      const y = e.prevY[slot]! + (e.y[slot]! - e.prevY[slot]!) * alpha;
      this.ram.position.set(x * s, 0, -y * s);
      this.ram.rotation.y = Math.atan2(e.facingX[slot]!, e.facingY[slot]!);
    }
    // crisis step 7
    const e = run.enemies;
    let mark = 0;
    for (let k = 0; k < c.sabCount && c.sabActive === 1; k++) {
      const i = c.sabSlots[k]!;
      if (i < 0 || e.alive[i] === 0 || e.spawnTick[i] !== c.sabSpawn[k]) continue;
      const x = e.prevX[i]! + (e.x[i]! - e.prevX[i]!) * alpha;
      const y = e.prevY[i]! + (e.y[i]! - e.prevY[i]!) * alpha;
      const m = this.saboteurs[mark++]!;
      m.visible = true;
      m.position.x = x * s;
      m.position.z = -y * s;
    }
    for (let k = mark; k < SABOTEUR_SLOTS; k++) this.saboteurs[k]!.visible = false;
    for (let k = 0; k < OBELISK_STONES; k++) {
      // the golem's runes and the fire's well (Petr 2026-12-05) use the obelisk's stones
      const shown = (c.obeliskActive === 1 || c.golemSlot >= 0 || c.fireActive === 1) && k < c.stoneCount;
      this.stones[k]!.visible = shown;
      if (!shown) continue;
      this.stones[k]!.position.set(c.stoneX[k]! * s, 0, -c.stoneY[k]! * s);
      this.stoneMaterials[k]!.color.setHex(c.stoneLit[k] === 1 ? STONE_LIT_COLOR : STONE_COLOR);
      this.stoneFills[k]!.scale.setScalar(Math.max(0.05, c.stoneFill[k]!) * STONE_RING * s);
    }
    for (let k = 0; k < REFUGEE_SLOTS; k++) {
      const shown = c.refActive === 1 && k < c.refCount && c.refState[k] === RefugeeState.Walking;
      this.refugees[k]!.visible = shown;
      if (shown) this.refugees[k]!.position.set(c.refX[k]! * s, 0, -c.refY[k]! * s);
    }
    this.nest.visible = c.nestSlot >= 0;
    if (c.nestSlot >= 0) this.nest.position.set(c.nestX * s, 0.06, -c.nestY * s);
    const t = c.thieves;
    let thief = 0;
    for (let k = 0; k < t.count && t.active === 1; k++) {
      const i = t.slots[k]!;
      if (i < 0 || e.alive[i] === 0 || e.spawnTick[i] !== t.spawn[k]) continue;
      const m = this.thieves[thief++]!;
      m.visible = true;
      m.position.x = (e.prevX[i]! + (e.x[i]! - e.prevX[i]!) * alpha) * s;
      m.position.z = -(e.prevY[i]! + (e.y[i]! - e.prevY[i]!) * alpha) * s;
    }
    for (let k = thief; k < THIEF_SLOTS; k++) this.thieves[k]!.visible = false;
    let ring = 0;
    for (let i = 0; i < e.capacity && ring < AFFIX_POOL; i++) {
      const a = e.affix[i]!;
      if (e.alive[i] === 0 || a === 0) continue;
      const x = e.prevX[i]! + (e.x[i]! - e.prevX[i]!) * alpha;
      const y = e.prevY[i]! + (e.y[i]! - e.prevY[i]!) * alpha;
      const r = this.affixRings[ring]!;
      this.affixMaterials[ring]!.color.setHex(AFFIX_COLORS[a] ?? AFFIX_COLORS[1]!);
      r.visible = true;
      r.position.x = x * s;
      r.position.z = -y * s;
      // a boss's ring is wider; a shielded boss's ring is thick while its shield stands
      r.scale.setScalar((run.isBoss[e.type[i]!] === 1 ? 110 : 60) * (e.shield[i]! > 0 ? 1.15 : 1) * s);
      ring++;
    }
    for (let k = ring; k < AFFIX_POOL; k++) this.affixRings[k]!.visible = false;
    this.portal.visible = c.portalSlot >= 0;
    if (c.portalSlot >= 0) {
      this.portal.position.set(c.portalX * s, 0, -c.portalY * s);
      const pulse = 1 + 0.08 * Math.sin(this.now * 4);
      this.portal.children[0]!.scale.setScalar(PORTAL_RADIUS * pulse * s);
      this.portal.children[1]!.scale.setScalar(PORTAL_RADIUS * 0.65 * (2 - pulse) * s);
    }
    this.ritual.visible = c.ritualSlot >= 0;
    if (c.ritualSlot >= 0) {
      this.ritual.position.set(c.ritualX * s, 0, -c.ritualY * s);
      const left = ritualSecondsLeft(run) / this.ritualSeconds;
      this.ritualTimer.scale.setScalar(Math.max(0.05, left) * RITUAL_RADIUS * s);
    }
    const warning = now < this.warnUntil;
    this.warn.visible = warning;
    if (warning) this.warn.scale.setScalar((200 + 40 * Math.sin(this.now * 6)) * s);
    for (let k = 0; k < PING_POOL; k++) {
      const age = now - this.pingStart[k]!;
      const live = age >= 0 && age < PING_SECONDS;
      this.pings[k]!.visible = live;
      if (live) this.pingMaterials[k]!.opacity = 0.9 * (1 - age / PING_SECONDS);
    }
  }

  dispose(): void {
    this.object.clear();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}

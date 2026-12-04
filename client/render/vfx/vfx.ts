import { Group } from "three/webgpu";
import type { Rgb } from "../fx/instances";
import type { Palette } from "../elements";
import { ball, bandRing, crossStrip, flatQuad, mote, spike } from "./geometry";
import { Mount, VfxLayer } from "./layer";
import { burstSphereMaterial } from "./materials/burst-sphere";
import { instancedInputs } from "./materials/common";
import { darkVortexMaterial } from "./materials/dark-vortex";
import { groundImpactMaterial } from "./materials/ground-impact";
import { groundScorchMaterial } from "./materials/ground-scorch";
import { lightningStripMaterial } from "./materials/lightning-strip";
import { shardMaterial } from "./materials/shard";
import { shieldSurfaceMaterial } from "./materials/shield-surface";
import { shockRingMaterial } from "./materials/shock-ring";
import { smokePuffMaterial } from "./materials/smoke-puff";
import { sparkMaterial } from "./materials/spark";
import { swingArcMaterial } from "./materials/swing-arc";

/** The layers, by name: what `window.__game.render.vfx` counts. */
export const LAYER_NAMES = [
  "bursts", "smoke", "rings", "impacts", "scorch", "strips", "arcs", "vortex", "shells", "sparks", "shards",
] as const;
export type LayerName = (typeof LAYER_NAMES)[number];

/** Live instances per layer. */
export type VfxCounts = Record<LayerName, number>;

export function emptyCounts(): VfxCounts {
  const out = {} as VfxCounts;
  for (const name of LAYER_NAMES) out[name] = 0;
  return out;
}

/** Floor heights in scene units: discs just above the ground, rings over them. */
const FLOOR = 0.03;
const RING_FLOOR = 0.06;
/** Height of a hero's chest, where casts flash and bolts fly. */
const CHEST = 0.7;

/**
 * The spell effect engine: one instanced layer per ported Binbun3D material and the recipes that combine them
 * (each recipe a few timed instances; immediate ones for effects that follow live state). Scene units throughout;
 * `k` is the brightness (1 full; lower for other players' effects in Reduced mode). `particles` scales how many
 * motes a recipe throws (1 full, 0.5 reduced). Nothing here allocates after construction.
 */
export class Vfx {
  readonly object = new Group();
  particles = 1;
  private readonly layers: Record<LayerName, VfxLayer>;
  private rand = 0x2545f491;

  constructor() {
    const inputs = instancedInputs();
    this.layers = {
      bursts: new VfxLayer(ball(), burstSphereMaterial(inputs), Mount.Ball, 160, 2, 96),
      smoke: new VfxLayer(ball(12, 8), smokePuffMaterial(inputs), Mount.Ball, 128, 2),
      rings: new VfxLayer(bandRing(0.72), shockRingMaterial(inputs), Mount.Flat, 96, 1.5),
      impacts: new VfxLayer(flatQuad(), groundImpactMaterial(inputs), Mount.Flat, 96, 1.5),
      scorch: new VfxLayer(flatQuad(), groundScorchMaterial(inputs), Mount.Flat, 64, 3),
      strips: new VfxLayer(crossStrip(), lightningStripMaterial(inputs), Mount.Beam, 96, 0.6),
      arcs: new VfxLayer(flatQuad(), swingArcMaterial(inputs), Mount.Flat, 64, 0.8),
      vortex: new VfxLayer(flatQuad(), darkVortexMaterial(inputs), Mount.Flat, 32, 2, 24),
      shells: new VfxLayer(ball(24, 16), shieldSurfaceMaterial(inputs), Mount.Ball, 16, 1.5, 8),
      sparks: new VfxLayer(mote(), sparkMaterial(inputs), Mount.Ball, 1024, 1.6),
      shards: new VfxLayer(spike(), shardMaterial(inputs), Mount.Upright, 192, 1.2),
    };
    for (const name of LAYER_NAMES) this.object.add(this.layers[name].mesh);
  }

  /** A pseudo-random number in [0, 1): only for looks, never for the game. */
  private random(): number {
    this.rand ^= this.rand << 13;
    this.rand ^= this.rand >>> 17;
    this.rand ^= this.rand << 5;
    return (this.rand >>> 0) / 4294967296;
  }

  private count(n: number): number {
    return Math.max(1, Math.round(n * this.particles));
  }

  /** Starts a frame of immediate instances (projectile orbs, running areas, shields). */
  begin(): void {
    for (const name of LAYER_NAMES) this.layers[name].begin();
  }

  write(now: number): void {
    for (const name of LAYER_NAMES) this.layers[name].write(now);
  }

  counts(out: VfxCounts): VfxCounts {
    for (const name of LAYER_NAMES) out[name] = this.layers[name].live;
    return out;
  }

  reset(): void {
    for (const name of LAYER_NAMES) this.layers[name].reset();
  }

  dispose(): void {
    for (const name of LAYER_NAMES) this.layers[name].dispose();
  }

  // ---- building blocks -------------------------------------------------------------------------------------

  /** `n` motes flung from (x, y, z): `speed` outwards, `up` upwards, falling with `gravity`. */
  sparks(now: number, x: number, y: number, z: number, n: number, speed: number, up: number, gravity: number, size: number, life: number, a: Rgb, b: Rgb, k: number): void {
    const layer = this.layers.sparks;
    const count = this.count(n);
    for (let s = 0; s < count; s++) {
      const angle = this.random() * Math.PI * 2;
      const v = speed * (0.5 + this.random() * 0.7);
      const i = layer.add(now, life * (0.7 + this.random() * 0.5), x, y, z, size, size * 0.4, a, b, k, this.random());
      layer.setVelocity(i, Math.cos(angle) * v, up * (0.6 + this.random() * 0.8), Math.sin(angle) * v, gravity);
    }
  }

  /** A ring of motes on a circle of `radius` that drift upwards: a rim. */
  rim(now: number, x: number, z: number, radius: number, n: number, up: number, size: number, life: number, a: Rgb, b: Rgb, k: number): void {
    const layer = this.layers.sparks;
    const count = this.count(n);
    for (let s = 0; s < count; s++) {
      const angle = (s / count) * Math.PI * 2 + this.random() * 0.4;
      const i = layer.add(now, life, x + Math.cos(angle) * radius, 0.2, z + Math.sin(angle) * radius, size, size * 0.3, a, b, k, this.random());
      layer.setVelocity(i, 0, up * (0.6 + this.random() * 0.8), 0);
    }
  }

  ball(now: number, life: number, x: number, y: number, z: number, d0: number, d1: number, a: Rgb, b: Rgb, k: number): number {
    return this.layers.bursts.add(now, life, x, y, z, d0, d1, a, b, k, this.random());
  }

  smoke(now: number, x: number, z: number, radius: number, n: number, pal: Palette, k: number): void {
    const layer = this.layers.smoke;
    const count = this.count(n);
    for (let s = 0; s < count; s++) {
      const angle = this.random() * Math.PI * 2;
      const r = radius * (0.2 + this.random() * 0.6);
      const d = radius * (0.5 + this.random() * 0.4);
      const i = layer.add(now + this.random() * 0.05, 0.9 + this.random() * 0.5, x + Math.cos(angle) * r, d * 0.3, z + Math.sin(angle) * r, d * 0.6, d * 1.3, pal.smoke, pal.scorch, k, this.random());
      layer.setVelocity(i, Math.cos(angle) * radius * 0.4, 0.6 + this.random() * 0.6, Math.sin(angle) * radius * 0.4);
    }
  }

  ring(now: number, life: number, x: number, z: number, r0: number, r1: number, a: Rgb, b: Rgb, k: number): void {
    this.layers.rings.add(now, life, x, RING_FLOOR, z, r0, r1, a, b, k, this.random());
  }

  impact(now: number, life: number, x: number, z: number, diameter: number, a: Rgb, b: Rgb, k: number): void {
    const i = this.layers.impacts.add(now, life, x, FLOOR + 0.01, z, diameter, diameter, a, b, k, this.random());
    this.layers.impacts.setTurn(i, Math.cos(this.random() * 6.3), Math.sin(this.random() * 6.3));
  }

  scorch(now: number, x: number, z: number, diameter: number, pal: Palette, life = 2.2): void {
    const i = this.layers.scorch.add(now, life, x, FLOOR, z, diameter * 0.85, diameter, pal.scorch, pal.scorch, 1, this.random());
    this.layers.scorch.setTurn(i, Math.cos(this.random() * 6.3), Math.sin(this.random() * 6.3));
  }

  /** A crackling bolt from A to B, `width` wide (the band it jitters in). */
  bolt(now: number, life: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, a: Rgb, b: Rgb, k: number): void {
    const layer = this.layers.strips;
    const i = layer.add(now, life, ax, ay, az, width, width * 0.7, a, b, k, this.random());
    layer.setBeamEnd(i, bx, by, bz);
  }

  /** A crescent facing (dx, dz), `diameter` across. */
  arc(now: number, life: number, x: number, z: number, dx: number, dz: number, diameter: number, a: Rgb, b: Rgb, k: number): void {
    const layer = this.layers.arcs;
    const i = layer.add(now, life, x, CHEST * 0.6, z, diameter * 0.85, diameter, a, b, k, this.random());
    layer.setTurn(i, dx, dz);
  }

  shard(now: number, life: number, x: number, z: number, width: number, height: number, a: Rgb, b: Rgb, k: number): void {
    const layer = this.layers.shards;
    const i = layer.add(now, life, x, 0, z, width, width, a, b, k, this.random());
    layer.setAspect(i, height / width);
  }

  // ---- recipes ---------------------------------------------------------------------------------------------

  /** A small flash at the caster's chest. */
  castFlash(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.ball(now, 0.28, x, CHEST, z, radius * 0.3, radius * 0.9, pal.primary, pal.secondary, k);
    this.sparks(now, x, CHEST, z, 6, radius * 1.5, 1.5, 3, 0.12, 0.4, pal.primary, pal.secondary, k);
  }

  /** A ball of fire / light / force where a spell lands: shell, core, motes and a short ring. */
  burst(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.ball(now, 0.45, x, radius * 0.35, z, radius * 0.4, radius * 1.15, pal.primary, pal.secondary, k * 0.8);
    this.ball(now, 0.15, x, radius * 0.35, z, radius * 0.3, radius * 0.6, pal.primary, pal.primary, k);
    this.ring(now, 0.4, x, z, radius * 0.3, radius * 1.1, pal.primary, pal.secondary, k);
    this.sparks(now, x, radius * 0.4, z, 8, radius * 2.5, 2.5, 6, 0.14, 0.5, pal.primary, pal.secondary, k);
  }

  /** A blast on the ground: jagged impact ring, shock ring, smoke, scorch and debris. */
  groundBlast(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.impact(now, 0.55, x, z, radius * 2.6, pal.primary, pal.secondary, k);
    this.ring(now, 0.5, x, z, radius * 0.3, radius * 1.5, pal.primary, pal.secondary, k);
    this.ball(now, 0.35, x, radius * 0.2, z, radius * 0.4, radius * 1.0, pal.primary, pal.secondary, k * 0.8);
    this.smoke(now, x, z, radius * 0.8, 3, pal, k);
    this.scorch(now, x, z, radius * 1.8, pal);
    this.sparks(now, x, 0.2, z, 10, radius * 2, 5, 14, 0.16, 0.7, pal.primary, pal.secondary, k);
  }

  /** A rock / ice / fire ball that falls for `fall` seconds, then a ground blast. */
  meteor(now: number, x: number, z: number, radius: number, pal: Palette, k: number, fall = 0.2): void {
    const height = 7;
    const drift = radius * 0.8;
    const layer = this.layers.bursts;
    const i = layer.add(now, fall, x - drift, height, z + drift * 0.5, radius * 0.7, radius * 0.6, pal.primary, pal.secondary, k * 1.3, this.random());
    layer.setVelocity(i, drift / fall, -height / fall, -drift * 0.5 / fall);
    this.groundBlast(now + fall, x, z, radius, pal, k);
  }

  /** A bolt from the sky onto a point, with a flash and an impact ring. */
  strike(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.bolt(now, 0.28, x, 10, z, x, 0, z, 1.1, pal.primary, pal.secondary, k * 1.3);
    this.bolt(now, 0.2, x, 10, z, x, 0, z, 1.6, pal.primary, pal.secondary, k * 0.8);
    this.ball(now, 0.25, x, 0.3, z, radius * 0.5, radius * 1.4, pal.primary, pal.secondary, k);
    this.impact(now, 0.45, x, z, radius * 2.4, pal.primary, pal.secondary, k);
    this.sparks(now, x, 0.3, z, 8, radius * 2.5, 4, 12, 0.14, 0.5, pal.primary, pal.secondary, k);
  }

  /** A crackling bolt between two points at chest height (chain, ranged attack); `width` 0.3 thin to 1 wild. */
  zap(now: number, ax: number, az: number, bx: number, bz: number, width: number, pal: Palette, k: number, life = 0.18): void {
    this.bolt(now, life, ax, CHEST, az, bx, CHEST, bz, width, pal.primary, pal.secondary, k);
    this.ball(now, life, bx, CHEST, bz, width * 0.6, width * 1.2, pal.primary, pal.secondary, k);
    this.sparks(now, bx, CHEST, bz, 3, 2.5, 1.5, 6, 0.1, 0.3, pal.primary, pal.secondary, k);
  }

  /** A tower's shot from its top (`fromY`, above the ring wall) down to a target at chest height. */
  towerShot(now: number, ax: number, fromY: number, az: number, bx: number, bz: number, width: number, pal: Palette, k: number, life: number): void {
    this.bolt(now, life, ax, fromY, az, bx, CHEST, bz, width, pal.primary, pal.secondary, k);
    this.ball(now, life, ax, fromY, az, width * 0.5, width, pal.primary, pal.secondary, k);
    this.ball(now, life, bx, CHEST, bz, width * 0.6, width * 1.2, pal.primary, pal.secondary, k);
    this.sparks(now, bx, CHEST, bz, 5, 2.5, 1.5, 6, 0.1, 0.3, pal.primary, pal.secondary, k);
  }

  /** A melee swing: a crescent in front of (x, z) towards (dx, dz). */
  swing(now: number, x: number, z: number, dx: number, dz: number, reach: number, pal: Palette, k: number): void {
    this.arc(now, 0.22, x, z, dx, dz, reach * 2, pal.primary, pal.secondary, k);
  }

  /** A wider, brighter slash (a cone spell): two crescents and motes thrown along it. */
  slash(now: number, x: number, z: number, dx: number, dz: number, reach: number, pal: Palette, k: number): void {
    this.arc(now, 0.3, x, z, dx, dz, reach * 2, pal.primary, pal.secondary, k);
    this.arc(now + 0.05, 0.3, x, z, dx, dz, reach * 1.6, pal.primary, pal.secondary, k * 0.7);
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const layer = this.layers.sparks;
    const count = this.count(8);
    for (let s = 0; s < count; s++) {
      const spread = (this.random() - 0.5) * 1.2;
      const ux = dx / l;
      const uz = dz / l;
      const vx = (ux - uz * spread) * reach * 3;
      const vz = (uz + ux * spread) * reach * 3;
      const i = layer.add(now, 0.35, x, CHEST * 0.6, z, 0.14, 0.05, pal.primary, pal.secondary, k, this.random());
      layer.setVelocity(i, vx, 0.5, vz);
    }
  }

  /** A ground shockwave (nova): impact ring, shock ring and a rim of motes. */
  shockwave(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.impact(now, 0.55, x, z, radius * 2.1, pal.primary, pal.secondary, k);
    this.ring(now, 0.45, x, z, radius * 0.15, radius * 1.05, pal.primary, pal.secondary, k);
    this.rim(now + 0.12, x, z, radius * 0.9, 14, 2, 0.16, 0.5, pal.primary, pal.secondary, k);
  }

  /** A big ultimate on the ground: two shockwaves, a blast in the middle, smoke and a scorch. */
  cataclysm(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.shockwave(now, x, z, radius, pal, k);
    this.ring(now + 0.12, 0.6, x, z, radius * 0.1, radius * 0.8, pal.primary, pal.secondary, k);
    this.ball(now, 0.6, x, radius * 0.15, z, radius * 0.2, radius * 0.8, pal.primary, pal.secondary, k);
    this.ball(now, 0.25, x, radius * 0.15, z, radius * 0.2, radius * 0.5, pal.primary, pal.primary, k * 1.5);
    this.smoke(now, x, z, radius * 0.5, 6, pal, k);
    this.scorch(now, x, z, radius * 1.2, pal, 2.8);
    this.sparks(now, x, 0.3, z, 18, radius * 1.2, 7, 12, 0.2, 0.9, pal.primary, pal.secondary, k);
  }

  /** Spikes out of the floor (rock, ice, bone) at (x, z), `width` the footprint; with dust. */
  spikes(now: number, x: number, z: number, width: number, pal: Palette, k: number): void {
    const n = 3;
    for (let s = 0; s < n; s++) {
      const angle = this.random() * Math.PI * 2;
      const r = width * 0.35 * this.random();
      const w = width * (0.22 + this.random() * 0.15);
      this.shard(now + s * 0.03, 0.6, x + Math.cos(angle) * r, z + Math.sin(angle) * r, w, w * (1.3 + this.random() * 0.6), pal.primary, pal.secondary, k);
    }
    this.impact(now, 0.4, x, z, width * 1.6, pal.primary, pal.secondary, k * 0.8);
    this.sparks(now, x, 0.2, z, 4, width * 2, 3, 10, 0.12, 0.45, pal.smoke, pal.secondary, k);
  }

  /** A flame on the floor: a small burst, a scorch mark and embers rising. */
  flames(now: number, x: number, z: number, width: number, pal: Palette, k: number): void {
    this.ball(now, 0.45, x, width * 0.3, z, width * 0.35, width * 0.8, pal.primary, pal.secondary, k * 0.8);
    this.scorch(now, x, z, width * 1.3, pal, 1.6);
    this.sparks(now, x, 0.3, z, 4, width * 0.6, 3, -1, 0.12, 0.7, pal.primary, pal.secondary, k);
  }

  /** A small hit: a flick of motes and a tiny flash. */
  hitSpark(now: number, x: number, z: number, pal: Palette, k: number): void {
    this.ball(now, 0.12, x, CHEST * 0.7, z, 0.2, 0.55, pal.primary, pal.secondary, k);
    this.sparks(now, x, CHEST * 0.7, z, 3, 3, 1.5, 6, 0.1, 0.25, pal.primary, pal.secondary, k);
  }

  /** Motes rising from a spot: souls, bones, embers (summons, heals, a ticking hit). */
  rise(now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    this.ball(now, 0.3, x, 0.3, z, radius * 0.4, radius * 1, pal.primary, pal.secondary, k * 0.8);
    this.rim(now, x, z, radius * 0.6, 8, 3, 0.16, 0.7, pal.primary, pal.secondary, k);
  }

  /** A ball that flies along a line spell from (x, z) in direction (ux, uz) (unit) for `length` at `speed`. */
  comet(now: number, x: number, z: number, ux: number, uz: number, length: number, speed: number, size: number, pal: Palette, k: number): void {
    const life = Math.max(0.15, length / speed);
    const layer = this.layers.bursts;
    const i = layer.add(now, life, x, CHEST, z, size, size * 1.1, pal.primary, pal.secondary, k * 1.3, this.random());
    layer.setVelocity(i, ux * speed, 0, uz * speed);
    const trail = this.count(Math.min(24, life * 30));
    const sparks = this.layers.sparks;
    for (let s = 0; s < trail; s++) {
      const t = (s / trail) * life;
      const j = sparks.add(now + t, 0.4, x + ux * speed * t, CHEST, z + uz * speed * t, size * 0.5, size * 0.1, pal.primary, pal.secondary, k, this.random());
      sparks.setVelocity(j, (this.random() - 0.5), 0.8, (this.random() - 0.5));
    }
  }

  // ---- immediate (every frame) -----------------------------------------------------------------------------

  /** A flying projectile: a glowing ball and a mote of trail (thrown with `trail` probability per frame). */
  orb(now: number, x: number, z: number, size: number, pal: Palette, k: number, trail: number): void {
    this.layers.bursts.put(x, CHEST, z, size, pal.primary, pal.secondary, k * 1.2, 0.15, (now * 0.7) % 1);
    if (this.random() < trail * this.particles) {
      const i = this.layers.sparks.add(now, 0.35, x, CHEST, z, size * 0.5, size * 0.15, pal.primary, pal.secondary, k, this.random());
      this.layers.sparks.setVelocity(i, (this.random() - 0.5) * 0.6, 0.3, (this.random() - 0.5) * 0.6);
    }
  }

  /** The footprint of a running area around (x, z): a swirling disc, motes now and then. */
  vortex(now: number, x: number, z: number, radius: number, pal: Palette, k: number, motes: number): void {
    this.layers.vortex.put(x, FLOOR + 0.02, z, radius * 2, pal.primary, pal.secondary, k * 0.6, 0.25, 0.3);
    if (this.random() < motes * this.particles) {
      const angle = this.random() * Math.PI * 2;
      const r = radius * Math.sqrt(this.random());
      const i = this.layers.sparks.add(now, 0.8, x + Math.cos(angle) * r, 0.1, z + Math.sin(angle) * r, 0.16, 0.05, pal.primary, pal.secondary, k, this.random());
      this.layers.sparks.setVelocity(i, 0, 1.5 + this.random(), 0);
    }
  }

  /** A shield bubble of `diameter` around (x, y, z). */
  shieldDome(x: number, y: number, z: number, diameter: number, pal: Palette, k: number): void {
    this.layers.shells.put(x, y, z, diameter, pal.primary, pal.secondary, k, 0, 0.5);
  }
}

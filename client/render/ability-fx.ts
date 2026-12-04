import { eventOwner } from "./event-owner";
import { Group } from "three/webgpu";
import { AllyKind, EventKind, type PlayerState, type Run, TICKS_PER_SECOND, TowerKind } from "../../sim";
import type { RunView } from "../game/session";
import { SCENE_SCALE } from "./coords";

/** The height a tower's shot starts at (the tops of the models of client/render/build-view.ts). */
const TOWER_TOP = 3;
import { type Palette, palette } from "./elements";
import { BoltFx } from "./fx/bolts";
import { Bubbles } from "./fx/bubbles";
import { type Rgb, rgb } from "./fx/instances";
import { RingFx } from "./fx/rings";
import { heroAccent } from "./hero-tints";
import { heroElement, type RecipeId, type SpellLook, spellLook } from "./spell-looks";
import { emptyCounts, Vfx, type VfxCounts } from "./vfx/vfx";

const WARD_BOLT_COLOR = rgb(0x7fffe6);
const ALLY_BOLT_LIFE = 0.18;
/** Diameter of the flash where a blinking hero leaves, in world units. */
const BLINK_FLASH = 160;
/** Size of a cast that has no radius of its own (a heal, a shield, a summon), in scene units. */
const CAST_RADIUS = 1.2;
/** Radius of a projectile or cone hit, in scene units. */
const HIT_RADIUS = 0.55;
/** Distance between two steps along a line spell, in world units. */
const LINE_SPACING = 75;
/** Diameter of a flying projectile's ball, in scene units. */
const ORB_SIZE = 0.5;
/** Slots of a player (`run.abilities.length`), for the chain positions. */
const SLOTS = 10;
const MAX_PLAYERS = 4;
/** Brightness in Reduced mode: the local player's effects and the others' (Petr, 2026-11-29). */
const REDUCED_OWN = 0.8;
const REDUCED_OTHER = 0.6;

/**
 * Every spell's effect, drawn by its look (`spell-looks.ts`: the ability's element and recipes) with the VFX engine
 * (`vfx/vfx.ts`), the heal rings, the ally bolts and the aura rings. Events create effects; `update` draws them and
 * the effects that follow live state (projectiles, running areas, shields).
 */
export class AbilityFx implements RunView {
  readonly object = new Group();
  readonly vfx = new Vfx();
  private readonly rings = new RingFx();
  private readonly bolts = new BoltFx();
  private readonly bubbles = new Bubbles();
  /** Per player and slot: where the bolt of a chain spell stands now (scene x, z); a Cast puts it on the hero. */
  private readonly chainX = new Float32Array(MAX_PLAYERS * SLOTS);
  private readonly chainZ = new Float32Array(MAX_PLAYERS * SLOTS);
  /** Per player: where his last attack struck, and where a bounce leap flashed just before its hit (NaN: none). */
  private readonly attackX = new Float64Array(MAX_PLAYERS);
  private readonly attackZ = new Float64Array(MAX_PLAYERS);
  private readonly leapX = new Float64Array(MAX_PLAYERS).fill(Number.NaN);
  private readonly leapZ = new Float64Array(MAX_PLAYERS).fill(Number.NaN);
  private lastRun: Run | null = null;
  /** The colour of each player's hero, and the element of his attacks, computed when the run changes. */
  private readonly heroColors: Rgb[] = [];
  private readonly heroPalettes: Palette[] = [];
  private readonly shieldPalette = palette("spirit");
  private full = true;
  private readonly counts = emptyCounts();

  /** `local` is the player this window steers (its effects stay brighter in Reduced mode). */
  constructor(private readonly local: () => number = () => 0) {
    this.object.add(this.vfx.object, ...this.rings.meshes, this.bolts.mesh, this.bubbles.object);
  }

  /** Full or Reduced spell effects (Settings). */
  setFull(full: boolean): void {
    this.full = full;
    this.vfx.particles = full ? 1 : 0.5;
  }

  /** Live instances per VFX layer (`window.__game.render.vfx`). */
  vfxCounts(): VfxCounts {
    return this.vfx.counts(this.counts);
  }

  onEvents(run: Run): void {
    this.sync(run);
    const { events } = run;
    const now = run.tick / TICKS_PER_SECOND;
    for (let i = 0; i < events.count; i++) {
      const x = events.x[i]! * SCENE_SCALE;
      const z = -events.y[i]! * SCENE_SCALE;
      switch (events.kind[i]) {
        case EventKind.Cast:
          this.onCast(run, i, now, x, z);
          break;
        case EventKind.Hit:
          this.onHit(run, i, now, x, z);
          break;
        case EventKind.Blast:
          this.onBlast(run, i, now, x, z);
          break;
        case EventKind.Heal:
          this.rings.addHeal(now, x, z);
          break;
        case EventKind.TowerShot: {
          // crisis step 4: a tower's shot from the tower (or the last enemy of a Lightning jump) to its target
          const kind = events.value[i]!;
          const pal = palette(kind === TowerKind.Frost ? "frost" : kind === TowerKind.Lightning ? "storm" : "earth");
          const tx = events.u[i]! * SCENE_SCALE;
          const tz = -events.v[i]! * SCENE_SCALE;
          // drawn wide, held a little and from the tower's top, over the wall (Petr 2026-12-04: the thin 0.15 s flash at
          // chest height hid behind the wall), with a burst at the target; a Lightning jump runs between two enemies
          const g = events.a[i]!;
          const fromTower = events.x[i] === run.build.spotX[g] && events.y[i] === run.build.spotY[g];
          const width = kind === TowerKind.Lightning ? 1.4 : kind === TowerKind.Frost ? 0.9 : 1.1;
          if (fromTower) this.vfx.towerShot(now, x, TOWER_TOP, z, tx, tz, width, pal, 1, 0.3);
          else this.vfx.zap(now, x, z, tx, tz, width, pal, 1, 0.3);
          this.vfx.castFlash(now, tx, tz, (kind === TowerKind.Frost ? 160 : 70) * SCENE_SCALE, pal, 1);
          break;
        }
        case EventKind.Blink: {
          // a teleport, not a dash (Petr 2026-11-27): a flash where the hero left and one where he landed, no trail;
          // the stunning burst and a shockwave of the hero's element at the landing spot
          const player = events.player[i]!;
          const pal = this.heroPalettes[player] ?? this.heroPalettes[0]!;
          const k = this.brightness(player);
          const lx = events.u[i]! * SCENE_SCALE;
          const lz = -events.v[i]! * SCENE_SCALE;
          const radius = events.value[i]! * SCENE_SCALE;
          this.vfx.castFlash(now, x, z, (BLINK_FLASH / 2) * SCENE_SCALE, pal, k);
          this.vfx.castFlash(now, lx, lz, radius * 0.6, pal, k);
          this.vfx.shockwave(now, lx, lz, radius, pal, k);
          break;
        }
      }
    }
  }

  update(run: Run, alpha: number, _dt: number): void {
    this.sync(run);
    const now = (run.tick + alpha) / TICKS_PER_SECOND;
    this.vfx.begin();
    for (let p = 0; p < run.players.length; p++) this.sustain(run, run.players[p]!, p, alpha, now);
    this.flying(run, alpha, now);
    this.vfx.write(now);
    this.rings.write(now);
    this.bolts.write(now);
    this.bubbles.update(run, alpha, now);
  }

  dispose(): void {
    this.object.removeFromParent();
    this.vfx.dispose();
    this.rings.dispose();
    this.bolts.dispose();
    this.bubbles.dispose();
  }

  /** A new run starts with no effects. */
  private sync(run: Run): void {
    if (run === this.lastRun) return;
    this.lastRun = run;
    this.heroColors.length = 0;
    this.heroPalettes.length = 0;
    for (const player of run.players) {
      this.heroColors.push(rgb(heroAccent(player.hero.def.id)));
      this.heroPalettes.push(palette(heroElement(player.hero.def.signatureAbilities)));
    }
    this.vfx.reset();
    this.rings.reset();
    this.bolts.reset();
  }

  private brightness(player: number): number {
    if (this.full) return 1;
    return player === this.local() ? REDUCED_OWN : REDUCED_OTHER;
  }

  /** Plays a recipe at a point; `radius` in scene units. Recipes that need a direction or live state are not here. */
  private play(recipe: RecipeId | undefined, now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    const v = this.vfx;
    switch (recipe) {
      case "castFlash": v.castFlash(now, x, z, radius, pal, k); break;
      case "burst": v.burst(now, x, z, radius, pal, k); break;
      case "groundBlast": v.groundBlast(now, x, z, radius, pal, k); break;
      case "meteor": v.meteor(now, x, z, radius, pal, k); break;
      case "strike": v.strike(now, x, z, radius, pal, k); break;
      case "shockwave": v.shockwave(now, x, z, radius, pal, k); break;
      case "cataclysm": v.cataclysm(now, x, z, radius, pal, k); break;
      case "spikes": v.spikes(now, x, z, radius * 2, pal, k); break;
      case "flames": v.flames(now, x, z, radius * 2, pal, k); break;
      case "hitSpark": v.hitSpark(now, x, z, pal, k); break;
      case "rise": v.rise(now, x, z, radius, pal, k); break;
      default: break;
    }
  }

  private lookAt(owner: PlayerState, slot: number): SpellLook | null {
    const s = owner.abilities[slot];
    return s && s.level > 0 ? spellLook(s.def) : null;
  }

  /** A chain leaps from the last point of its bolt; an instant strikes from above; a running area bursts; any other blast pops. */
  private onBlast(run: Run, event: number, now: number, x: number, z: number): void {
    const { events } = run;
    const slot = events.a[event]!;
    const player = events.player[event]!;
    const k = this.brightness(player);
    const radius = events.value[event]! * SCENE_SCALE;
    const owner = eventOwner(run, event);
    if (slot < 0) {
      // an attack's bounce flash or an item's splash; a leap's hit follows at the same point and draws from the last one
      this.leapX[player] = x;
      this.leapZ[player] = z;
      this.vfx.burst(now, x, z, radius * 0.6, this.heroPalettes[player] ?? this.heroPalettes[0]!, k * 0.7);
      return;
    }
    const look = this.lookAt(owner, slot);
    if (!look) return;
    const pal = palette(look.element);
    const scale = look.scale ?? 1;
    const kind = owner.abilities[slot]!.def.kind;
    if (kind === "chain") {
      const c = player * SLOTS + slot;
      const width = look.element === "storm" || look.element === "spark" ? 0.9 : 0.55;
      this.vfx.zap(now, this.chainX[c]!, this.chainZ[c]!, x, z, width, pal, k, 0.22);
      this.chainX[c] = x;
      this.chainZ[c] = z;
    } else if (kind === "ticking_area") {
      this.play(look.tick ?? look.impact ?? "burst", now, x, z, radius * scale, pal, k);
    } else {
      this.play(look.impact ?? "burst", now, x, z, Math.max(radius, HIT_RADIUS) * scale, pal, k);
    }
  }

  private onCast(run: Run, event: number, now: number, x: number, z: number): void {
    const { events } = run;
    const slotIndex = events.a[event]!;
    const player = events.player[event]!;
    const owner = eventOwner(run, event);
    const slot = owner.abilities[slotIndex];
    if (!slot) return;
    const def = slot.def;
    const look = spellLook(def);
    const pal = palette(look.element);
    const k = this.brightness(player);
    const scale = look.scale ?? 1;
    const value = events.value[event]!;
    switch (def.kind) {
      case "line":
        this.line(run, event, now, look, pal, k);
        return;
      case "cone": {
        const reach = value * SCENE_SCALE;
        this.vfx.slash(now, x, z, events.u[event]!, -events.v[event]!, reach * 0.5 * scale, pal, k);
        return;
      }
      case "chain": {
        const c = player * SLOTS + slotIndex;
        this.chainX[c] = x;
        this.chainZ[c] = z;
        this.vfx.castFlash(now, x, z, CAST_RADIUS * 0.6, pal, k);
        return;
      }
      case "nova":
      case "area":
      case "on_cast":
      case "ticking_area": {
        // on_cast and ticking_area carry the radius too; the ticking area flashes at the hero, not its whole size
        const radius = def.kind === "ticking_area" ? CAST_RADIUS : value * SCENE_SCALE * scale;
        this.play(look.cast, now, x, z, radius, pal, k);
        if (look.step && (def.kind === "nova" || def.kind === "area")) this.ringOf(look.step, now, x, z, radius, pal, k);
        return;
      }
      default:
        this.play(look.cast, now, x, z, CAST_RADIUS * scale, pal, k);
    }
  }

  /** Steps (spikes, flames) round the rim of a nova or an area, half a radius in. */
  private ringOf(recipe: RecipeId, now: number, x: number, z: number, radius: number, pal: Palette, k: number): void {
    const n = Math.max(6, Math.min(16, Math.round(radius * 2.2)));
    for (let s = 0; s < n; s++) {
      const a = (s / n) * Math.PI * 2;
      const r = radius * 0.8;
      this.play(recipe, now + 0.05 + (s % 2) * 0.04, x + Math.cos(a) * r, z + Math.sin(a) * r, 0.25, pal, k);
    }
  }

  /** A line spell: its step recipe at every LINE_SPACING along it (delayed by its wave speed), a ball flying along it. */
  private line(run: Run, event: number, now: number, look: SpellLook, pal: Palette, k: number): void {
    const { events } = run;
    const slot = eventOwner(run, event).abilities[events.a[event]!]!;
    const { params } = slot.def;
    const L = slot.level - 1;
    const speed = "waveSpeed" in params ? params.waveSpeed?.[L] : undefined;
    const width = ("width" in params ? (params.width as number[] | undefined)?.[L] : undefined) ?? 120;
    const length = events.value[event]!;
    const ux = events.u[event]!;
    const uy = events.v[event]!;
    const scale = look.scale ?? 1;
    const stepRadius = width * 0.5 * SCENE_SCALE * scale;
    for (let d = LINE_SPACING; d <= length; d += LINE_SPACING) {
      const x = (events.x[event]! + ux * d) * SCENE_SCALE;
      const z = -(events.y[event]! + uy * d) * SCENE_SCALE;
      this.play(look.step ?? "burst", now + (speed ? d / speed : 0), x, z, stepRadius, pal, k);
    }
    if (look.travel === "orb") {
      this.vfx.comet(
        now, events.x[event]! * SCENE_SCALE, -events.y[event]! * SCENE_SCALE, ux, -uy, length * SCENE_SCALE,
        (speed ?? 2000) * SCENE_SCALE, ORB_SIZE * 1.6 * scale, pal, k,
      );
    }
  }

  private onHit(run: Run, event: number, now: number, x: number, z: number): void {
    const { events } = run;
    const player = events.player[event]!;
    const { hero, abilities } = eventOwner(run, event);
    const source = events.u[event];
    const heroX = hero.x * SCENE_SCALE;
    const heroZ = -hero.y * SCENE_SCALE;
    const k = this.brightness(player);
    if (source === 0) {
      const pal = this.heroPalettes[player] ?? this.heroPalettes[0]!;
      const dx = x - heroX;
      const dz = z - heroZ;
      if (hero.def.baseAttack.kind === "melee") {
        const reach = Math.sqrt(dx * dx + dz * dz);
        this.vfx.swing(now, heroX, heroZ, dx, dz, Math.max(0.9, reach), pal, k * 0.8);
      } else {
        // a bounce leaps from the enemy struck before (its Blast came just before this hit, at the same point)
        const leap = this.leapX[player] === x && this.leapZ[player] === z;
        const fromX = leap ? this.attackX[player]! : heroX;
        const fromZ = leap ? this.attackZ[player]! : heroZ;
        const jag = pal === palette("storm") || pal === palette("spark") ? 0.8 : 0.5;
        this.vfx.zap(now, fromX, fromZ, x, z, jag, pal, k, 0.15);
      }
      this.attackX[player] = x;
      this.attackZ[player] = z;
      this.leapX[player] = Number.NaN;
    } else if (source === 1) {
      const slot = events.v[event]!;
      const kind = abilities[slot]?.def.kind;
      if (kind === "projectile" || kind === "cone") {
        const look = this.lookAt(eventOwner(run, event), slot);
        if (look) this.play(look.impact ?? "hitSpark", now, x, z, HIT_RADIUS * (look.scale ?? 1), palette(look.element), k);
      }
    } else if (source === 2) {
      const ally = events.v[event]!;
      // a pet bites from close by: no bolt
      if (run.allies.kind[ally] === AllyKind.Pet) return;
      const color = run.allies.kind[ally] === AllyKind.Ward ? WARD_BOLT_COLOR : (this.heroColors[player] ?? this.heroColors[0]!);
      this.bolts.add(
        now, run.allies.x[ally]! * SCENE_SCALE, -run.allies.y[ally]! * SCENE_SCALE, x, z, color, ALLY_BOLT_LIFE,
      );
    }
  }

  /** Running areas and auras around each hero, and shield bubbles. */
  private sustain(run: Run, player: PlayerState, p: number, alpha: number, now: number): void {
    const hero = player.hero;
    if (hero.hp <= 0) return;
    const x = (hero.prevX + (hero.x - hero.prevX) * alpha) * SCENE_SCALE;
    const z = -(hero.prevY + (hero.y - hero.prevY) * alpha) * SCENE_SCALE;
    const k = this.brightness(p);
    for (let i = 0; i < player.abilities.length; i++) {
      const slot = player.abilities[i]!;
      if (slot.level < 1) continue;
      const def = slot.def;
      if (def.kind !== "ticking_area" && def.kind !== "aura") continue;
      if (def.kind === "ticking_area" && !slot.active) continue;
      const look = spellLook(def);
      if (look.sustain !== "vortex") continue;
      const radius = (def.params.radius?.[slot.level - 1] ?? 0) * hero.stats.areaScale * SCENE_SCALE;
      const aura = def.kind === "aura";
      this.vfx.vortex(now, x, z, radius, palette(look.element), aura ? k * 0.45 : k, aura ? 0.08 : 0.5);
    }
    if (player.shieldTicks > 0) {
      const footprint = 2 * hero.stats.collision * 1.4 * SCENE_SCALE;
      this.vfx.shieldDome(x, footprint * 0.5, z, footprint * 1.6, this.shieldPalette, k);
      if (p === 0) {
        const castle = run.castle;
        this.vfx.shieldDome(castle.x * SCENE_SCALE, 0, -castle.y * SCENE_SCALE, 2 * castle.radius * 1.3 * SCENE_SCALE, this.shieldPalette, k * 0.8);
      }
    }
  }

  /** Every flying projectile as an orb of its spell's element, interpolated between steps. */
  private flying(run: Run, alpha: number, now: number): void {
    const { projectiles } = run;
    for (let i = 0; i < projectiles.capacity; i++) {
      if (projectiles.alive[i] === 0) continue;
      const player = projectiles.owner[i]!;
      const owner = run.players[player] ?? run.players[0]!;
      const look = this.lookAt(owner, projectiles.ability[i]!);
      const pal = look ? palette(look.element) : this.heroPalettes[0]!;
      const x = projectiles.prevX[i]! + (projectiles.x[i]! - projectiles.prevX[i]!) * alpha;
      const y = projectiles.prevY[i]! + (projectiles.y[i]! - projectiles.prevY[i]!) * alpha;
      this.vfx.orb(now, x * SCENE_SCALE, -y * SCENE_SCALE, ORB_SIZE * (look?.scale ?? 1), pal, this.brightness(player), 0.6);
    }
  }
}

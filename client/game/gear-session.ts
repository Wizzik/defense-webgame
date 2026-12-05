import type { GameData, Rarity, RoleTag, SlotType } from "../../data/schema";
import {
  applyDrop, canSalvage, type Drop, type DropCourse, emptySave, equip, grantNamed, parseSave, rollCrisisDrop, rollDrop, salvage,
  rolledAsItem, rolledRecord, type SaveData, takeBank, toLoadout, unequip, unequipAll,
} from "../../meta";
import { levelAtPower, type LoadoutEntry, Rng, rollItem, type SlotId } from "../../sim";
import type { SaveBackend } from "./save-store";

/**
 * The player's gear while the page is open: the collection and the dolls (`save`), the drops of the current run,
 * and the writing of every change to the backend. With `persistent` false nothing is written (a debugging
 * session, a browser without storage, or a write that failed).
 */
export class GearSession {
  save: SaveData;
  persistent: boolean;
  /** What the bosses of the current run dropped, in order. */
  drops: Drop[] = [];
  /** Entries of the stored data that did not fit the game data and were left out. */
  readonly droppedOnLoad: number;
  private readonly data: GameData;
  private readonly backend: SaveBackend | null;
  private pending: Promise<void> = Promise.resolve();

  private constructor(data: GameData, backend: SaveBackend | null, save: SaveData, persistent: boolean, dropped: number) {
    this.data = data;
    this.backend = backend;
    this.save = save;
    this.persistent = persistent;
    this.droppedOnLoad = dropped;
  }

  /** Reads the stored gear. A missing backend or one that cannot be read gives an empty collection that is not saved. */
  static async load(data: GameData, backend: SaveBackend | null, options: { persistent?: boolean } = {}): Promise<GearSession> {
    if (!backend) return new GearSession(data, null, emptySave(), false, 0);
    try {
      const { save, dropped } = parseSave(await backend.read(), data);
      return new GearSession(data, backend, save, options.persistent ?? true, dropped);
    } catch {
      return new GearSession(data, backend, emptySave(), false, 0);
    }
  }

  /** Resolves when everything changed so far is written (or the writing gave up). */
  flushed(): Promise<void> {
    return this.pending;
  }

  private commit(save: SaveData): void {
    if (save === this.save) return;
    this.save = save;
    if (!this.persistent || !this.backend) return;
    const backend = this.backend;
    this.pending = this.pending
      .then(() => backend.write(save))
      .catch(() => {
        this.persistent = false;
      });
  }

  /** A new run starts: its list of drops is empty. */
  startRun(): void {
    this.drops = [];
  }

  /** A boss fell: its drop goes into the collection at once, so it is kept even when the run is lost. */
  onBossDeath(bossId: string, seed: number, order: number, magicFind: number, course: DropCourse = {}): Drop {
    const drop = rollDrop(this.data, this.save, bossId, seed, order, magicFind, course);
    this.drops.push(drop);
    this.commit(applyDrop(this.save, drop));
    return drop;
  }

  /** A crisis was done (crisis step 5): its item goes into the collection at once, like a boss's drop. */
  onCrisisDone(seed: number, index: number, magicFind: number, course: DropCourse = {}): Drop {
    const drop = rollCrisisDrop(this.data, this.save, seed, index, magicFind, course);
    this.drops.push(drop);
    this.commit(applyDrop(this.save, drop));
    return drop;
  }

  loadout(heroId: string): LoadoutEntry[] {
    return toLoadout(this.save, this.data, heroId);
  }

  /** Puts the collection's record `uid` on a hero's doll. */
  equip(heroId: string, uid: number): void {
    this.commit(equip(this.save, this.data, heroId, uid));
  }

  unequip(heroId: string, slot: SlotId): void {
    this.commit(unequip(this.save, heroId, slot));
  }

  /** Takes every item off this hero's doll, or off every doll with null. */
  unequipAll(heroId: string | null): void {
    this.commit(unequipAll(this.save, heroId));
  }

  /** Salvages the item `uid`, named or random (meta/salvage.ts); returns whether it was salvaged. */
  salvage(uid: number): boolean {
    if (!canSalvage(this.save, uid)) return false;
    this.commit(salvage(this.data, this.save, uid));
    return true;
  }

  /** A solo run starts: it takes the whole bank, which is empty afterwards. */
  takeBank(): number {
    const { save, gold } = takeBank(this.save);
    this.commit(save);
    return gold;
  }

  /** For debugging: puts a named item into the collection at a level (clamped to the top level). Unknown items are ignored. */
  grant(itemId: string, level: number): void {
    this.commit(grantNamed(this.save, this.data, itemId, level));
  }

  /**
   * For debugging: rolls a random item of a slot type, rarity and item power for a hero's primary attribute (seeded
   * by the collection's next uid) and puts it into the collection at the level of that power; returns its uid.
   */
  grantRolled(slotType: SlotType, rarity: Rarity, power: number, primary: RoleTag): number {
    const uid = this.save.nextUid;
    const rolled = rollItem(this.data, new Rng(uid * 7919 + 1), slotType, rarity, power, primary);
    const level = levelAtPower(this.data, power);
    this.commit(applyDrop(this.save, { kind: "rolled", item: rolledAsItem(this.data, rolled), level, record: rolledRecord(this.data, uid, rolled, level) }));
    return uid;
  }

  /** For debugging: an empty collection and empty dolls. */
  clear(): void {
    this.commit(emptySave());
  }

  /** The save as text for a file. */
  exportText(): string {
    return JSON.stringify(this.save, null, 2);
  }

  /**
   * Replaces the gear by an exported file's text. Text that is not a save of version 1 or 2, or a save without a
   * single item this game knows, is refused and nothing changes; entries of a save that do not fit the game data are left out and counted in `dropped`.
   */
  importText(text: string): { ok: true; dropped: number } | { ok: false; reason: "invalid" } {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, reason: "invalid" };
    }
    if (typeof raw !== "object" || raw === null || ![1, 2].includes((raw as { version?: unknown }).version as number)) {
      return { ok: false, reason: "invalid" };
    }
    const { save, dropped } = parseSave(raw, this.data);
    // a file with no item this game knows is someone else's file: it must not replace the collection
    if (save.items.length === 0) return { ok: false, reason: "invalid" };
    this.commit(save);
    return { ok: true, dropped };
  }
}

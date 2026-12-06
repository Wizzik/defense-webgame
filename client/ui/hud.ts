import { playerKills } from "./party-meter-lines";
import {
  chestPrice, EventKind, isEmptySlot, passiveSlotRange, sharedSlotRange, TICKS_PER_SECOND, type Run, ULTIMATE_SLOT,
  xpToNext,
  runMagicFind,
  hazardPending,
  inThicket,
  poolAt,
  WeatherPhase,
  maxDashCharges,
  BuildJob,
  repairPrice,
  fortifyPrice,
  barricadeMaxHp,
  upgradeLevel,
  upgradeCount,
  upgradePrice,
  siteReach,
  siteX,
  siteY,
  TowerKind,
} from "../../sim";
import { enemyName } from "./boss-name";
import { abilityIconSvg } from "./ability-icons";
import { AbilityTooltipView, abilityTooltip } from "./ability-tooltip";
import { Announcer } from "./announcer";
import { CrisisHud } from "./crisis-hud";
import { BossBar } from "./boss-bar";
import { GateBars } from "./gate-bars";
import { PingWheelView } from "./ping-wheel";
import type { PingWheel } from "../game/keyboard";
import { BuffBar, type HazardCells } from "./buff-bar";
import { el, formatTime, setText } from "./dom";
import type { Drop } from "../../meta";
import { chestLootLine, dropLine } from "./drop-lines";
import { wornItem } from "./rolled-item";
import { type Lang, type MessageKey, t } from "./i18n";
import { gateName } from "./gate-name";

/** How long the news of a boss or of an enrage stays (a rush stays for its warning time). */
const ANNOUNCE_TICKS = 4 * TICKS_PER_SECOND;
/** The chill makes news at most this often. */
const CHILL_NEWS_TICKS = 20 * TICKS_PER_SECOND;
/** The castle counts as under attack for this long after a hit. */
const ATTACK_BANNER_TICKS = 2 * TICKS_PER_SECOND;
/** The inside counter turns amber and red at these counts (the spec's warning lines; only shown, crisis step 3). */
const INSIDE_AMBER = 25;
const INSIDE_RED = 40;

interface Bar {
  fill: HTMLElement;
  label: HTMLElement;
}

function bar(parent: HTMLElement, kind: string): Bar {
  const root = el("div", `bar ${kind}`, parent);
  const fill = el("div", "bar-fill", root);
  const label = el("span", "bar-label", root);
  return { fill, label };
}

function fraction(value: number, max: number): string {
  return `${Math.max(0, Math.min(1, max > 0 ? value / max : 0)) * 100}%`;
}

/** One cell of the ability bar: name, state line, cooldown bar, and for the ultimate a key and the auto switch. */
interface Cell {
  /** The ability slot it shows (-1 for the dash). */
  slot: number;
  root: HTMLElement;
  name: HTMLElement;
  state: HTMLElement;
  fill: HTMLElement;
  /** Ultimate only. */
  mode?: HTMLElement;
  /** The spell's icon; `shown` is the ability id it shows ("" for none). */
  icon: HTMLElement;
  shown: string;
}

function cell(parent: HTMLElement, slot: number, extra: string, key?: string, withMode = false): Cell {
  const root = el("div", `cell ${extra}`, parent);
  if (key) el("span", "cell-key", root, key);
  const icon = el("span", "cell-icon", root);
  const name = el("div", "cell-name", root);
  const state = el("div", "cell-state", root);
  const mode = withMode ? el("div", "cell-mode", root) : undefined;
  const track = el("div", "cell-track", root);
  const fill = el("div", "bar-fill", track);
  return { slot, root, name, state, fill, mode, icon, shown: "" };
}

/** A small cell of the passive row: the glyph and the level; a muted frame while the slot is empty. */
interface PassiveCell {
  slot: number;
  root: HTMLElement;
  icon: HTMLElement;
  level: HTMLElement;
  /** The ability id the icon shows ("" for an empty slot). */
  shown: string;
}

/** In-run display: hero, time and phase, news line, boss bar, castle and kills, orb effects, ability bar, castle-under-attack banner. */
export class Hud {
  private readonly root: HTMLElement;
  /** The left column (hero bars, gold, gates); the co-op team list flows under them in it. */
  readonly left: HTMLElement;
  private readonly heroHp: Bar;
  private readonly heroXp: Bar;
  private readonly gold: HTMLElement;
  private readonly time: HTMLElement;
  private readonly phase: HTMLElement;
  private readonly castle: Bar;
  private readonly kills: HTMLElement;
  /** Crisis step 3: the weighted count of enemies inside the ring wall and the gates' barricades. */
  private readonly inside: HTMLElement;
  private readonly gates: HTMLElement;
  /** Crisis step 4: what the hero can do at the site he stands at (repair, a tower) or the running job's progress. */
  private readonly buildPrompt: HTMLElement;
  private readonly cells: Cell[] = [];
  private readonly passives: PassiveCell[] = [];
  private readonly abilityRow: HTMLElement;
  private readonly passiveRow: HTMLElement;
  /** Slot count the rows were built for (0 = not built yet). */
  private builtFor = 0;
  private dash!: Cell;
  private blink!: Cell;
  private readonly banner: HTMLElement;
  private readonly muteKey: HTMLElement;
  private readonly announce: HTMLElement;
  private readonly announcer = new Announcer();
  private readonly bossBar: BossBar;
  /** Petr 2026-12-05: the gates' hp as green bars in the left column. */
  private readonly gateBars: GateBars;
  private readonly buffBar: BuffBar;
  private thicketRun: Run | null = null;
  private readonly hazardCells: HazardCells = {
    stormTicks: 0, sandTicks: 0, inThicket: false, snowTicks: 0, chilled: false, meteorTicks: 0, inFire: false,
  };
  /** The tick the chill was last announced; the news names it at most every CHILL_NEWS_TICKS. */
  private chillNewsAt = -Infinity;
  private lastRun: Run | null = null;
  private readonly abilityTip: AbilityTooltipView;
  /** The slot and cell under the pointer in the ability bar or the passive row (-1: none). */
  private hoverSlot = -1;
  private hoverCell: HTMLElement | null = null;
  /** What a boss that just fell dropped (boss id, its order in the run); main.ts sets it. */
  /** The drop of a fallen boss; `magicFind` is the hero's magic find at that moment. */
  dropFor: ((bossId: string, order: number, magicFind: number) => Drop) | null = null;
  /** The item of the `index`-th crisis done in the run (crisis step 5); main.ts sets it. */
  crisisDrop: ((index: number) => Drop) | null = null;
  /** Whether the ping list shows (G held); main.ts sets it. */
  pingMenu: () => boolean = () => false;
  /** The open ping wheel (G held) or null; main.ts sets it. */
  pingWheel: () => PingWheel | null = () => null;
  private readonly wheel: PingWheelView;
  private readonly crisis: CrisisHud;
  /** Called with the rarity class ("rarity-legendary", "rarity-mythic") of a top-rarity drop or chest pick. */
  onLoot: ((tone: string) => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root = el("div", "hud", parent);
    const left = el("div", "hud-corner hud-left", this.root);
    this.left = left;
    this.heroHp = bar(left, "hp");
    this.heroXp = bar(left, "xp");
    this.gold = el("div", "hud-gold", left);
    this.gold.id = "hud-gold";
    this.gateBars = new GateBars(left);
    const center = el("div", "hud-center", this.root);
    this.time = el("div", "hud-time", center);
    this.phase = el("div", "hud-phase", center);
    this.announce = el("div", "hud-announce", center);
    this.announce.id = "announce";
    this.announce.hidden = true;
    this.bossBar = new BossBar(center);
    this.banner = el("div", "hud-banner", center);
    this.buildPrompt = el("div", "hud-build", center);
    this.buildPrompt.id = "hud-build";
    this.buildPrompt.hidden = true;
    this.crisis = new CrisisHud(center);
    this.wheel = new PingWheelView(this.root);
    const right = el("div", "hud-corner hud-right", this.root);
    this.castle = bar(right, "castle");
    this.inside = el("div", "hud-inside", right);
    this.inside.id = "hud-inside";
    this.gates = el("div", "hud-gates", right);
    this.kills = el("div", "hud-kills", right);
    this.muteKey = el("div", "hud-mute", right);
    const abilities = el("div", "hud-abilities", this.root);
    abilities.id = "hud-abilities";
    this.buffBar = new BuffBar(abilities);
    this.abilityRow = el("div", "hud-ability-row", abilities);
    this.passiveRow = el("div", "hud-passive-row", abilities);
    this.abilityTip = new AbilityTooltipView(parent);
  }

  /**
   * Builds the rows for the slots of `run`: the signature spells, the shared spells and the ultimate (with R and
   * the auto switch), then the dash; under them the passives.
   */
  private build(run: Run): void {
    if (this.builtFor === run.abilities.length) return;
    this.builtFor = run.abilities.length;
    this.cells.length = 0;
    this.passives.length = 0;
    this.abilityRow.replaceChildren();
    this.passiveRow.replaceChildren();
    const [sharedFirst, sharedEnd] = sharedSlotRange(run);
    const order: number[] = [];
    for (let i = 0; i < ULTIMATE_SLOT; i++) order.push(i);
    for (let i = sharedFirst; i < sharedEnd; i++) order.push(i);
    order.push(ULTIMATE_SLOT);
    for (const slot of order) {
      const ultimate = slot === ULTIMATE_SLOT;
      const extra = ultimate ? "ultimate" : slot >= sharedFirst ? "spell shared" : "spell";
      const view = cell(this.abilityRow, slot, extra, ultimate ? "R" : undefined, ultimate);
      view.root.dataset.slot = String(slot);
      this.hoverable(view.root, slot);
      this.cells.push(view);
    }
    this.dash = cell(this.abilityRow, -1, "dash");
    this.blink = cell(this.abilityRow, -1, "dash blink", "F");
    const [passiveFirst, passiveEnd] = passiveSlotRange(run);
    for (let slot = passiveFirst; slot < passiveEnd; slot++) {
      const root = el("div", "passive-cell empty", this.passiveRow);
      root.dataset.slot = String(slot);
      this.hoverable(root, slot);
      const icon = el("span", "passive-icon", root);
      const level = el("span", "passive-level", root);
      this.passives.push({ slot, root, icon, level, shown: "" });
    }
  }

  /** Shows the spell's tooltip while the pointer rests on its cell (Petr 2026-11-26: level and values). */
  private hoverable(root: HTMLElement, slot: number): void {
    root.addEventListener("pointerenter", () => {
      this.hoverSlot = slot;
      this.hoverCell = root;
    });
    root.addEventListener("pointerleave", () => {
      if (this.hoverCell !== root) return;
      this.hoverSlot = -1;
      this.hoverCell = null;
      this.abilityTip.hide();
    });
  }

  private updateTooltip(run: Run, lang: Lang): void {
    const info = this.hoverSlot >= 0 && this.hoverCell !== null ? abilityTooltip(run, this.hoverSlot, lang) : null;
    if (info === null || this.hoverCell === null) this.abilityTip.hide();
    else this.abilityTip.show(this.hoverCell, info);
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
    if (!visible) this.abilityTip.hide();
  }

  /** After every simulation step: ages the news line and reads the events that make news. */
  onEvents(run: Run, lang: Lang): void {
    this.sync(run);
    this.announcer.step();
    // a thicket world names its brakes once, in the first step of a run
    if (run !== this.thicketRun) {
      this.thicketRun = run;
      if (run.data.worlds[run.world - 1]!.hazard.kind === "thicket") this.announcer.push(t(lang, "announce.thicket"), ANNOUNCE_TICKS);
    }
    const { events } = run;
    let faction = "";
    for (let i = 0; i < events.count; i++) {
      const kind = events.kind[i];
      if (this.crisis.onEvent(run, i, lang, this.announcer, this.crisisDrop, this.onLoot)) continue;
      if (kind === EventKind.RushWarning) {
        this.announcer.push(t(lang, "announce.rush"), Math.round(events.value[i]! * TICKS_PER_SECOND));
      } else if (kind === EventKind.BossSpawn) {
        const name = enemyName(run.data, run.world, events.value[i]!, lang);
        this.announcer.push(t(lang, "announce.boss", { name }), ANNOUNCE_TICKS);
      } else if (kind === EventKind.BossDeath && this.dropFor) {
        const line = dropLine(lang, this.dropFor(run.data.enemies[events.a[i]!]!.id, events.value[i]!, runMagicFind(run)));
        this.announcer.push(line.text, ANNOUNCE_TICKS, line.tone);
        this.loot(line.tone);
      } else if (kind === EventKind.ChestPick) {
        // the picker's slot holds the item now (a rolled one has no index in data.items)
        const picker = run.players[events.player[i]!] ?? run.players[0]!;
        const line = chestLootLine(lang, wornItem(run.data, picker.gear, events.a[i]!), events.v[i]!);
        if (line) {
          this.announcer.push(line.text, ANNOUNCE_TICKS, line.tone);
          this.loot(line.tone);
        }
      } else if (kind === EventKind.HazardWave) {
        // the storm's (or the meteors') first wave (u = 0), a weather's warning and the local hero's chill; a
        // weather's start and end stay quiet
        const u = events.u[i]!;
        const hazard = run.data.worlds[run.world - 1]!.hazard;
        if (u === 0) this.announcer.push(t(lang, hazard.kind === "meteors" ? "announce.meteors" : "announce.storm"), ANNOUNCE_TICKS);
        else if (u === WeatherPhase.Warn) {
          const snow = hazard.kind === "weather" && hazard.effect === "snow";
          this.announcer.push(t(lang, snow ? "announce.blizzard" : "announce.sand"), ANNOUNCE_TICKS);
        } else if (u === WeatherPhase.Chill && events.player[i] === run.current && run.tick - this.chillNewsAt >= CHILL_NEWS_TICKS) {
          this.chillNewsAt = run.tick;
          this.announcer.push(t(lang, "announce.chill"), ANNOUNCE_TICKS);
        }
      } else if (kind === EventKind.Faction) {
        faction = run.data.rules.factions[events.a[i]!]!.id;
      } else if (kind === EventKind.BarricadeBroken) {
        const gate = gateName(run, lang, events.a[i]!);
        this.announcer.push(t(lang, "announce.barricadeBroken", { gate }), ANNOUNCE_TICKS);
      } else if (kind === EventKind.Enrage) {
        const name = enemyName(run.data, run.world, run.finalBossType, lang);
        this.announcer.push(t(lang, "announce.enrage", { name }), ANNOUNCE_TICKS);
      } else if (kind === EventKind.BossPhase) {
        const name = enemyName(run.data, run.world, events.value[i]!, lang);
        this.announcer.push(t(lang, "announce.bossPhase", { name }), ANNOUNCE_TICKS);
      }
    }
    // a new faction waits behind the news of its step (a boss comes in the same step at 4:10 and 8:20)
    if (faction !== "" && faction !== "human") this.announcer.queue(t(lang, `announce.faction.${faction}` as MessageKey), ANNOUNCE_TICKS);
  }

  private updateBuildPrompt(run: Run, lang: Lang): void {
    const b = run.build;
    const { hero } = run;
    let text = "";
    for (let s = 0; s < b.sites && text === "" && hero.hp > 0; s++) {
      const dx = hero.x - siteX(run, s);
      const dy = hero.y - siteY(run, s);
      const reach = siteReach(run, s);
      if (dx * dx + dy * dy > reach * reach) continue;
      const tower = s >= b.gates;
      const g = tower ? s - b.gates : s;
      const job = b.job[s]!;
      if (job !== BuildJob.None) {
        const what = job === BuildJob.Repair ? t(lang, "hud.build.repairing")
          : job === BuildJob.Fortify ? t(lang, "hud.build.fortifying", { n: run.walls.level[g]! + 1 })
          : job >= BuildJob.Upgrade ? t(lang, "hud.build.upgrading", { what: upgradeName(lang, b.tower[g]!, job - BuildJob.Upgrade) })
            : t(lang, `hud.build.tower.${job}` as MessageKey);
        text = t(lang, "hud.build.working", { what, n: Math.floor(b.progress[s]! * 100) });
      } else if (!tower) {
        // the repair (E) and the barricade's upgrade (1, Petr 2026-12-05)
        const price = repairPrice(run, g);
        const lines: string[] = [];
        if (price > 0) lines.push(t(lang, "hud.build.repair", { gold: price }));
        const fortify = fortifyPrice(run, g);
        const rule = run.data.rules.build.barricadeUpgrades;
        if (fortify > 0 && rule !== undefined) {
          lines.push(t(lang, "hud.build.fortify", {
            n: run.walls.level[g]! + 1, max: rule.max, hp: Math.round(rule.hpShare * 100), gold: fortify,
          }));
        }
        text = lines.join(" · ");
      } else if (b.tower[g] === TowerKind.None) {
        const { towers } = run.data.rules.build;
        text = t(lang, "hud.build.towers", { f: towers.frost.cost, l: towers.lightning.cost, b: towers.ballista.cost });
      } else {
        // crisis step 8: the upgrades left, or the ones taken
        const tower = t(lang, `hud.build.tower.${b.tower[g]}` as MessageKey);
        const price = upgradePrice(run, g);
        const keys = ["", "1", "2", "3"];
        const options: string[] = [];
        const taken: string[] = [];
        for (let o = 1; o <= 3; o++) {
          const name = upgradeName(lang, b.tower[g]!, o);
          const level = upgradeLevel(run, g, o);
          const shown = level > 0 ? `${name} ${level}` : name;
          if (level > 0) taken.push(shown);
          options.push(`${keys[o]} ${shown}`);
        }
        const max = run.data.rules.build.upgrades.max;
        text = price > 0
          ? t(lang, "hud.build.upgrades", { tower, n: upgradeCount(run, g) + 1, max, gold: price, options: options.join(" · ") })
          : t(lang, "hud.build.upgraded", { tower, taken: taken.join(", ") });
      }
    }
    setText(this.buildPrompt, text);
    this.buildPrompt.hidden = text === "";
  }

  private loot(tone: string): void {
    if (tone === "rarity-legendary" || tone === "rarity-mythic") this.onLoot?.(tone);
  }

  /** A new run starts with no news. */
  private sync(run: Run): void {
    if (run === this.lastRun) return;
    this.lastRun = run;
    this.announcer.clear();
  }

  update(run: Run, lang: Lang): void {
    this.sync(run);
    this.updateTooltip(run, lang);
    const { hero, castle, data } = run;
    setText(this.heroHp.label, `${Math.max(0, Math.ceil(hero.hp))} / ${Math.round(hero.stats.maxHp)}`);
    this.heroHp.fill.style.width = fraction(hero.hp, hero.stats.maxHp);
    const next = xpToNext(data.rules, hero.level);
    setText(this.heroXp.label, `${t(lang, "hud.level", { n: hero.level })}  ${Math.floor(hero.xp)} / ${next}`);
    this.heroXp.fill.style.width = fraction(hero.xp, next);
    setText(this.gold, `${t(lang, "hud.gold", { n: run.gold })} · ${t(lang, "hud.chestPrice", { n: chestPrice(run) })}`);

    const total = Math.round(run.durationTicks / TICKS_PER_SECOND);
    setText(this.time, `${formatTime(run.timeSeconds)} / ${formatTime(total)}`);
    setText(
      this.phase,
      run.inFinale ? t(lang, "hud.finale") : t(lang, "hud.phase", { n: run.phaseIndex + 1, total: data.rules.phases.length }),
    );
    const news = this.announcer.text;
    setText(this.announce, news);
    const tone = this.announcer.tone;
    if (this.announce.dataset.tone !== tone) {
      this.announce.dataset.tone = tone;
      this.announce.className = tone === "" ? "hud-announce" : `hud-announce loot ${tone}`;
    }
    this.announce.hidden = news === "";
    this.bossBar.update(run, lang);
    this.gateBars.update(run, lang);
    const attacked = castle.lastHitTick >= 0 && run.tick - castle.lastHitTick <= ATTACK_BANNER_TICKS;
    let barricadeHit = false;
    for (let b = 0; b < run.walls.count; b++) {
      const hit = run.walls.lastHitTick[b]!;
      // only a barricade below half its hp: the gates are under attack most of the run
      if (run.walls.hp[b]! > 0 && run.walls.hp[b]! < barricadeMaxHp(run, b) / 2 && hit >= 0 && run.tick - hit <= ATTACK_BANNER_TICKS) barricadeHit = true;
    }
    setText(this.banner, attacked ? t(lang, "hud.castleAttacked") : barricadeHit ? t(lang, "hud.barricadeAttacked") : "");
    this.banner.hidden = !attacked && !barricadeHit;

    setText(this.castle.label, `${t(lang, "hud.castle")} ${Math.max(0, Math.ceil(castle.hp))} / ${castle.maxHp}`);
    this.castle.fill.style.width = fraction(castle.hp, castle.maxHp);
    setText(this.muteKey, `${t(lang, "gear.key")} · ${t(lang, "settings.key")} · ${t(lang, "meter.key")} · ${t(lang, "hud.muteKey")}`);
    // Petr 2026-12-05: each player sees his own kills, then the team's
    setText(this.kills, t(lang, "hud.kills", { n: playerKills(run.players[run.current]!), team: run.stats.kills }));
    const { walls } = run;
    this.inside.hidden = walls.count === 0;
    // world 1's line (north, east, west); other castles show only the gates' bars
    this.gates.hidden = walls.count !== 3 || run.world !== 1;
    if (walls.count > 0) {
      setText(this.inside, t(lang, "hud.inside", { n: walls.inside }));
      const tone = walls.inside >= INSIDE_RED ? "red" : walls.inside >= INSIDE_AMBER ? "amber" : "";
      if (this.inside.dataset.tone !== tone) this.inside.dataset.tone = tone;
    }
    if (!this.gates.hidden) {
      const gate = (b: number): string => walls.hp[b]! <= 0 ? t(lang, "hud.gateBroken") : `${Math.ceil((walls.hp[b]! / barricadeMaxHp(run, b)) * 100)} %`;
      setText(this.gates, t(lang, "hud.gates", { n: gate(0), e: gate(1), w: gate(2) }));
    }

    this.updateBuildPrompt(run, lang);
    this.crisis.update(run, lang, this.pingMenu());
    this.wheel.update(this.pingWheel(), lang, run.players.some((p) => p.companion));

    const hazard = run.data.worlds[run.world - 1]!.hazard;
    const pending = hazardPending(run);
    const snow = hazard.kind === "weather" && hazard.effect === "snow";
    this.hazardCells.stormTicks = hazard.kind === "meteors" ? 0 : pending;
    this.hazardCells.meteorTicks = hazard.kind === "meteors" ? pending : 0;
    this.hazardCells.sandTicks = snow ? 0 : run.hazard.weatherTicks;
    this.hazardCells.snowTicks = snow ? run.hazard.weatherTicks : 0;
    this.hazardCells.inThicket = inThicket(run.map, run.hero.x, run.hero.y);
    this.hazardCells.chilled = run.players[run.current]!.chilled;
    this.hazardCells.inFire = poolAt(run, run.hero.x, run.hero.y, 0) >= 0;
    this.buffBar.update(run.buffs, run.hero, lang, this.hazardCells);
    this.updateAbilities(run, lang);
  }
  private updateAbilities(run: Run, lang: Lang): void {
    this.build(run);
    for (let i = 0; i < this.cells.length; i++) {
      const view = this.cells[i]!;
      const slot = run.abilities[view.slot]!;
      const learned = slot.level >= 1;
      const empty = isEmptySlot(slot);
      view.root.classList.toggle("dim", !learned);
      view.root.classList.toggle("empty", empty);
      // a charged empowered strike (an armed on_hit ability) lights the frame
      view.root.classList.toggle("charged", learned && slot.def.kind === "on_hit" && slot.active);
      setText(view.name, empty ? t(lang, "hud.emptySlot") : slot.def.name[lang]);
      const iconId = empty ? "" : slot.def.id;
      if (view.shown !== iconId) {
        view.shown = iconId;
        view.icon.innerHTML = iconId ? abilityIconSvg(iconId) : "";
      }
      if (!learned) {
        setText(view.state, empty ? "" : t(lang, "hud.notLearned"));
        view.fill.style.width = "0%";
      } else {
        const ready = slot.cooldown <= 0;
        const base = slot.def.cooldown[slot.level - 1]! * run.hero.stats.cooldownScale * TICKS_PER_SECOND;
        setText(
          view.state,
          `${t(lang, "hud.level", { n: slot.level })} · ${
            ready ? t(lang, "hud.ready") : `${(slot.cooldown / TICKS_PER_SECOND).toFixed(1)} s`
          }`,
        );
        view.fill.style.width = ready ? "100%" : fraction(base - slot.cooldown, base);
      }
      if (view.mode) {
        setText(
          view.mode,
          `${t(lang, run.ultimateAuto ? "hud.auto" : "hud.manual")} · ${t(lang, "hud.toggleKey")}`,
        );
      }
    }
    for (const view of this.passives) {
      const slot = run.abilities[view.slot]!;
      const empty = isEmptySlot(slot);
      if (view.shown !== slot.def.id) {
        view.shown = slot.def.id;
        view.icon.innerHTML = empty ? "" : abilityIconSvg(slot.def.id);
        view.root.classList.toggle("empty", empty);
      }
      setText(view.level, empty ? "" : String(slot.level));
      const title = empty ? t(lang, "hud.emptySlot") : `${slot.def.name[lang]} · ${t(lang, "hud.level", { n: slot.level })}`;
      if (view.root.title !== title) view.root.title = title;
    }
    const { hero } = run;
    const { dash, blink } = run.data.rules.hero;
    const total = Math.round(dash.cooldownSeconds * TICKS_PER_SECOND);
    const most = maxDashCharges(run);
    setText(this.dash.name, t(lang, "hud.dash"));
    // with charges: "2 / 3 · 1.4 s" while one refills
    const refill = hero.dashCooldown > 0 ? `${(hero.dashCooldown / TICKS_PER_SECOND).toFixed(1)} s` : "";
    const charges = most > 1 ? `${hero.dashCharges} / ${most}` : "";
    setText(
      this.dash.state,
      most > 1
        ? (refill ? `${charges} · ${refill}` : charges)
        : hero.dashCharges > 0 ? t(lang, "hud.ready") : refill,
    );
    this.dash.fill.style.width = hero.dashCooldown <= 0 ? "100%" : fraction(total - hero.dashCooldown, total);

    // the blink (F) from its level; before it the cell says when it comes
    const blinkTotal = Math.round(blink.cooldownSeconds * TICKS_PER_SECOND);
    setText(this.blink.name, t(lang, "hud.blink"));
    const open = hero.level >= blink.fromLevel;
    this.blink.root.classList.toggle("locked", !open);
    setText(
      this.blink.state,
      !open ? t(lang, "hud.blinkAt", { n: blink.fromLevel })
        : hero.blinkCooldown <= 0 ? t(lang, "hud.ready") : `${(hero.blinkCooldown / TICKS_PER_SECOND).toFixed(1)} s`,
    );
    this.blink.fill.style.width = !open ? "0%" : hero.blinkCooldown <= 0 ? "100%"
      : fraction(blinkTotal - hero.blinkCooldown, blinkTotal);
  }
}

/** The name of upgrade `option` (1-3) of a tower of `kind` (crisis step 8): power, speed or the kind's special. */
function upgradeName(lang: Lang, kind: number, option: number): string {
  return option === 3 ? t(lang, `hud.upgrade.special.${kind}` as MessageKey) : t(lang, `hud.upgrade.${option}` as MessageKey);
}

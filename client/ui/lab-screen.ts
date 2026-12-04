import { DIFFICULTY_IDS, type DifficultyId, type GameData } from "../../data/schema";
import { LAB_MAX_COUNT, LAB_MAX_LEVEL, LAB_SECONDS, measureLab, type LabResult, type LabSetup, type LoadoutEntry } from "../../sim";
import { el, setText } from "./dom";
import { type Lang, type MessageKey, t } from "./i18n";
import { labAbilityRows, labChange, labRows, labTime } from "./lab-lines";
import { applyTrial, clampTrial, type LabTrial } from "./lab-trial";

const TRIAL_KEYS: readonly (keyof LabTrial)[] = ["spellDamage", "spellCooldown", "heroHp", "enemyHp", "enemyDamage"];

/**
 * The Lab of the menu (crisis rebuild step 1): pick a hero, his level, spells and gear, an enemy and a count;
 * Measure runs sim/lab/measure.ts on the game data (with trial changes on a copy) and shows DPS per source, the
 * spells' cooldown, range and area, and the kill and death times. Keep as A keeps a result to compare with.
 * Nothing is stored. Changing a control after a measurement marks the result stale.
 */
export class LabScreen {
  private readonly root: HTMLElement;
  private readonly data: GameData;
  private readonly loadoutFor: (hero: string) => readonly LoadoutEntry[];
  private readonly onClose: () => void;
  private lang: Lang = "en";
  private readonly controls: HTMLElement;
  private readonly result: HTMLElement;
  private readonly status: HTMLElement;
  private readonly output: HTMLElement;
  private readonly hero: HTMLSelectElement;
  private readonly level: HTMLInputElement;
  private readonly spells: HTMLElement;
  private readonly useGear: HTMLInputElement;
  private readonly enemy: HTMLSelectElement;
  private readonly count: HTMLInputElement;
  private readonly phase: HTMLInputElement;
  private readonly difficulty: HTMLSelectElement;
  private readonly trial = new Map<keyof LabTrial, HTMLInputElement>();
  private readonly back: HTMLButtonElement;
  private readonly measureButton: HTMLButtonElement;
  private readonly keepButton: HTMLButtonElement;
  /** Selects of the shown hero's spells: [ability select or null for his own spell, level select]. */
  private spellRows: { id: HTMLSelectElement | null; ownId: string; level: HTMLSelectElement }[] = [];
  private last: LabResult | null = null;
  private kept: LabResult | null = null;
  private measuring = false;

  constructor(parent: HTMLElement, deps: { data: GameData; loadoutFor(hero: string): readonly LoadoutEntry[]; onClose(): void }) {
    this.data = deps.data;
    this.loadoutFor = deps.loadoutFor;
    this.onClose = deps.onClose;
    this.root = el("div", "screen lab-screen", parent);
    this.root.id = "lab-screen";
    this.root.hidden = true;
    const frame = el("div", "gear-frame wide lab-frame", this.root);
    el("h2", "gear-title lab-title", frame).dataset.key = "lab.title";
    el("p", "lab-intro", frame).dataset.key = "lab.intro";
    this.controls = el("div", "lab-controls", frame);
    this.hero = this.select("lab.hero", "lab-hero");
    this.hero.addEventListener("change", () => this.buildSpells());
    this.level = this.number("lab.level", "lab-level", 1, LAB_MAX_LEVEL, 1);
    this.useGear = el("input", "", this.field("lab.useGear"));
    this.useGear.type = "checkbox";
    this.useGear.id = "lab-gear";
    this.enemy = this.select("lab.enemy", "lab-enemy");
    for (const e of this.data.enemies) {
      const option = el("option", "", this.enemy);
      option.value = e.id;
    }
    this.enemy.value = this.data.enemies.find((e) => !e.boss)?.id ?? this.data.enemies[0]!.id;
    this.count = this.number("lab.count", "lab-count", 1, LAB_MAX_COUNT, 10);
    this.phase = this.number("lab.phase", "lab-phase", 1, this.data.rules.phases.length, 1);
    this.difficulty = this.select("lab.difficulty", "lab-difficulty");
    for (const d of DIFFICULTY_IDS) el("option", "", this.difficulty).value = d;
    this.spells = el("div", "lab-spells", frame);
    const trial = el("div", "lab-trial", frame);
    el("p", "lab-label", trial).dataset.key = "lab.trial";
    const trialRow = el("div", "lab-controls", trial);
    for (const key of TRIAL_KEYS) {
      const label = el("label", "lab-field", trialRow);
      el("span", "", label).dataset.key = `lab.trial.${key}`;
      const input = el("input", "", label);
      input.type = "number";
      input.min = "0.1";
      input.max = "10";
      input.step = "0.05";
      input.value = "1";
      input.id = `lab-trial-${key}`;
      this.trial.set(key, input);
    }
    const buttons = el("div", "lab-buttons", frame);
    this.measureButton = el("button", "button primary", buttons);
    this.measureButton.id = "lab-measure";
    this.measureButton.dataset.key = "lab.measure";
    this.measureButton.addEventListener("click", () => this.measure());
    this.keepButton = el("button", "button", buttons);
    this.keepButton.id = "lab-keep";
    this.keepButton.dataset.key = "lab.keep";
    this.keepButton.addEventListener("click", () => {
      this.kept = this.last;
      this.render();
    });
    this.back = el("button", "button", buttons);
    this.back.id = "lab-back";
    this.back.dataset.key = "lab.back";
    this.back.addEventListener("click", () => this.close());
    this.result = el("div", "lab-result", frame);
    this.result.id = "lab-result";
    this.status = el("p", "lab-status", this.result);
    this.status.id = "lab-status";
    this.output = el("div", "lab-output", this.result);
    // any change of a control after a measurement makes its numbers old
    frame.addEventListener("change", (event) => this.changed(event));
    frame.addEventListener("input", (event) => this.changed(event));
    addEventListener("keydown", (event) => {
      if (event.code === "Escape" && this.isOpen) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(heroId: string, lang: Lang): void {
    this.lang = lang;
    for (const node of this.root.querySelectorAll<HTMLElement>("[data-key]")) node.textContent = t(lang, node.dataset.key as MessageKey);
    this.hero.replaceChildren();
    for (const h of this.data.heroes) {
      const option = el("option", "", this.hero, h.name[lang]);
      option.value = h.id;
    }
    this.hero.value = this.data.heroes.some((h) => h.id === heroId) ? heroId : this.data.heroes[0]!.id;
    for (const option of this.enemy.options) option.textContent = this.data.enemies.find((e) => e.id === option.value)!.name[lang];
    for (const option of this.difficulty.options) option.textContent = t(lang, `difficulty.${option.value as DifficultyId}`);
    this.buildSpells();
    this.root.hidden = false;
    this.render();
    this.measureButton.focus();
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    this.onClose();
  }

  private field(key: MessageKey): HTMLElement {
    const label = el("label", "lab-field", this.controls);
    el("span", "", label).dataset.key = key;
    return label;
  }

  private select(key: MessageKey, id: string): HTMLSelectElement {
    const select = el("select", "", this.field(key));
    select.id = id;
    return select;
  }

  private number(key: MessageKey, id: string, min: number, max: number, value: number): HTMLInputElement {
    const input = el("input", "", this.field(key));
    input.type = "number";
    input.id = id;
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    input.value = String(value);
    return input;
  }

  /** The chosen hero's three signature spells and ultimate, then two shared spells and four passives. */
  private buildSpells(): void {
    const lang = this.lang;
    const hero = this.data.heroes.find((h) => h.id === this.hero.value)!;
    this.spells.replaceChildren();
    el("p", "lab-label", this.spells, t(lang, "lab.spells"));
    const row = el("div", "lab-controls", this.spells);
    this.spellRows = [];
    const own = [...hero.signatureAbilities, hero.ultimate];
    own.forEach((id, k) => {
      const def = this.data.abilities.find((a) => a.id === id)!;
      const label = el("label", "lab-field", row);
      el("span", "", label, def.name[lang]);
      const level = this.levels(label, def.levels, 0);
      level.value = k === 0 ? "1" : "0";
      level.dataset.spell = id;
      this.spellRows.push({ id: null, ownId: id, level });
    });
    const { sharedSpells, passives, sharedSpellSlots, passiveSlots } = this.data.rules.progression;
    const pool = (ids: readonly string[], key: MessageKey, n: number) => {
      const label = el("label", "lab-field", row);
      el("span", "", label, t(lang, key, { n }));
      const pick = el("select", "", label);
      el("option", "", pick, t(lang, "lab.none")).value = "";
      for (const id of ids) el("option", "", pick, this.data.abilities.find((a) => a.id === id)!.name[lang]).value = id;
      const level = this.levels(label, Math.max(...ids.map((id) => this.data.abilities.find((a) => a.id === id)!.levels)), 1);
      this.spellRows.push({ id: pick, ownId: "", level });
    };
    for (let n = 1; n <= sharedSpellSlots; n++) pool(sharedSpells, "lab.shared", n);
    for (let n = 1; n <= passiveSlots; n++) pool(passives, "lab.passive", n);
  }

  private levels(parent: HTMLElement, top: number, from: number): HTMLSelectElement {
    const select = el("select", "", parent);
    for (let l = from; l <= top; l++) el("option", "", select, String(l)).value = String(l);
    return select;
  }

  /** The setup of the controls; a shared spell or passive picked twice counts once. */
  private setup(): LabSetup {
    const heroId = this.hero.value;
    const abilities: { id: string; level: number }[] = [];
    for (const row of this.spellRows) {
      const id = row.id === null ? row.ownId : row.id.value;
      if (id === "" || abilities.some((a) => a.id === id)) continue;
      const def = this.data.abilities.find((a) => a.id === id)!;
      abilities.push({ id, level: Math.min(def.levels, Number(row.level.value)) });
    }
    return {
      hero: heroId,
      level: Number(this.level.value),
      abilities,
      loadout: this.useGear.checked ? this.loadoutFor(heroId) : [],
      enemy: this.enemy.value,
      count: Number(this.count.value),
      phase: Number(this.phase.value),
      difficulty: this.difficulty.value as DifficultyId,
      seed: 1,
    };
  }

  private trialValues(): LabTrial {
    const out = {} as LabTrial;
    for (const key of TRIAL_KEYS) out[key] = clampTrial(Number(this.trial.get(key)!.value));
    return out;
  }

  /** Shows "Measuring..." first, then measures after the next frame has been drawn. */
  private measure(): void {
    if (this.measuring) return;
    this.measuring = true;
    this.result.classList.remove("stale");
    setText(this.status, t(this.lang, "lab.measuring"));
    requestAnimationFrame(() => setTimeout(() => {
      try {
        this.last = measureLab(applyTrial(this.data, this.trialValues()), this.setup());
        setText(this.status, "");
      } catch (error) {
        this.last = null;
        setText(this.status, t(this.lang, "lab.error", { message: error instanceof Error ? error.message : String(error) }));
      }
      this.measuring = false;
      this.render();
    }, 0));
  }

  private changed(event: Event): void {
    if (this.last === null || this.measuring || !(event.target instanceof HTMLElement)) return;
    if (!event.target.closest("input, select")) return;
    this.result.classList.add("stale");
    setText(this.status, t(this.lang, "lab.stale"));
  }

  private render(): void {
    const lang = this.lang;
    this.keepButton.disabled = this.last === null;
    this.output.replaceChildren();
    const r = this.last;
    if (r === null) return;
    const kept = this.kept;
    const summary: [MessageKey, string, number | null, number | null][] = [
      ["lab.dps", Math.round(r.dps).toString(), r.dps, kept?.dps ?? null],
      ["lab.firstKill", labTime(r.firstKill), r.firstKill, kept?.firstKill ?? null],
      ["lab.allKilled", labTime(r.allKilled), r.allKilled, kept?.allKilled ?? null],
      ["lab.heroDeath", labTime(r.heroDeath), r.heroDeath, kept?.heroDeath ?? null],
      ["lab.enemyHp", Math.round(r.enemyHp).toString(), r.enemyHp, kept?.enemyHp ?? null],
      ["lab.enemyDps", Math.round(r.enemyDps).toString(), r.enemyDps, kept?.enemyDps ?? null],
    ];
    this.table(
      kept ? ["", "", t(lang, "lab.vsKept")] : ["", ""],
      summary.map(([key, text, now, was]) => {
        const label = t(lang, key, { seconds: LAB_SECONDS.dps });
        return kept ? [label, text, labChange(now, was)] : [label, text];
      }),
      "lab-summary",
    );
    const abilityName = (id: string) => this.data.abilities.find((a) => a.id === id)?.name[lang] ?? id;
    const sourceName = (name: string) =>
      name === "attack" || name === "item" || name === "thorns" ? t(lang, `lab.source.${name}`) : abilityName(name);
    this.table(
      [t(lang, "lab.source"), t(lang, "lab.sourceDps"), t(lang, "lab.share"), t(lang, "lab.averageHit"), t(lang, "lab.hitsPerCast")],
      labRows(r, sourceName),
      "lab-sources",
    );
    this.table(
      [t(lang, "lab.spell"), t(lang, "lab.spellLevel"), t(lang, "lab.cooldown"), t(lang, "lab.range"), t(lang, "lab.area")],
      labAbilityRows(r, abilityName),
      "lab-abilities",
    );
  }

  private table(head: string[], rows: string[][], id: string): void {
    const table = el("table", "lab-table", this.output);
    table.id = id;
    const tr = el("tr", "", el("thead", "", table));
    for (const h of head) el("th", "", tr, h);
    const body = el("tbody", "", table);
    for (const row of rows) {
      const line = el("tr", "", body);
      for (const cell of row) el("td", "", line, cell);
    }
  }
}

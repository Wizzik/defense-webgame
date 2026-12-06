import { type Run, TICKS_PER_SECOND } from "../../sim";
import { heroAccent } from "../render/hero-tints";
import { meterLines, shortNumber } from "./damage-meter-lines";
import { el, setText } from "./dom";
import { type Lang, type MessageKey, t } from "./i18n";
import { compareColumns, type CompareColumn, damageRows, killRows, type PartyRow } from "./party-meter-lines";

/** Steps between two redraws: the bars move four times a second, not every frame. */
const REDRAW_TICKS = 8;
const STORE_KEY = "dwg-damage-meter";
const TAB_KEY = "dwg-damage-meter-tab";
export const METER_TABS = ["party", "kills", "compare"] as const;
export type MeterTab = (typeof METER_TABS)[number];

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // the choice lasts for this page only
  }
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}

/**
 * The damage meter in a run (Petr, 2026-11-27 and 2026-12-05; after the WoW addon Details!): tabs Party (a bar per
 * player in his hero's colour; a click opens his breakdown, source by source), Kills (per player, and the world's) and
 * Compare (a column per player). A solo run without a companion shows the breakdown only. N shows or hides it; the
 * visibility and the tab are remembered in this browser.
 */
export class DamageMeterPanel {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly tabs: HTMLElement;
  private readonly sum: HTMLElement;
  private readonly list: HTMLElement;
  private visible: boolean;
  /** The chosen tab and the player whose breakdown is open (-1: the party's bars). */
  tab: MeterTab = (METER_TABS as readonly string[]).includes(stored(TAB_KEY) ?? "") ? (stored(TAB_KEY) as MeterTab) : "party";
  focus = -1;
  private lastTick = -1;
  private lastRun: Run | null = null;
  private lastLang: Lang = "en";

  /**
   * `embedded`: the end screen's copy (Petr 2026-12-06: "přístupný damage meter, abychom mohli projít"): always shown,
   * in the flow of its parent, redrawn on a click (the end screen does not update every frame), no N key.
   */
  constructor(parent: HTMLElement, private readonly embedded = false) {
    this.root = el("div", embedded ? "damage-meter embedded" : "damage-meter", parent);
    if (!embedded) this.root.id = "damage-meter";
    this.root.hidden = true;
    this.visible = embedded || stored(STORE_KEY) !== "0";
    const head = el("div", "meter-head", this.root);
    this.title = el("span", "meter-title", head);
    this.sum = el("span", "meter-sum", head);
    this.tabs = el("div", "meter-tabs", this.root);
    for (const tab of METER_TABS) {
      const button = el("button", "meter-tab", this.tabs);
      button.type = "button";
      button.dataset.tab = tab;
    }
    this.list = el("div", "meter-rows", this.root);
    // pointerdown, not click: the bars are redrawn four times a second and a click needs the same element twice
    this.root.addEventListener("pointerdown", (event) => {
      const target = event.target as HTMLElement | null;
      const tab = target?.closest<HTMLElement>("[data-tab]")?.dataset.tab;
      const player = target?.closest<HTMLElement>("[data-player]")?.dataset.player;
      if (tab !== undefined) this.choose(tab as MeterTab);
      else if (target?.closest("[data-back]")) this.focus = -1;
      else if (player !== undefined && this.tab === "party") this.focus = Number(player);
      else return;
      event.stopPropagation();
      this.lastTick = -1;
      if (this.embedded && this.lastRun !== null) this.update(this.lastRun, this.lastLang);
    });
  }

  get shown(): boolean {
    return this.visible;
  }

  toggle(): void {
    this.visible = !this.visible;
    store(STORE_KEY, this.visible ? "1" : "0");
    this.lastTick = -1;
  }

  /** Opens tab `tab` (the party's bars, not a breakdown). */
  choose(tab: MeterTab): void {
    this.tab = tab;
    this.focus = -1;
    if (!this.embedded) store(TAB_KEY, tab);
    this.lastTick = -1;
  }

  hide(): void {
    this.root.hidden = true;
  }

  /** Redraws every REDRAW_TICKS steps; `run.current` is the local player. */
  update(run: Run, lang: Lang): void {
    // a level-up or chest offer covers the arena: the meter steps aside
    this.root.hidden = !this.visible || run.state === "levelUp" || run.state === "chest";
    if (this.root.hidden) return;
    if (run !== this.lastRun) this.focus = -1;
    this.lastLang = lang;
    if (run === this.lastRun && this.lastTick >= 0 && run.tick - this.lastTick < REDRAW_TICKS && run.tick >= this.lastTick) return;
    this.lastRun = run;
    this.lastTick = run.tick;
    const local = run.current;
    const party = run.players.length > 1;
    this.tabs.hidden = !party;
    for (const button of this.tabs.children) {
      const tab = (button as HTMLElement).dataset.tab as MeterTab;
      setText(button as HTMLElement, t(lang, `meter.tab.${tab}` as MessageKey));
      button.classList.toggle("active", tab === this.tab);
    }
    setText(this.title, t(lang, this.embedded ? "end.damage" : "meter.title"));
    this.list.replaceChildren();
    this.root.dataset.view = !party ? "breakdown" : this.tab === "party" && this.focus >= 0 ? "breakdown" : this.tab;
    if (!party) this.breakdown(run, lang, 0, false);
    else if (this.tab === "kills") this.kills(run, lang, local);
    else if (this.tab === "compare") this.compare(run, lang, local);
    else if (this.focus >= 0 && this.focus < run.players.length) this.breakdown(run, lang, this.focus, true);
    else this.party(run, lang, local);
  }

  private bar(row: PartyRow, i: number, top: number, value: string): void {
    const bar = el("div", "meter-row meter-player", this.list);
    bar.dataset.player = String(row.player);
    const fill = el("div", "meter-fill", bar);
    fill.style.width = `${top > 0 ? (row.value / top) * 100 : 0}%`;
    fill.style.background = hex(heroAccent(row.hero));
    el("span", "meter-name", bar, `${i + 1}. ${row.name}`);
    el("span", "meter-value", bar, value);
  }

  private party(run: Run, lang: Lang, local: number): void {
    const rows = damageRows(lang, run, local);
    let total = 0;
    for (const row of rows) total += row.value;
    setText(this.sum, `${shortNumber(total)} · ${shortNumber(total / Math.max(1, run.tick / TICKS_PER_SECOND))}/s`);
    const top = rows[0]?.value ?? 0;
    rows.forEach((row, i) => {
      this.bar(row, i, top, `${shortNumber(row.value)} (${Math.round(row.share * 100)} %) · ${shortNumber(row.perSecond)}/s`);
    });
  }

  private kills(run: Run, lang: Lang, local: number): void {
    const { rows, world } = killRows(lang, run, local);
    setText(this.sum, String(run.stats.kills));
    const top = rows[0]?.value ?? 0;
    rows.forEach((row, i) => this.bar(row, i, top, `${row.value} (${Math.round(row.share * 100)} %)`));
    el("div", "meter-world", this.list, t(lang, "meter.world", { n: world }));
  }

  private compare(run: Run, lang: Lang, local: number): void {
    const columns = compareColumns(lang, run, local);
    setText(this.sum, "");
    // the panel grows with the columns (style.css: --cols), long names and sources end in "…" with a tooltip
    this.root.style.setProperty("--cols", String(columns.length));
    const table = el("table", "meter-compare", this.list);
    el("col", "meter-compare-label", el("colgroup", "", table));
    const head = el("tr", "", el("thead", "", table));
    el("th", "", head);
    for (const column of columns) {
      const th = el("th", "", head, column.name);
      th.title = column.name;
      th.style.color = hex(heroAccent(column.hero));
    }
    const body = el("tbody", "", table);
    const metric = (key: MessageKey, value: (c: CompareColumn) => string, best: (c: CompareColumn) => number): void => {
      const tr = el("tr", "", body);
      el("th", "", tr, t(lang, key));
      let top = -Infinity;
      for (const column of columns) top = Math.max(top, best(column));
      for (const column of columns) {
        const td = el("td", "", tr, value(column));
        td.title = td.textContent ?? "";
        if (best(column) === top && top > 0 && columns.length > 1) td.classList.add("best");
      }
    };
    metric("meter.row.damage", (c) => shortNumber(c.damage), (c) => c.damage);
    metric("meter.row.dps", (c) => shortNumber(c.dps), (c) => c.dps);
    metric("meter.row.share", (c) => `${Math.round(c.share * 100)} %`, (c) => c.share);
    metric("meter.row.kills", (c) => String(c.kills), (c) => c.kills);
    metric("meter.row.hits", (c) => String(c.hits), (c) => c.hits);
    metric("meter.row.top", (c) => shortNumber(c.top), (c) => c.top);
    metric("meter.row.best", (c) => c.best || "-", () => 0);
  }

  /** Player `p`'s sources, the biggest first; `back`: a row back to the party's bars. */
  private breakdown(run: Run, lang: Lang, p: number, back: boolean): void {
    const lines = meterLines(lang, run.players[p]!, run.tick);
    setText(this.sum, `${shortNumber(lines.total)} · ${shortNumber(lines.dps)}/s`);
    if (back) {
      const row = el("div", "meter-back", this.list, `${t(lang, "meter.back")} · ${run.players[p]!.hero.def.name[lang]}`);
      row.dataset.back = "1";
    }
    const top = lines.rows[0]?.damage ?? 1;
    if (lines.rows.length === 0) el("div", "meter-empty", this.list, t(lang, "meter.empty"));
    lines.rows.forEach((row, i) => {
      const bar = el("div", `meter-row meter-source-${row.source}`, this.list);
      bar.dataset.source = String(row.source);
      if (row.ability) bar.dataset.ability = row.ability;
      bar.title = t(lang, "meter.detail", {
        hits: row.hits, avg: shortNumber(row.damage / Math.max(1, row.hits)), top: shortNumber(row.top), kills: row.kills,
      });
      const fill = el("div", "meter-fill", bar);
      fill.style.width = `${(row.damage / top) * 100}%`;
      el("span", "meter-name", bar, `${i + 1}. ${row.name}`);
      el("span", "meter-value", bar, `${shortNumber(row.damage)} (${Math.round(row.share * 100)} %)`);
    });
  }
}

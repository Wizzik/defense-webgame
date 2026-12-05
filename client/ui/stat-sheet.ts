import type { GameData } from "../../data/schema";
import type { HeroState } from "../../sim";
import { el, setText } from "./dom";
import { type Lang, type MessageKey, t } from "./i18n";
import { type StatGroup, statLines } from "./stat-sheet-lines";
import { statIconSvg } from "./stat-icons";

/**
 * The hero's stat sheet (Petr 2026-12-05): a column of every parameter with its value; the help of a line shows on
 * hover (its title) and under the sheet for the line the pointer is on. Used by the gear screen and the run's C panel.
 */
export class StatSheet {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly list: HTMLElement;
  private readonly help: HTMLElement;

  constructor(parent: HTMLElement, private readonly data: GameData) {
    this.root = el("div", "stat-sheet", parent);
    this.title = el("p", "stat-sheet-title", this.root);
    this.list = el("div", "stat-sheet-list", this.root);
    this.help = el("p", "stat-sheet-help", this.root);
  }

  render(hero: HeroState, lang: Lang): void {
    setText(this.title, t(lang, "sheet.title"));
    setText(this.help, "");
    this.list.replaceChildren();
    let group: StatGroup | null = null;
    for (const line of statLines(this.data, hero, lang)) {
      if (line.group !== group) {
        group = line.group;
        const head = el("p", "stat-sheet-group", this.list, t(lang, `sheet.group.${group}` as MessageKey));
        head.dataset.group = group;
      }
      const row = el("div", "stat-sheet-row", this.list);
      row.dataset.stat = line.key;
      row.title = line.help;
      const name = el("span", "stat-sheet-name", row);
      name.innerHTML = statIconSvg(line.icon);
      name.append(line.name);
      el("span", "stat-sheet-value", row, line.value);
      row.addEventListener("pointerenter", () => setText(this.help, line.help));
    }
  }
}

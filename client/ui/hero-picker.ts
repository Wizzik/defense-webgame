import type { Hero } from "../../data/schema";
import { el, setText } from "./dom";
import { type Lang, t } from "./i18n";

/**
 * The hero choice of a co-op group's next run on the end screen (Petr 2026-12-05: "po porážce si nemůžeme měnit
 * hrdiny ... dej tam komplet volby jako při zakládání"): every hero as in the menu, the chosen one marked.
 */
export class HeroPicker {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly back: HTMLButtonElement;
  private readonly buttons = new Map<string, HTMLButtonElement>();

  constructor(parent: HTMLElement, private readonly heroes: readonly Hero[], onPick: (id: string) => void, onBack: () => void) {
    this.root = el("div", "screen hero-picker", parent);
    this.root.id = "hero-picker";
    this.root.hidden = true;
    const panel = el("div", "panel", this.root);
    this.title = el("h2", "end-title", panel);
    const row = el("div", "menu-heroes", panel);
    for (const hero of heroes) {
      const button = el("button", "button pick-hero-button", row);
      button.dataset.pickHero = hero.id;
      button.addEventListener("click", () => onPick(hero.id));
      this.buttons.set(hero.id, button);
    }
    this.back = el("button", "button", panel);
    this.back.id = "hero-picker-back";
    this.back.addEventListener("click", onBack);
    addEventListener("keydown", (event) => {
      if (event.code === "Escape" && this.isOpen) {
        event.stopImmediatePropagation();
        onBack();
      }
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(chosen: string, lang: Lang): void {
    setText(this.title, t(lang, "end.pickHero"));
    setText(this.back, t(lang, "end.back"));
    for (const hero of this.heroes) {
      const button = this.buttons.get(hero.id)!;
      button.textContent = hero.name[lang];
      button.setAttribute("aria-pressed", String(hero.id === chosen));
    }
    this.root.hidden = false;
  }

  close(): void {
    this.root.hidden = true;
  }
}

import { el, setText } from "./dom";
import { type Lang, t } from "./i18n";

export interface GameMenuHandlers {
  onResume(): void;
  onSettings(): void;
  /** Leaves the run (a co-op player leaves the group) for the main menu. */
  onLeave(): void;
}

/**
 * The in-run menu on Esc (Petr 2026-12-05: "nemáme ve hře menu kde bychom dali třeba exit game nebo leave"):
 * Resume, Settings and Leave. A solo run waits while it is open; a co-op run goes on.
 */
export class GameMenu {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly note: HTMLElement;
  private readonly resume: HTMLButtonElement;
  private readonly settings: HTMLButtonElement;
  private readonly leave: HTMLButtonElement;

  constructor(parent: HTMLElement, handlers: GameMenuHandlers) {
    this.root = el("div", "screen game-menu", parent);
    this.root.id = "game-menu";
    this.root.hidden = true;
    const panel = el("div", "panel", this.root);
    this.title = el("h2", "end-title", panel);
    this.note = el("p", "end-line", panel);
    this.resume = el("button", "button primary", panel);
    this.resume.id = "game-menu-resume";
    this.resume.addEventListener("click", handlers.onResume);
    this.settings = el("button", "button", panel);
    this.settings.id = "game-menu-settings";
    this.settings.addEventListener("click", handlers.onSettings);
    this.leave = el("button", "button", panel);
    this.leave.id = "game-menu-leave";
    this.leave.addEventListener("click", handlers.onLeave);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(lang: Lang, coop: boolean): void {
    setText(this.title, t(lang, "gameMenu.title"));
    setText(this.note, coop ? t(lang, "gameMenu.coopNote") : t(lang, "gameMenu.paused"));
    setText(this.resume, t(lang, "gameMenu.resume"));
    setText(this.settings, t(lang, "gameMenu.settings"));
    setText(this.leave, t(lang, coop ? "gameMenu.leaveGroup" : "gameMenu.leave"));
    this.root.hidden = false;
    this.resume.focus();
  }

  close(): void {
    this.root.hidden = true;
  }
}

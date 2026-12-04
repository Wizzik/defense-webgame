import { CrisisKind, EventKind, type Run, TICKS_PER_SECOND } from "../../sim";
import type { Drop } from "../../meta";
import type { Announcer } from "./announcer";
import { el, setText } from "./dom";
import { dropLine } from "./drop-lines";
import { type Lang, type MessageKey, t } from "./i18n";

/** The item of a won run rolls as this crisis index (the last boss's table, its own rng; spec "Truhly a itemy"). */
const WIN_INDEX = 99;
/** How long a crisis's or a ping's news stays. */
const NEWS_TICKS = 5 * TICKS_PER_SECOND;

/**
 * The crises in the HUD (crisis step 5): the news of a warning, a start and an end (with the item of a completed
 * crisis and of a won run), the pings of every player, a status line of the running ram and caravan, and the ping
 * list while G is held.
 */
export class CrisisHud {
  private readonly status: HTMLElement;
  private readonly pings: HTMLElement;
  /** Crises completed in this run (the order of their items). */
  private done = 0;
  private run: Run | null = null;

  constructor(parent: HTMLElement) {
    this.status = el("div", "hud-crisis", parent);
    this.status.id = "hud-crisis";
    this.status.hidden = true;
    this.pings = el("div", "hud-pings", parent);
    this.pings.id = "hud-pings";
    this.pings.hidden = true;
  }

  gateName(lang: Lang, g: number): string {
    return t(lang, `gate.${g}` as MessageKey);
  }

  /** One event of a step; returns whether it was a crisis's or a ping's. */
  onEvent(
    run: Run, i: number, lang: Lang, announcer: Announcer,
    crisisDrop: ((index: number) => Drop) | null, onLoot: ((tone: string) => void) | null,
  ): boolean {
    if (run !== this.run) {
      this.run = run;
      this.done = 0;
    }
    const { events } = run;
    const kind = events.kind[i];
    if (kind === EventKind.CrisisWarning) {
      const ramGate = events.u[i]!;
      const caravanGate = events.v[i]!;
      const ticks = Math.round(events.value[i]! * TICKS_PER_SECOND);
      const a = events.a[i]!;
      const text = a === CrisisKind.Choice
        ? t(lang, "crisis.warn.choice", { ram: this.gateName(lang, ramGate), caravan: this.gateName(lang, caravanGate) })
        : a === CrisisKind.Ram
          ? t(lang, "crisis.warn.ram", { gate: this.gateName(lang, ramGate) })
          : t(lang, "crisis.warn.caravan", { gate: this.gateName(lang, caravanGate) });
      announcer.push(text, ticks, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisDone) {
      const ok = events.value[i] === 1;
      const ram = events.a[i] === CrisisKind.Ram;
      if (!ok && ram) return true;
      const gold = events.v[i]!;
      const key = ram ? "crisis.done.ram" : ok ? "crisis.done.caravan" : "crisis.lost.caravan";
      announcer.push(t(lang, key, { gold }), NEWS_TICKS, ok ? "crisis" : "");
      if (ok && crisisDrop) {
        const line = dropLine(lang, crisisDrop(this.done));
        this.done++;
        announcer.queue(line.text, NEWS_TICKS);
        onLoot?.(line.tone);
      }
      return true;
    }
    if (kind === EventKind.RunEnd && events.a[i] === 0 && crisisDrop) {
      const line = dropLine(lang, crisisDrop(WIN_INDEX));
      announcer.queue(line.text, NEWS_TICKS);
      onLoot?.(line.tone);
      return false;
    }
    if (kind === EventKind.Ping) {
      const what = t(lang, `ping.${events.a[i]!}` as MessageKey);
      announcer.push(t(lang, "ping.from", { n: events.value[i]! + 1, what }), NEWS_TICKS, "ping");
      return true;
    }
    return false;
  }

  /** The status line of the running crises and the ping list while G is held. */
  update(run: Run, lang: Lang, pingMenu: boolean): void {
    const c = run.crises;
    let text = "";
    if (c.ramSlot >= 0) {
      const e = run.enemies;
      const share = Math.max(0, Math.ceil((e.hp[c.ramSlot]! / e.maxHp[c.ramSlot]!) * 100));
      text = t(lang, "crisis.status.ram", { gate: this.gateName(lang, c.ramGate), hp: share });
    }
    if (c.caravanActive === 1) {
      const share = Math.max(0, Math.ceil((c.caravanHp / c.caravanMaxHp) * 100));
      const line = t(lang, c.caravanEscorted === 1 ? "crisis.status.escorted" : "crisis.status.caravan", {
        gate: this.gateName(lang, c.caravanGate), hp: share,
      });
      text = text === "" ? line : `${text} · ${line}`;
    }
    setText(this.status, text);
    this.status.hidden = text === "";
    this.pings.hidden = !pingMenu;
    if (pingMenu) setText(this.pings, t(lang, "ping.menu"));
  }
}

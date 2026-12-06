import {
  CrisisKind, EventKind, firesBurning, golemCracked, KnightState, obeliskSecondsLeft, runesLit, refugeesSaved, refugeesWalking, ritualSecondsLeft, type Run, saboteursLeft,
  stonesLit, thievesLeft, TICKS_PER_SECOND,
} from "../../sim";
import { CRISIS_WIN_INDEX, type Drop } from "../../meta";
import type { Announcer } from "./announcer";
import { el, setText } from "./dom";
import { dropLine } from "./drop-lines";
import { gateName } from "./gate-name";
import { type Lang, type MessageKey, t } from "./i18n";

/** The item of a won run rolls as this crisis index (the last boss's table, its own rng; spec "Truhly a itemy"). */
/** The message name of each CrisisKind's end (crisis.done.* / crisis.lost.*). */
const DONE_NAMES: Record<number, string> = {
  [CrisisKind.Ram]: "ram", [CrisisKind.Caravan]: "caravan", [CrisisKind.Saboteurs]: "saboteurs",
  [CrisisKind.Portal]: "portal", [CrisisKind.Ritual]: "ritual", [CrisisKind.Obelisk]: "obelisk",
  [CrisisKind.Refugees]: "refugees", [CrisisKind.Nest]: "nest", [CrisisKind.Thieves]: "thieves",
  [CrisisKind.Golem]: "golem", [CrisisKind.Fire]: "fire", [CrisisKind.Captive]: "knight",
};

function share(hp: number, max: number): number {
  return Math.max(0, Math.ceil((hp / max) * 100));
}

function join(a: string, b: string): string {
  return a === "" ? b : `${a} · ${b}`;
}

/** How long a crisis's or a ping's news stays. */
const NEWS_TICKS = 5 * TICKS_PER_SECOND;

/**
 * The crises in the HUD (crisis step 5): the news of a warning, a start and an end (with the item of a completed
 * crisis and of a won run), the pings of every player, a status line of the running ram and caravan, and the ping
 * list while G is held.
 */
export class CrisisHud {
  private readonly status: HTMLElement;
  /** Crises completed in this run (the order of their items). */
  private done = 0;
  private run: Run | null = null;

  constructor(parent: HTMLElement) {
    this.status = el("div", "hud-crisis", parent);
    this.status.id = "hud-crisis";
    this.status.hidden = true;
    // the ping wheel (G held) is client/ui/ping-wheel.ts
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
        ? t(lang, "crisis.warn.choice", { ram: gateName(run, lang, ramGate), caravan: gateName(run, lang, caravanGate) })
        : a === CrisisKind.Ram
          ? t(lang, "crisis.warn.ram", { gate: gateName(run, lang, ramGate) })
          : a === CrisisKind.Saboteurs
            ? t(lang, "crisis.warn.saboteurs", { a: gateName(run, lang, ramGate), b: gateName(run, lang, caravanGate) })
            : a === CrisisKind.Portal
              ? t(lang, "crisis.warn.portal", { gate: gateName(run, lang, ramGate) })
              : a === CrisisKind.Ritual
                ? t(lang, "crisis.warn.ritual", { gate: gateName(run, lang, ramGate) })
                : a === CrisisKind.Obelisk
                  ? t(lang, "crisis.warn.obelisk")
                  : a === CrisisKind.Refugees
                    ? t(lang, "crisis.warn.refugees", { gate: gateName(run, lang, ramGate) })
                    : a === CrisisKind.Nest
                      ? t(lang, "crisis.warn.nest", { gate: gateName(run, lang, ramGate) })
                      : a === CrisisKind.Thieves
                        ? t(lang, "crisis.warn.thieves", { gate: gateName(run, lang, ramGate) })
                        : a === CrisisKind.Golem
                          ? t(lang, "crisis.warn.golem", { gate: gateName(run, lang, ramGate) })
                          : a === CrisisKind.Fire
                            ? t(lang, "crisis.warn.fire", { gate: gateName(run, lang, ramGate) })
                            : a === CrisisKind.Captive
                              ? t(lang, "crisis.warn.knight", { gate: gateName(run, lang, ramGate) })
                : t(lang, "crisis.warn.caravan", { gate: gateName(run, lang, caravanGate) });
      announcer.push(text, ticks, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisDone) {
      const ok = events.value[i] === 1;
      const ram = events.a[i] === CrisisKind.Ram;
      if (!ok && ram) return true;
      const gold = events.v[i]!;
      const key = `crisis.${ok ? "done" : "lost"}.${DONE_NAMES[events.a[i]!] ?? "caravan"}` as MessageKey;
      announcer.push(t(lang, key, { gold }), NEWS_TICKS, ok ? "crisis" : "");
      if (ok && crisisDrop) {
        // only every rules.crisisDrops.every-th crisis gives an item (2026-12-06): no "nothing" line for the others
        const drop = crisisDrop(this.done);
        this.done++;
        if (drop.kind !== "none") {
          const line = dropLine(lang, drop);
          announcer.queue(line.text, NEWS_TICKS);
          onLoot?.(line.tone);
        }
      }
      return true;
    }
    if (kind === EventKind.RunEnd && events.a[i] === 0 && crisisDrop) {
      const line = dropLine(lang, crisisDrop(CRISIS_WIN_INDEX));
      announcer.queue(line.text, NEWS_TICKS);
      onLoot?.(line.tone);
      return false;
    }
    if (kind === EventKind.CrisisStart && events.a[i] === CrisisKind.Thieves) {
      announcer.push(t(lang, "crisis.start.thieves", { gate: gateName(run, lang, events.u[i]!) }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisStep && events.a[i] === CrisisKind.Thieves) {
      const gold = Math.round(events.v[i]! / Math.max(1, run.players.length));
      announcer.push(t(lang, "crisis.step.thieves", { gold }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisBlast && events.a[i] === CrisisKind.Thieves) {
      announcer.push(t(lang, "crisis.escaped.thieves"), NEWS_TICKS, "");
      return true;
    }
    if (kind === EventKind.CrisisStep && events.a[i] === CrisisKind.Golem) {
      // a rune lit (value 0-1), the golem cracked (value 2) or the crack closed (value -1)
      const v = events.value[i]!;
      const key = v < 0 ? "crisis.step.golemHealed" : v >= events.v[i]! ? "crisis.step.golemCracked" : "crisis.step.golemRune";
      announcer.push(t(lang, key, { n: events.u[i]!, all: events.v[i]! }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisStep && events.a[i] === CrisisKind.Fire) {
      // a patch beaten out (value its index) or the well's water (value -1)
      const key = events.value[i]! < 0 ? "crisis.step.fireWell" : "crisis.step.fire";
      announcer.push(t(lang, key, { n: events.u[i]!, all: events.v[i]! }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisBlast && events.a[i] === CrisisKind.Fire) {
      announcer.push(t(lang, "crisis.blast.fire", { gate: gateName(run, lang, events.u[i]!), gold: events.v[i]! }), NEWS_TICKS, "");
      return true;
    }
    if (kind === EventKind.CrisisStep && events.a[i] === CrisisKind.Captive) {
      announcer.push(t(lang, "crisis.step.knight", { gate: gateName(run, lang, events.u[i]!) }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisStep) {
      announcer.push(t(lang, "crisis.step.obelisk", { n: events.u[i]!, all: events.v[i]! }), NEWS_TICKS, "crisis");
      return true;
    }
    if (kind === EventKind.CrisisBlast) {
      const g = events.u[i]!;
      if (g >= 0) announcer.push(t(lang, "crisis.blast", { gate: gateName(run, lang, g) }), NEWS_TICKS, "");
      return true;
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
      text = t(lang, "crisis.status.ram", { gate: gateName(run, lang, c.ramGate), hp: share });
    }
    if (c.caravanActive === 1) {
      const share = Math.max(0, Math.ceil((c.caravanHp / c.caravanMaxHp) * 100));
      const line = t(lang, c.caravanEscorted === 1 ? "crisis.status.escorted" : "crisis.status.caravan", {
        gate: gateName(run, lang, c.caravanGate), hp: share,
      });
      text = text === "" ? line : `${text} · ${line}`;
    }
    const e = run.enemies;
    if (c.sabActive === 1) text = join(text, t(lang, "crisis.status.saboteurs", { n: saboteursLeft(run) }));
    if (c.portalSlot >= 0 && e.alive[c.portalSlot] === 1) {
      text = join(text, t(lang, "crisis.status.portal", {
        gate: gateName(run, lang, c.portalGate), hp: share(e.hp[c.portalSlot]!, e.maxHp[c.portalSlot]!), packs: c.portalPacks,
      }));
    }
    if (c.ritualSlot >= 0 && e.alive[c.ritualSlot] === 1) {
      text = join(text, t(lang, "crisis.status.ritual", {
        gate: gateName(run, lang, c.ritualGate), hp: share(e.hp[c.ritualSlot]!, e.maxHp[c.ritualSlot]!),
        seconds: Math.ceil(ritualSecondsLeft(run)),
      }));
    }
    if (c.obeliskActive === 1) {
      text = join(text, t(lang, "crisis.status.obelisk", {
        n: stonesLit(run), all: c.stoneCount, seconds: Math.ceil(obeliskSecondsLeft(run)),
      }));
    }
    if (c.refActive === 1) {
      text = join(text, t(lang, "crisis.status.refugees", {
        gate: gateName(run, lang, c.refGate), walking: refugeesWalking(run), saved: refugeesSaved(run),
      }));
    }
    if (c.nestSlot >= 0 && e.alive[c.nestSlot] === 1) {
      text = join(text, t(lang, "crisis.status.nest", {
        gate: gateName(run, lang, c.nestGate), hp: share(e.hp[c.nestSlot]!, e.maxHp[c.nestSlot]!), broods: c.nestBroods,
      }));
    }
    if (c.golemSlot >= 0 && e.alive[c.golemSlot] === 1) {
      const hp = share(e.hp[c.golemSlot]!, e.maxHp[c.golemSlot]!);
      const gate = gateName(run, lang, c.golemGate);
      text = join(text, golemCracked(run)
        ? t(lang, "crisis.status.golemCracked", { gate, hp, seconds: Math.ceil((c.crackUntil - run.tick) / TICKS_PER_SECOND) })
        : t(lang, "crisis.status.golem", { gate, hp, n: runesLit(run), all: c.stoneCount }));
    }
    if (c.fireActive === 1) {
      text = join(text, t(lang, "crisis.status.fire", {
        gate: gateName(run, lang, c.fireGate), n: firesBurning(run), well: Math.floor(c.stoneFill[0]! * 100),
      }));
    }
    if (c.knightState === KnightState.Chained) {
      const limit = (run.data.rules.crises?.knight?.limitSeconds ?? 0) * TICKS_PER_SECOND;
      text = join(text, t(lang, "crisis.status.knightChained", {
        gate: gateName(run, lang, c.knightGate), seconds: Math.max(0, Math.ceil((c.knightStart + limit - run.tick) / TICKS_PER_SECOND)),
      }));
    } else if (c.knightState === KnightState.Walking) {
      text = join(text, t(lang, "crisis.status.knight", {
        gate: gateName(run, lang, c.knightGate), hp: share(c.knightHp, c.knightMaxHp),
        escort: t(lang, c.knightEscorted === 1 ? "crisis.status.knightEscorted" : "crisis.status.knightAlone"),
      }));
    }
    if (c.thieves.active === 1) text = join(text, t(lang, "crisis.status.thieves", { n: thievesLeft(run) }));
    if (run.tick < c.blessUntil) {
      text = join(text, t(lang, "crisis.status.blessing", { seconds: Math.ceil((c.blessUntil - run.tick) / TICKS_PER_SECOND) }));
    }
    setText(this.status, text);
    this.status.hidden = text === "";
  }
}

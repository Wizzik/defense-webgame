import type { PingWheel } from "../game/keyboard";
import { PING_DEAD, PING_WHEEL_KINDS } from "../game/keyboard";
import { el, setText } from "./dom";
import { type Lang, type MessageKey, t } from "./i18n";

/** Pixels from the wheel's centre to its labels. */
const RADIUS = 92;

/**
 * The ping wheel (Petr 2026-12-05): while G is held, the six pings around the pointer's place (Danger at the top,
 * then clockwise), the one the pointer's direction picks lit; with a solo companion each says what it orders it.
 */
export class PingWheelView {
  private readonly root: HTMLElement;
  private readonly labels: HTMLElement[] = [];
  private readonly orders: HTMLElement[] = [];
  private lang: Lang | null = null;
  private companion = false;

  constructor(parent: HTMLElement) {
    this.root = el("div", "ping-wheel", parent);
    this.root.id = "ping-wheel";
    this.root.hidden = true;
    const hub = el("div", "ping-wheel-hub", this.root);
    hub.style.width = hub.style.height = `${PING_DEAD * 2}px`;
    for (let k = 0; k < PING_WHEEL_KINDS; k++) {
      // clockwise from the top: x = sin, y = -cos (pixels, y down)
      const angle = (k * Math.PI * 2) / PING_WHEEL_KINDS;
      const item = el("div", "ping-wheel-item", this.root);
      item.dataset.kind = String(k + 1);
      item.style.left = `${Math.sin(angle) * RADIUS}px`;
      item.style.top = `${-Math.cos(angle) * RADIUS}px`;
      this.labels.push(el("div", "ping-wheel-name", item));
      this.orders.push(el("div", "ping-wheel-order", item));
    }
  }

  /** Shows the wheel (null: hidden); `companion`: a solo companion takes the pings as orders. */
  update(wheel: PingWheel | null, lang: Lang, companion: boolean): void {
    if (wheel === null) {
      if (!this.root.hidden) this.root.hidden = true;
      return;
    }
    if (lang !== this.lang || companion !== this.companion) {
      this.lang = lang;
      this.companion = companion;
      for (let k = 0; k < PING_WHEEL_KINDS; k++) {
        setText(this.labels[k]!, t(lang, `ping.short.${k + 1}` as MessageKey));
        setText(this.orders[k]!, companion ? t(lang, `ping.order.${k + 1}` as MessageKey) : "");
      }
    }
    this.root.style.left = `${wheel.x}px`;
    this.root.style.top = `${wheel.y}px`;
    const picked = String(wheel.picked);
    if (this.root.dataset.picked !== picked) this.root.dataset.picked = picked;
    if (this.root.hidden) this.root.hidden = false;
  }
}

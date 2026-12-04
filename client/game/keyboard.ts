import { InputAction, type TickInput, TowerKind, towerBits } from "../../sim";

const LEFT = ["KeyA", "ArrowLeft"];
const RIGHT = ["KeyD", "ArrowRight"];
const UP = ["KeyW", "ArrowUp"];
const DOWN = ["KeyS", "ArrowDown"];
const ACTION_KEYS: Readonly<Record<string, number>> = {
  KeyR: InputAction.Ultimate,
  KeyT: InputAction.ToggleAuto,
  Space: InputAction.Dash,
  KeyF: InputAction.Blink,
  KeyE: InputAction.Repair,
};
/** Crisis step 4: build the tower of this key at the spot the hero stands at. */
const TOWER_KEYS: Readonly<Record<string, number>> = {
  KeyZ: towerBits(TowerKind.Frost),
  KeyX: towerBits(TowerKind.Lightning),
  KeyV: towerBits(TowerKind.Ballista),
};
const TOWER_MASK = towerBits(3);
/** Crisis step 5: hold G and press 1-6 for a ping (Danger, Defend, Assist, On my way, Retreat, Repair); G alone: Danger. */
const PING_KEY = "KeyG";
const PING_DIGITS: Readonly<Record<string, number>> = {
  Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6,
  Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4, Numpad5: 5, Numpad6: 6,
};
const MOVE_KEYS = new Set([...LEFT, ...RIGHT, ...UP, ...DOWN]);

type KeyTarget = Pick<EventTarget, "addEventListener" | "removeEventListener">;

/** Turns the pointer's place (normalized device coordinates) into the blink's aim from the hero, or null. */
export type AimFn = (ndcX: number, ndcY: number) => { x: number; y: number } | null;

/** A key aimed at a button or an input belongs to that element (Space clicks the button). */
function targetsControl(event: Event): boolean {
  const tag = (event.target as { tagName?: string } | null)?.tagName;
  return tag === "BUTTON" || tag === "INPUT";
}

/**
 * Held movement keys (WASD and arrows), the action keys R, T, Space, F and E (repair), the tower keys Z, X and V and
 * the pings (hold G, then 1-6; G alone is Danger), by `event.code`, so any keyboard
 * layout works. An action key counts once per press; holding it does not repeat.
 */
export class Keyboard {
  private readonly target: KeyTarget;
  private readonly held = new Set<string>();
  /** Action bits pressed since the last `read`. */
  private pending = 0;
  /** The ping of the last press (a PingKind), sent with the next read; G held, and whether a digit was used. */
  private pendingPing = 0;
  private pingHeld = false;
  private pingUsed = false;
  /** True while G is held: the HUD shows the ping list. */
  get pingMenu(): boolean {
    return this.pingHeld;
  }
  private readonly onKeyDown = (event: Event): void => {
    const { code, repeat } = event as KeyboardEvent;
    if (code === PING_KEY || (this.pingHeld && PING_DIGITS[code] !== undefined)) {
      if (targetsControl(event)) return;
      event.preventDefault();
      if (repeat) return;
      if (code === PING_KEY) {
        this.pingHeld = true;
        this.pingUsed = false;
      } else {
        this.pendingPing = PING_DIGITS[code]!;
        this.pingUsed = true;
      }
      return;
    }
    const action = ACTION_KEYS[code];
    const tower = TOWER_KEYS[code];
    if (!MOVE_KEYS.has(code) && action === undefined && tower === undefined) return;
    if (targetsControl(event)) return;
    event.preventDefault();
    if (tower !== undefined) {
      // the last tower key pressed wins (the bits hold one kind)
      if (!repeat) this.pending = (this.pending & ~TOWER_MASK) | tower;
      return;
    }
    if (action !== undefined) {
      if (!repeat) this.pending |= action;
      return;
    }
    this.held.add(code);
  };
  private readonly onKeyUp = (event: Event): void => {
    const { code } = event as KeyboardEvent;
    if (code === PING_KEY && this.pingHeld) {
      if (!this.pingUsed) this.pendingPing = 1;
      this.pingHeld = false;
    }
    this.held.delete(code);
  };
  /** The pointer in normalized device coordinates (the window is the canvas); the centre until it moves. */
  private ndcX = 0;
  private ndcY = 0;
  private readonly onPointerMove = (event: Event): void => {
    const { clientX, clientY } = event as PointerEvent;
    const w = globalThis.innerWidth || 1;
    const h = globalThis.innerHeight || 1;
    this.ndcX = (clientX / w) * 2 - 1;
    this.ndcY = 1 - (clientY / h) * 2;
  };
  /** Set by the session: the aim of a blink at the pointer. Without it a blink aims straight ahead. */
  aimAt: AimFn | null = null;
  private readonly onBlur = (): void => {
    this.held.clear();
    this.pending = 0;
    this.pendingPing = 0;
    this.pingHeld = false;
  };

  constructor(target: KeyTarget) {
    this.target = target;
    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
    target.addEventListener("pointermove", this.onPointerMove);
  }

  /** Sets `moveX`, `moveY` and `actions` (the presses since the last read); `card` is left alone. */
  read(out: TickInput): void {
    out.moveX = this.axis(RIGHT) - this.axis(LEFT);
    out.moveY = this.axis(UP) - this.axis(DOWN);
    out.actions = this.pending;
    this.pending = 0;
    // a ping waits while a blink is sent (both use the aim)
    const blink = (out.actions & InputAction.Blink) !== 0;
    out.ping = blink ? 0 : this.pendingPing;
    if (!blink) this.pendingPing = 0;
    const aim = (blink || out.ping > 0) && this.aimAt ? this.aimAt(this.ndcX, this.ndcY) : null;
    out.aimX = aim ? Math.round(aim.x) : undefined;
    out.aimY = aim ? Math.round(aim.y) : undefined;
  }

  dispose(): void {
    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.onBlur);
    this.target.removeEventListener("pointermove", this.onPointerMove);
    this.held.clear();
    this.pending = 0;
    this.pendingPing = 0;
    this.pingHeld = false;
  }

  private axis(codes: string[]): number {
    return this.held.has(codes[0]!) || this.held.has(codes[1]!) ? 1 : 0;
  }
}

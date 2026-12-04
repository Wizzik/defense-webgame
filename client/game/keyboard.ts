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
/**
 * Crisis step 4: build the tower of this key at the spot the hero stands at, or pick an upgrade of a built one; 1 at a
 * barricade upgrades it (Petr 2026-12-05: 1 / 2 / 3, were Z / X / V).
 */
const TOWER_KEYS: Readonly<Record<string, number>> = {
  Digit1: towerBits(TowerKind.Frost),
  Digit2: towerBits(TowerKind.Lightning),
  Digit3: towerBits(TowerKind.Ballista),
  Numpad1: towerBits(TowerKind.Frost),
  Numpad2: towerBits(TowerKind.Lightning),
  Numpad3: towerBits(TowerKind.Ballista),
};
const TOWER_MASK = towerBits(3);
/**
 * Pings (Petr 2026-12-05: a wheel, no G + digit): hold G and a wheel of the six pings opens at the pointer; the
 * pointer's direction from there picks one (Danger at the top, then clockwise Defend, Assist, On my way, Retreat,
 * Repair); releasing G sends it at the place the pointer was when G went down. Released within PING_DEAD pixels of
 * the start: nothing.
 */
const PING_KEY = "KeyG";
export const PING_WHEEL_KINDS = 6;
/** Pixels the pointer must move from the wheel's centre before a ping is picked. */
export const PING_DEAD = 28;

/** The ping (PingKind 1-6) the direction (dx right, dy down, in pixels) picks on the wheel; 0 within PING_DEAD. */
export function wheelPick(dx: number, dy: number): number {
  if (dx * dx + dy * dy < PING_DEAD * PING_DEAD) return 0;
  // 0 at the top, growing clockwise; each ping owns a sector of 60 degrees centred on its direction
  const angle = Math.atan2(dx, -dy);
  const turn = (angle < 0 ? angle + Math.PI * 2 : angle) / ((Math.PI * 2) / PING_WHEEL_KINDS);
  return (Math.round(turn) % PING_WHEEL_KINDS) + 1;
}

/** The open ping wheel: its centre in pixels and the ping the pointer picks now (0 none). */
export interface PingWheel {
  x: number;
  y: number;
  picked: number;
}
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
 * the ping wheel (hold G, point, release), by `event.code`, so any keyboard
 * layout works. An action key counts once per press; holding it does not repeat.
 */
export class Keyboard {
  private readonly target: KeyTarget;
  private readonly held = new Set<string>();
  /** Action bits pressed since the last `read`. */
  private pending = 0;
  /** The ping picked on the wheel (a PingKind), sent with the next read, and where it points (NDC). */
  private pendingPing = 0;
  private pingNdcX = 0;
  private pingNdcY = 0;
  private pingHeld = false;
  /** The wheel while G is held (its centre in pixels, the pick), else null; the HUD draws it. */
  private readonly wheel: PingWheel = { x: 0, y: 0, picked: 0 };
  private wheelNdcX = 0;
  private wheelNdcY = 0;
  get pingWheel(): PingWheel | null {
    return this.pingHeld ? this.wheel : null;
  }
  /** True while G is held (the wheel is open). */
  get pingMenu(): boolean {
    return this.pingHeld;
  }
  private readonly onKeyDown = (event: Event): void => {
    const { code, repeat } = event as KeyboardEvent;
    if (code === PING_KEY) {
      if (targetsControl(event)) return;
      event.preventDefault();
      if (repeat || this.pingHeld) return;
      this.pingHeld = true;
      this.wheel.x = this.pointerX;
      this.wheel.y = this.pointerY;
      this.wheel.picked = 0;
      this.wheelNdcX = this.ndcX;
      this.wheelNdcY = this.ndcY;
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
      // the pick goes to the place the pointer was when the wheel opened
      if (this.wheel.picked > 0) {
        this.pendingPing = this.wheel.picked;
        this.pingNdcX = this.wheelNdcX;
        this.pingNdcY = this.wheelNdcY;
      }
      this.pingHeld = false;
    }
    this.held.delete(code);
  };
  /** The pointer in normalized device coordinates (the window is the canvas); the centre until it moves. */
  private ndcX = 0;
  private ndcY = 0;
  /** The pointer in pixels (the window's middle until it moves). */
  private pointerX = (globalThis.innerWidth || 0) / 2;
  private pointerY = (globalThis.innerHeight || 0) / 2;
  private readonly onPointerMove = (event: Event): void => {
    const { clientX, clientY } = event as PointerEvent;
    const w = globalThis.innerWidth || 1;
    const h = globalThis.innerHeight || 1;
    this.pointerX = clientX;
    this.pointerY = clientY;
    this.ndcX = (clientX / w) * 2 - 1;
    this.ndcY = 1 - (clientY / h) * 2;
    if (this.pingHeld) this.wheel.picked = wheelPick(clientX - this.wheel.x, clientY - this.wheel.y);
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
    const aim = !this.aimAt ? null
      : blink ? this.aimAt(this.ndcX, this.ndcY)
        : out.ping > 0 ? this.aimAt(this.pingNdcX, this.pingNdcY) : null;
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

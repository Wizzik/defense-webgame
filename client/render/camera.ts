import { PerspectiveCamera, Vector3 } from "three/webgpu";

const ray = new Vector3();

/** Camera pitch below the horizon. */
const TILT_DEG = 55;
const FOV_DEG = 35;
/** Distance from the camera to the point it looks at, in scene units. */
const DISTANCE = 46;
/** How fast the camera closes the gap to the hero, per second (exponential smoothing). */
const FOLLOW_RATE = 8;

/** Seconds a shake takes to fade out. */
const SHAKE_SECONDS = 0.2;

/** The menu's showcase: the share of the distance and the shift of the view (a share of the screen's width). */
const SHOWCASE_DISTANCE = 0.5;
const SHOWCASE_SHIFT = 0.27;

const TILT = (TILT_DEG * Math.PI) / 180;
const OFFSET_Y = Math.sin(TILT) * DISTANCE;
const OFFSET_Z = Math.cos(TILT) * DISTANCE;

/** Tilted camera that follows a point on the floor smoothly. */
export class FollowCamera {
  readonly camera: PerspectiveCamera;
  private x = 0;
  private z = 0;
  private placed = false;
  /** Off in the settings: no shake at all. */
  shakeEnabled = true;
  private shakeAmount = 0;
  private shakeLeft = 0;
  /** The menu's showcase (Petr 2026-12-05): closer, the hero on the right of the screen. */
  private showcase = false;

  /** The window's width / height. */
  private aspect: number;

  constructor(aspect: number) {
    this.aspect = aspect;
    this.camera = new PerspectiveCamera(FOV_DEG, aspect, 1, 500);
    this.place();
  }

  /**
   * The point of the floor (y = 0) under a screen point given in normalized device coordinates (-1..1, y up), as scene
   * x and z in `out`; false when the ray does not reach the floor.
   */
  floorAt(ndcX: number, ndcY: number, out: { x: number; z: number }): boolean {
    const cam = this.camera;
    ray.set(ndcX, ndcY, 0.5).unproject(cam).sub(cam.position).normalize();
    if (ray.y > -1e-6) return false;
    const t = -cam.position.y / ray.y;
    out.x = cam.position.x + ray.x * t;
    out.z = cam.position.z + ray.z * t;
    return true;
  }

  /** The point on the floor the camera looks at, without shake. */
  get targetX(): number {
    return this.x;
  }

  get targetZ(): number {
    return this.z;
  }

  /** `animDt` drives the shake; the session passes 0 while the scene is frozen. */
  follow(sceneX: number, sceneZ: number, dt: number, animDt = dt): void {
    if (!this.placed) {
      this.x = sceneX;
      this.z = sceneZ;
      this.placed = true;
    } else {
      const k = 1 - Math.exp(-FOLLOW_RATE * dt);
      this.x += (sceneX - this.x) * k;
      this.z += (sceneZ - this.z) * k;
    }
    this.place(animDt);
  }

  /** Shakes the camera by up to `amount` scene units, fading out in 0.2 s; a stronger shake wins. */
  shake(amount: number): void {
    if (!this.shakeEnabled) return;
    const current = this.shakeAmount * (this.shakeLeft / SHAKE_SECONDS);
    if (amount < current) return;
    this.shakeAmount = amount;
    this.shakeLeft = SHAKE_SECONDS;
  }

  /**
   * The menu's look at the chosen hero: from the north (his face), SHOWCASE_DISTANCE of its way closer, the view
   * shifted so the hero stands at SHOWCASE_SHIFT right of the centre, beside the menu's panel. Off: the game's camera.
   */
  get showcasing(): boolean {
    return this.showcase;
  }

  setShowcase(on: boolean): void {
    if (on === this.showcase) return;
    this.showcase = on;
    this.applyView();
    this.place();
  }

  resize(aspect: number): void {
    this.aspect = aspect;
    this.applyView();
  }

  /**
   * The projection for the window's aspect, with the showcase's shift when it is on. setViewOffset sets the camera's
   * aspect to fullWidth / fullHeight, so the full view is given in the window's proportions (aspect x 1) and the
   * aspect is set again after it: with 1 x 1 the picture stayed stretched to a square after the menu (hotfix
   * 2026-12-05).
   */
  private applyView(): void {
    const a = this.aspect;
    if (this.showcase) this.camera.setViewOffset(a, 1, -SHOWCASE_SHIFT * a, 0, a, 1);
    else this.camera.clearViewOffset();
    this.camera.aspect = a;
    this.camera.updateProjectionMatrix();
  }

  /** `dt` 0 means the scene is frozen (card choice, end screen): no shake and no fading then. */
  private place(dt = 0): void {
    let ox = 0;
    let oy = 0;
    let oz = 0;
    if (dt > 0 && this.shakeLeft > 0) {
      const k = (this.shakeAmount * this.shakeLeft) / SHAKE_SECONDS;
      ox = (Math.random() * 2 - 1) * k;
      oy = (Math.random() * 2 - 1) * k;
      oz = (Math.random() * 2 - 1) * k;
      this.shakeLeft = Math.max(0, this.shakeLeft - dt);
    }
    // the showcase looks from the north, at the hero's face (Petr 2026-12-05: "ukazovat zepředu a ne zezadu")
    const k = this.showcase ? SHOWCASE_DISTANCE : 1;
    const side = this.showcase ? -1 : 1;
    this.camera.position.set(this.x + ox, OFFSET_Y * k + oy, this.z + side * OFFSET_Z * k + oz);
    this.camera.lookAt(this.x + ox, 0, this.z + oz);
  }
}

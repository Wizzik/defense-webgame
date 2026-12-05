import {
  DirectionalLight, HemisphereLight, NeutralToneMapping, PerspectiveCamera, Scene, WebGPURenderer,
} from "three/webgpu";
import { Figure } from "./figure";
import { heroBodyColor } from "./hero-tints";
import { type ModelCache, modelUrl } from "./models";

/** Size of the portrait canvas in CSS pixels (the middle of the doll). */
const WIDTH = 180;
const HEIGHT = 210;
/** The figure is fitted to this diameter in scene units; the camera frames it from the front, a little above. */
const FIT = 1.9;

/**
 * The hero's own figure in the middle of the gear doll (Petr 2026-12-05: "místo takové nijaké postavičky uprostřed
 * gearu může být naše postavička"): a small renderer of its own (WebGL2, one still frame per hero) draws the hero's
 * model in his colour, standing and facing the viewer. The canvas is moved into whichever doll shows the hero.
 */
export class HeroPortrait {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGPURenderer | null = null;
  private ready: Promise<void> | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, WIDTH / HEIGHT, 0.1, 100);
  private figure: Figure | null = null;
  private shown = "";
  private ticket = 0;

  constructor(private readonly models: ModelCache) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "hero-portrait";
    this.canvas.style.width = `${WIDTH}px`;
    this.canvas.style.height = `${HEIGHT}px`;
    const sun = new DirectionalLight(0xffffff, 2.2);
    sun.position.set(2, 4, 5);
    this.scene.add(sun, new HemisphereLight(0xdfe8ff, 0x303848, 1.4));
    this.camera.position.set(0, 2.6, 9);
    this.camera.lookAt(0, 1.2, 0);
  }

  /** Draws hero `id` (loads his model the first time); a newer call wins over one still loading. */
  async show(id: string): Promise<void> {
    if (id === this.shown) return;
    const ticket = ++this.ticket;
    try {
      await this.init();
      const gltf = await this.models.get(modelUrl("heroes", id));
      if (ticket !== this.ticket || !this.renderer) return;
      this.figure?.dispose();
      this.figure?.object.removeFromParent();
      const figure = new Figure(gltf);
      figure.setTint(heroBodyColor(id));
      figure.fit(FIT);
      // facing the camera (+z): the sim's facing (0, -1) turns the model's face to +z
      figure.setPose(0, 0, 0, -1);
      figure.update(0);
      this.scene.add(figure.object);
      this.figure = figure;
      this.shown = id;
      await this.renderer.renderAsync(this.scene, this.camera);
    } catch (error) {
      // the plain figure stays: a portrait is a nicety, never a reason for an error screen
      console.warn("hero portrait:", error);
    }
  }

  private init(): Promise<void> {
    if (!this.ready) {
      const renderer = new WebGPURenderer({ canvas: this.canvas, forceWebGL: true, alpha: true, antialias: true });
      renderer.toneMapping = NeutralToneMapping;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(WIDTH, HEIGHT, false);
      renderer.setClearColor(0x000000, 0);
      this.renderer = renderer;
      this.ready = renderer.init().then(() => undefined);
    }
    return this.ready;
  }
}

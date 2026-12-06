import { AnimationClip, BoxGeometry, Group, type Material, Mesh, MeshStandardMaterial, type Object3D } from "three/webgpu";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it, vi } from "vitest";
import { AllyKind, AllyStore, type Run } from "../../sim";
import { AllyView, IMAGE_POOL } from "./ally-view";

/** A minimal hero model: one mesh named `tag`, with the four clips a Figure needs. */
function fakeHero(tag: string): GLTF {
  const scene = new Group();
  const mesh = new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial());
  mesh.name = tag;
  scene.add(mesh);
  const animations = ["Idle", "Running", "Punch", "Death"].map((name) => new AnimationClip(name, 1, []));
  return { scene, animations } as unknown as GLTF;
}

const holdersOf = (view: AllyView): Object3D[] => view.objects.slice(1) as Object3D[];

function meshNames(holder: Object3D): string[] {
  const names: string[] = [];
  holder.traverse((node) => {
    if ((node as Mesh).isMesh) names.push(node.name);
  });
  return names;
}

describe("AllyView.setModel", () => {
  it("replaces every copy with a figure of the new model and frees the old ones", () => {
    const view = new AllyView(4);
    expect(holdersOf(view)).toHaveLength(IMAGE_POOL);

    view.setModel(fakeHero("first"));
    const oldMaterials: Material[] = [];
    for (const holder of holdersOf(view)) {
      holder.traverse((node) => {
        if ((node as Mesh).isMesh) oldMaterials.push((node as Mesh).material as Material);
      });
    }
    expect(oldMaterials).toHaveLength(IMAGE_POOL);
    const disposed = vi.fn();
    for (const material of oldMaterials) material.addEventListener("dispose", disposed);

    view.setModel(fakeHero("second"));

    for (const holder of holdersOf(view)) {
      expect(holder.children, "one figure per holder").toHaveLength(1);
      expect(meshNames(holder)).toEqual(["second"]);
    }
    expect(disposed).toHaveBeenCalledTimes(IMAGE_POOL);
  });
});

describe("AllyView copies in co-op", () => {
  it("a copy takes its owner's model, not the local hero's (Petr 2026-12-06)", () => {
    const view = new AllyView(4);
    view.setModels([fakeHero("local"), fakeHero("mate")]);
    const allies = new AllyStore(4);
    allies.alive[0] = 1;
    allies.kind[0] = AllyKind.Image;
    allies.owner[0] = 1;
    allies.expiresTick[0] = 1000;
    allies.lastAttackTick[0] = -1;
    const hero = (id: string) => ({ def: { id }, stats: { collision: 30 }, x: 0, y: 0 });
    const players = [{ hero: hero("first"), abilities: [] }, { hero: hero("second"), abilities: [] }];
    const run = { allies, players, hero: players[0]!.hero, tick: 10 } as unknown as Run;
    view.update(run, 0, 0.016);
    const shown = holdersOf(view).filter((holder) => holder.children[0]!.visible);
    expect(shown).toHaveLength(1);
    expect(meshNames(shown[0]!)).toEqual(["mate"]);
    // the other copies keep the first player's model
    expect(holdersOf(view).filter((holder) => meshNames(holder)[0] === "local")).toHaveLength(IMAGE_POOL - 1);
  });
});

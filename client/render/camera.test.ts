import { describe, expect, it } from "vitest";
import { FollowCamera } from "./camera";

describe("FollowCamera", () => {
  it("keeps the window's aspect after the menu's showcase (hotfix 2026-12-05: the picture stayed stretched)", () => {
    const aspect = 16 / 9;
    const fresh = new FollowCamera(aspect);
    const cam = new FollowCamera(aspect);
    cam.setShowcase(true);
    expect(cam.camera.aspect).toBeCloseTo(aspect, 9);
    cam.setShowcase(false);
    expect(cam.camera.aspect).toBeCloseTo(aspect, 9);
    const a = cam.camera.projectionMatrix.elements;
    const b = fresh.camera.projectionMatrix.elements;
    for (let k = 0; k < 16; k++) expect(a[k]).toBeCloseTo(b[k]!, 9);
  });

  it("the showcase only shifts the view (same scale), and a resize keeps the showcase", () => {
    const cam = new FollowCamera(2);
    const plain = cam.camera.projectionMatrix.elements.slice();
    cam.setShowcase(true);
    const shown = cam.camera.projectionMatrix.elements;
    expect(shown[0]).toBeCloseTo(plain[0]!, 9);
    expect(shown[5]).toBeCloseTo(plain[5]!, 9);
    expect(shown[8]).not.toBeCloseTo(plain[8]!, 3);
    cam.resize(1.5);
    expect(cam.camera.aspect).toBeCloseTo(1.5, 9);
    expect(cam.camera.view?.enabled).toBe(true);
  });
});

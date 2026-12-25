import {
  shopPhotoContentBox,
  shopPhotoHasLightBackdrop,
  shopWallPhotoTransform,
} from "./shop-photo-frame";

function solidImage(
  width: number,
  height: number,
  rgba: [number, number, number, number]
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = rgba[0];
    data[i + 1] = rgba[1];
    data[i + 2] = rgba[2];
    data[i + 3] = rgba[3];
  }
  return data;
}

function paintRect(
  data: Uint8ClampedArray,
  width: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
  rgba: [number, number, number, number]
) {
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const i = (y * width + x) * 4;
      data[i] = rgba[0];
      data[i + 1] = rgba[1];
      data[i + 2] = rgba[2];
      data[i + 3] = rgba[3];
    }
  }
}

describe("shopPhotoHasLightBackdrop", () => {
  it("reconnaît un fond blanc", () => {
    const data = solidImage(8, 8, [255, 255, 255, 255]);
    expect(shopPhotoHasLightBackdrop(data, 8, 8)).toBe(true);
  });

  it("ignore un fond sombre", () => {
    const data = solidImage(8, 8, [12, 12, 12, 255]);
    expect(shopPhotoHasLightBackdrop(data, 8, 8)).toBe(false);
  });
});

describe("shopPhotoContentBox", () => {
  it("isole le produit au centre d’un fond blanc", () => {
    const data = solidImage(10, 10, [255, 255, 255, 255]);
    paintRect(data, 10, 3, 2, 7, 8, [20, 40, 80, 255]);
    const box = shopPhotoContentBox(data, 10, 10);
    expect(box.left).toBeCloseTo(0.3);
    expect(box.top).toBeCloseTo(0.2);
    expect(box.right).toBeCloseTo(0.7);
    expect(box.bottom).toBeCloseTo(0.8);
  });
});

describe("shopWallPhotoTransform", () => {
  it("agrandit un produit étroit dans une photo large", () => {
    const frame = shopWallPhotoTransform({
      imageAspect: 2,
      tileAspect: 1,
      box: { left: 0.3, top: 0.05, right: 0.7, bottom: 0.95 },
    });
    expect(frame.scale).toBeGreaterThan(1.6);
    expect(frame.translateXPct).toBeCloseTo(0);
  });

  it("laisse une photo déjà pleine à l’échelle 1", () => {
    const frame = shopWallPhotoTransform({
      imageAspect: 1,
      tileAspect: 1,
      box: { left: 0, top: 0, right: 1, bottom: 1 },
    });
    expect(frame.scale).toBe(1);
    expect(frame.translateXPct).toBeCloseTo(0);
    expect(frame.translateYPct).toBeCloseTo(0);
  });

  it("ne recadre pas une photo déjà serrée même si le sujet est décentré", () => {
    const frame = shopWallPhotoTransform({
      imageAspect: 1,
      tileAspect: 1,
      box: { left: 0.02, top: 0.04, right: 0.98, bottom: 0.86 },
    });
    expect(frame.scale).toBe(1);
    expect(frame.translateXPct).toBeCloseTo(0);
    expect(frame.translateYPct).toBeCloseTo(0);
  });
});

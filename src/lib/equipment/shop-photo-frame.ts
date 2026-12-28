export type ShopPhotoBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type ShopWallPhotoTransform = {
  scale: number;
  translateXPct: number;
  translateYPct: number;
};

const LIGHT_CHANNEL = 232;
const LIGHT_ALPHA = 24;
const CONTENT_DELTA = 28;

function pixelOffset(width: number, x: number, y: number): number {
  return (y * width + x) * 4;
}

function isLightPixel(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number
): boolean {
  const i = pixelOffset(width, x, y);
  const alpha = data[i + 3] ?? 0;
  if (alpha < LIGHT_ALPHA) return true;
  return (
    (data[i] ?? 0) >= LIGHT_CHANNEL &&
    (data[i + 1] ?? 0) >= LIGHT_CHANNEL &&
    (data[i + 2] ?? 0) >= LIGHT_CHANNEL
  );
}

function cornerAverage(
  data: Uint8ClampedArray,
  width: number,
  height: number
): { r: number; g: number; b: number; a: number } {
  const points: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  const sum = { r: 0, g: 0, b: 0, a: 0 };
  for (const [x, y] of points) {
    const i = pixelOffset(width, x, y);
    sum.r += data[i] ?? 0;
    sum.g += data[i + 1] ?? 0;
    sum.b += data[i + 2] ?? 0;
    sum.a += data[i + 3] ?? 0;
  }
  return {
    r: sum.r / 4,
    g: sum.g / 4,
    b: sum.b / 4,
    a: sum.a / 4,
  };
}

function differsFromBackdrop(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  backdrop: { r: number; g: number; b: number; a: number }
): boolean {
  const i = pixelOffset(width, x, y);
  const alpha = data[i + 3] ?? 0;
  if (backdrop.a < LIGHT_ALPHA) return alpha >= LIGHT_ALPHA;
  if (alpha < LIGHT_ALPHA) return false;
  const delta =
    Math.abs((data[i] ?? 0) - backdrop.r) +
    Math.abs((data[i + 1] ?? 0) - backdrop.g) +
    Math.abs((data[i + 2] ?? 0) - backdrop.b);
  return delta >= CONTENT_DELTA;
}

export function shopPhotoHasLightBackdrop(
  data: Uint8ClampedArray,
  width: number,
  height: number
): boolean {
  if (width < 1 || height < 1) return false;
  return (
    isLightPixel(data, width, 0, 0) &&
    isLightPixel(data, width, width - 1, 0) &&
    isLightPixel(data, width, 0, height - 1) &&
    isLightPixel(data, width, width - 1, height - 1)
  );
}

export function shopPhotoContentBox(
  data: Uint8ClampedArray,
  width: number,
  height: number
): ShopPhotoBox {
  const full: ShopPhotoBox = { left: 0, top: 0, right: 1, bottom: 1 };
  if (width < 2 || height < 2) return full;
  const backdrop = cornerAverage(data, width, height);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!differsFromBackdrop(data, width, x, y, backdrop)) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return full;
  return {
    left: minX / width,
    top: minY / height,
    right: (maxX + 1) / width,
    bottom: (maxY + 1) / height,
  };
}

export function shopWallPhotoTransform(input: {
  imageAspect: number;
  tileAspect: number;
  box: ShopPhotoBox;
  fill?: number;
  maxScale?: number;
}): ShopWallPhotoTransform {
  const fill = input.fill ?? 0.8;
  const maxScale = input.maxScale ?? 1.75;
  const imageAspect = input.imageAspect > 0 ? input.imageAspect : 1;
  const tileAspect = input.tileAspect > 0 ? input.tileAspect : 1;
  const fitW =
    imageAspect > tileAspect ? 1 : imageAspect / tileAspect;
  const fitH =
    imageAspect > tileAspect ? tileAspect / imageAspect : 1;
  const contentW = Math.max(0.08, (input.box.right - input.box.left) * fitW);
  const contentH = Math.max(0.08, (input.box.bottom - input.box.top) * fitH);
  const scale = Math.min(
    maxScale,
    Math.max(1, Math.min(fill / contentW, fill / contentH))
  );
  if (scale <= 1.02) {
    return { scale: 1, translateXPct: 0, translateYPct: 0 };
  }
  const cx = (input.box.left + input.box.right) / 2;
  const cy = (input.box.top + input.box.bottom) / 2;
  return {
    scale,
    translateXPct: -scale * (cx - 0.5) * fitW * 100,
    translateYPct: -scale * (cy - 0.5) * fitH * 100,
  };
}

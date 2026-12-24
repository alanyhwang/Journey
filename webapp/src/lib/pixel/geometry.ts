export const W = 360;
export const H = 225;
export const HORIZON = 138;

export const POND = { cx: 238, cy: 188, rx: 80, ry: 22 };
export const CHIMNEY = { x: 52, y: 100 };
export const BRANCH_TIP = { x: 314, y: 82 };
export const BLANKET = { x: 128, y: 216 };
export const JAR_SPOT = { x: 338, y: 206 };
export const BASKET_SPOT = { x: 40, y: 219 };
export const SHAKEABLE_TRUNK = { x: W - 12, y: 96, w: 12, h: H - 126 };

export function inPond(x: number, y: number) {
  const { cx, cy, rx, ry } = POND;
  const nx = (x - cx) / (rx + 6);
  const ny = (y - cy) / (ry + 5);
  return nx * nx + ny * ny < 1;
}

export interface SceneMasks {
  sky: Uint8Array;
  pond: Uint8Array;
}

export function createMasks(): SceneMasks {
  return { sky: new Uint8Array(W * H), pond: new Uint8Array(W * H) };
}

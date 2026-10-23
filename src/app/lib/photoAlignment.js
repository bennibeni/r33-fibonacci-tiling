import { DEFAULT_GROWTH, buildBenSequence } from "./ben.js";
import { buildBenArcs } from "./buildBenArcs.js";

export const PHOTO_WIDTH = 2240;
export const PHOTO_HEIGHT = 1693;

// Similarity fit to the 40 manual landmarks, refitted at slider q = 1.3234.
// Python fitted (P - lastPoint) / maxRadius before applying this transform.
const FIT = {
  x: 2028.1152781999594,
  y: -125.02946103648515,
  scale: Math.exp(7.086537533221838),
  angle: -1.9944553509907732,
};

export function getPhotoAlignment(viewportWidth = 1400, viewportHeight = 900) {
  const imageScale = Math.min(viewportWidth / PHOTO_WIDTH, viewportHeight / PHOTO_HEIGHT);
  const offsetX = (viewportWidth - PHOTO_WIDTH * imageScale) / 2;
  const offsetY = (viewportHeight - PHOTO_HEIGHT * imageScale) / 2;
  const sequence = buildBenSequence(24, DEFAULT_GROWTH);
  const raw = buildBenArcs(sequence, 1);
  // The app mirrors X, while the fit used the unmirrored construction.
  const last = raw.arcs.at(-1).end;
  const endX = -last.x;
  const endY = last.y;
  const factor = FIT.scale / sequence.at(-1);
  const cos = Math.cos(FIT.angle);
  const sin = Math.sin(FIT.angle);
  const originalOrigin = {
    x: FIT.x - factor * (endX * cos - endY * sin),
    y: FIT.y - factor * (endX * sin + endY * cos),
  };
  // X mirror followed by vertical flip is a 180-degree rotation.
  const rotationDeg = ((FIT.angle * 180 / Math.PI + 360) % 360) - 180;
  return {
    termCount: 24,
    q: DEFAULT_GROWTH,
    roundRadii: false,
    rotationDeg,
    pixelsPerUnit: factor * imageScale,
    backgroundAnchor: {
      x: offsetX + originalOrigin.x * imageScale,
      y: offsetY + originalOrigin.y * imageScale,
    },
  };
}

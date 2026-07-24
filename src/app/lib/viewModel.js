import { buildBenSequence } from "./ben";
import { buildBenArcs } from "./buildBenArcs";
import { computeViewportFit } from "./fitViewport";
import { applyTransforms, degToRad, pointsToPath, sampleArc } from "./geometry";
import { getSeriesMode } from "./seriesModes";

function mapArcToRenderArc(arc, transforms) {
  const rawPoints = sampleArc(
    arc.center,
    arc.radius,
    arc.startAngle,
    arc.endAngle,
    32,
  );
  const points = rawPoints.map((point) => applyTransforms(point, transforms));
  const start = points[0] || applyTransforms(arc.start, transforms);
  const end = points[points.length - 1] || applyTransforms(arc.end, transforms);

  return {
    ...arc,
    start,
    end,
    points,
    d: pointsToPath(points, false),
  };
}

export function buildR33ViewModel(options = {}) {
  const {
    termCount = 24,
    q = 1.3182,
    unit = 8,
    rotationDeg = 0,
    viewportWidth = 1400,
    viewportHeight = 900,
    backgroundAnchor = { x: viewportWidth / 2, y: viewportHeight / 2 },
    rawOrigin = { x: 0, y: 0 },
    fitPadding = 48,
    flipVertical = true,
  } = options;

  const mode = getSeriesMode();
  const sequence = buildBenSequence(termCount, q);
  const raw = buildBenArcs(sequence, unit);

  const fit = computeViewportFit(
    raw.bounds,
    viewportWidth,
    viewportHeight,
    fitPadding,
  );

  const baseTransform = {
    origin: { x: 0, y: 0 },
    scaleX: fit.scale,
    scaleY: fit.scale,
    rotationRad: 0,
    translateX: fit.translateX,
    translateY: fit.translateY,
  };

  const transformedRawOrigin = applyTransforms(rawOrigin, [baseTransform]);
  const anchor = {
    x: Number(backgroundAnchor?.x) || 0,
    y: Number(backgroundAnchor?.y) || 0,
  };

  const finalTransform = {
    origin: transformedRawOrigin,
    scaleX: 1,
    scaleY: flipVertical ? -1 : 1,
    rotationRad: degToRad(rotationDeg),
    translateX: anchor.x - transformedRawOrigin.x,
    translateY: anchor.y - transformedRawOrigin.y,
  };

  const transforms = [baseTransform, finalTransform];
  const arcs = raw.arcs.map((arc) => mapArcToRenderArc(arc, transforms));
  const polyline = raw.polyline.map((point) =>
    applyTransforms(point, transforms),
  );

  return {
    seriesMode: mode,
    sequence,
    arcs,
    polyline,
    fitScale: fit.scale,
    modelOrigin: applyTransforms(rawOrigin, transforms),
    bounds: {
      width: viewportWidth,
      height: viewportHeight,
    },
    overlayImage: {
      x: 0,
      y: 0,
      width: viewportWidth,
      height: viewportHeight,
    },
  };
}

import { buildBenSequence, DEFAULT_GROWTH } from "./ben.js";
import { buildBenArcs } from "./buildBenArcs.js";
import { applyTransforms, degToRad, pointsToPath, sampleArc } from "./geometry.js";
import { getSeriesMode } from "./seriesModes.js";

function boundsFromPoints(points) {
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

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
    q = DEFAULT_GROWTH,
    roundRadii = false,
    pixelsPerUnit = 1,
    rotationDeg = 0,
    viewportWidth = 1400,
    viewportHeight = 900,
    backgroundAnchor = { x: viewportWidth / 2, y: viewportHeight / 2 },
    rawOrigin = { x: 0, y: 0 },
    fitPadding = 48,
    flipVertical = true,
  } = options;

  const mode = getSeriesMode(roundRadii);
  const sequence = buildBenSequence(termCount, q, roundRadii);
  const raw = buildBenArcs(sequence, 1);

  const anchor = {
    x: Number(backgroundAnchor?.x) || 0,
    y: Number(backgroundAnchor?.y) || 0,
  };

  const orientation = {
    origin: rawOrigin,
    scaleX: 1,
    scaleY: flipVertical ? -1 : 1,
    rotationRad: degToRad(rotationDeg),
    translateX: -rawOrigin.x,
    translateY: -rawOrigin.y,
  };

  // Suggest a fit, but only apply it when the user explicitly requests it.
  const orientedArcs = raw.arcs.map((arc) => mapArcToRenderArc(arc, [orientation]));
  const orientedBounds = boundsFromPoints([
    { x: 0, y: 0 },
    ...orientedArcs.flatMap((arc) => arc.points),
  ]);
  const limits = [
    [anchor.x - fitPadding, -orientedBounds.minX],
    [viewportWidth - fitPadding - anchor.x, orientedBounds.maxX],
    [anchor.y - fitPadding, -orientedBounds.minY],
    [viewportHeight - fitPadding - anchor.y, orientedBounds.maxY],
  ];
  const suggestedPixelsPerUnit = Math.min(
    ...(orientedArcs.length ? [] : [1]),
    ...limits.filter(([, extent]) => extent > 0).map(([space, extent]) => space / extent),
  );
  const placement = { scale: pixelsPerUnit, translateX: anchor.x, translateY: anchor.y };
  const transforms = [orientation, placement];
  const arcs = raw.arcs.map((arc) => mapArcToRenderArc(arc, transforms));
  const polyline = raw.polyline.map((point) =>
    applyTransforms(point, transforms),
  );

  return {
    seriesMode: mode,
    sequence,
    arcs,
    polyline,
    pixelsPerUnit,
    suggestedPixelsPerUnit,
    modelOrigin: applyTransforms(rawOrigin, transforms),
    bounds: boundsFromPoints(arcs.length ? arcs.flatMap((arc) => arc.points) : [anchor]),
    overlayImage: {
      x: 0,
      y: 0,
      width: viewportWidth,
      height: viewportHeight,
    },
  };
}

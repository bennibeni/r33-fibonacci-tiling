import { computeBoundsFromArcs } from "./geometry.js";

function buildQuarterArcFromStart(start, radius, dir) {
  switch (dir % 4) {
    case 0: {
      const center = { x: start.x, y: start.y - radius };
      const end = { x: start.x + radius, y: start.y - radius };
      return { center, end, startAngle: Math.PI / 2, endAngle: 0 };
    }
    case 1: {
      const center = { x: start.x - radius, y: start.y };
      const end = { x: start.x - radius, y: start.y - radius };
      return { center, end, startAngle: 0, endAngle: -Math.PI / 2 };
    }
    case 2: {
      const center = { x: start.x, y: start.y + radius };
      const end = { x: start.x - radius, y: start.y + radius };
      return { center, end, startAngle: -Math.PI / 2, endAngle: -Math.PI };
    }
    case 3: {
      const center = { x: start.x + radius, y: start.y };
      const end = { x: start.x + radius, y: start.y + radius };
      return { center, end, startAngle: Math.PI, endAngle: Math.PI / 2 };
    }
    default:
      throw new Error("Invalid direction");
  }
}

function mirrorXPoint(point) {
  return { x: -(Number(point?.x) || 0), y: Number(point?.y) || 0 };
}

export function buildBenArcs(sequence, unit = 8) {
  const seq = Array.isArray(sequence) ? sequence : [];
  const scale = Number(unit) || 1;
  const arcs = [];
  let start = { x: 0, y: 0 };

  for (let index = 0; index < seq.length; index += 1) {
    const value = Number(seq[index]) || 0;
    const radius = value * scale;
    const dir = index % 4;
    const partial = buildQuarterArcFromStart(start, radius, dir);

    arcs.push({
      index,
      value,
      radius,
      dir,
      start: mirrorXPoint(start),
      center: mirrorXPoint(partial.center),
      end: mirrorXPoint(partial.end),
      startAngle: Math.PI - partial.startAngle,
      endAngle: Math.PI - partial.endAngle,
    });

    start = partial.end;
  }

  return {
    arcs,
    polyline: arcs.map((arc) => arc.end),
    bounds: computeBoundsFromArcs(arcs),
  };
}

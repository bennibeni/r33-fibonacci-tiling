function roundSvgNumber(value, digits = 4) {
  const n = Number(value) || 0;
  const factor = 10 ** digits;
  return Math.round(n * factor) / factor;
}

export function degToRad(deg) {
  return ((Number(deg) || 0) * Math.PI) / 180;
}

export function transformPoint(point, transform = {}) {
  const x = Number(point?.x) || 0;
  const y = Number(point?.y) || 0;

  const origin = transform.origin || { x: 0, y: 0 };
  const uniformScale = Number(transform.scale ?? 1) || 1;
  const scaleX = Number(transform.scaleX ?? uniformScale) || 1;
  const scaleY = Number(transform.scaleY ?? uniformScale) || 1;
  const rotationRad = Number(transform.rotationRad) || 0;
  const translateX = Number(transform.translateX) || 0;
  const translateY = Number(transform.translateY) || 0;

  const dx = (x - origin.x) * scaleX;
  const dy = (y - origin.y) * scaleY;
  const cos = Math.cos(rotationRad);
  const sin = Math.sin(rotationRad);

  return {
    x: roundSvgNumber(origin.x + dx * cos - dy * sin + translateX),
    y: roundSvgNumber(origin.y + dx * sin + dy * cos + translateY),
  };
}

export function applyTransforms(point, transforms = []) {
  return transforms.reduce(
    (acc, transform) => transformPoint(acc, transform),
    point,
  );
}

export function computeBoundsFromArcs(arcs) {
  if (!Array.isArray(arcs) || arcs.length === 0) {
    return {
      minX: -10,
      minY: -10,
      maxX: 10,
      maxY: 10,
      width: 20,
      height: 20,
      centerX: 0,
      centerY: 0,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const arc of arcs) {
    const cx = Number(arc?.center?.x) || 0;
    const cy = Number(arc?.center?.y) || 0;
    const r = Number(arc?.radius) || 0;
    minX = Math.min(minX, cx - r);
    minY = Math.min(minY, cy - r);
    maxX = Math.max(maxX, cx + r);
    maxY = Math.max(maxY, cy + r);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function sampleArc(center, radius, startAngle, endAngle, segments = 24) {
  const cx = Number(center?.x) || 0;
  const cy = Number(center?.y) || 0;
  const r = Number(radius) || 0;
  const n = Math.max(2, Number(segments) || 24);

  let delta = (Number(endAngle) || 0) - (Number(startAngle) || 0);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;

  const points = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const a = (Number(startAngle) || 0) + delta * t;
    points.push({
      x: roundSvgNumber(cx + r * Math.cos(a)),
      y: roundSvgNumber(cy + r * Math.sin(a)),
    });
  }
  return points;
}

export function pointsToPath(points, close = false) {
  if (!Array.isArray(points) || points.length === 0) return "";

  const fmt = (n) => roundSvgNumber(n).toFixed(4);
  const [first, ...rest] = points;
  const commands = [`M ${fmt(first.x)} ${fmt(first.y)}`];

  for (const p of rest) {
    commands.push(`L ${fmt(p.x)} ${fmt(p.y)}`);
  }

  if (close) commands.push("Z");
  return commands.join(" ");
}

export function pointsToSvgString(points) {
  const fmt = (n) => roundSvgNumber(n).toFixed(4);
  return (points || []).map((p) => `${fmt(p.x)},${fmt(p.y)}`).join(" ");
}

export function buildViewBox(bounds, padding = 24) {
  const x = (Number(bounds?.minX) || 0) - padding;
  const y = (Number(bounds?.minY) || 0) - padding;
  const width = Math.max(1, (Number(bounds?.width) || 0) + padding * 2);
  const height = Math.max(1, (Number(bounds?.height) || 0) + padding * 2);

  return { x, y, width, height };
}

export function computeViewportFit(
  bounds,
  viewportWidth,
  viewportHeight,
  padding = 24,
) {
  const box = buildViewBox(bounds, padding);
  const vw = Math.max(1, Number(viewportWidth) || 1);
  const vh = Math.max(1, Number(viewportHeight) || 1);
  const scale = Math.min(vw / box.width, vh / box.height);

  return {
    scale,
    translateX: (vw - box.width * scale) / 2 - box.x * scale,
    translateY: (vh - box.height * scale) / 2 - box.y * scale,
  };
}

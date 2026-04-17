export function buildBenSequence(count, q = 1.3182) {
  const total = Math.max(0, Number(count) || 0);
  const growth = Number(q) || 1.3182;

  return Array.from({ length: total }, (_, n) => {
    return Math.round(growth ** n);
  });
}

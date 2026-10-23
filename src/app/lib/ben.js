// Exploratory fit to the reference photo; not a universal Nautilus constant.
export const DEFAULT_GROWTH = 1.3234;

export function buildBenSequence(count, q = DEFAULT_GROWTH, roundRadii = false) {
  const total = Math.max(0, Number(count) || 0);
  const growth = Number(q) || DEFAULT_GROWTH;

  return Array.from({ length: total }, (_, n) => {
    const value = growth ** n;
    return roundRadii ? Math.round(value) : value;
  });
}

export const SERIES_MODE = {
  key: "geometric",
  label: "Progressione geometrica",
  shortLabel: "Senza arrotondamento",
  a: 1,
  formula: "Bₙ = qⁿ",
  description:
    "Raggi senza arrotondamento, con rapporto costante q tra termini successivi.",
};

export function getSeriesMode(roundRadii = false) {
  return roundRadii ? {
    ...SERIES_MODE,
    key: "rounded-geometric",
    label: "Progressione geometrica arrotondata",
    shortLabel: "Raggi interi",
    formula: "Bₙ = round(qⁿ)",
    description: "Raggi arrotondati all’intero più vicino per un confronto didattico.",
  } : SERIES_MODE;
}

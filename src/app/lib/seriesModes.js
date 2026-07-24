export const SERIES_MODE = {
  key: "canonical",
  label: "Forma canonica",
  shortLabel: "Canonica",
  a: 1,
  formula: "Bₙ = round(qⁿ)",
  description:
    "Usa a = 1. È la definizione più semplice e naturale della serie.",
};

export function getSeriesMode() {
  return SERIES_MODE;
}

// units.js — pure weight math: unit conversion + 1-rep-max estimation.
// No storage, no DOM. Kept separate so the conversion rules live in one
// place and can be unit-tested or tweaked without touching the UI.

// 1 kg = 2.2046226218 lbs. One constant, used by both directions.
export const LBS_PER_KG = 2.2046226218;

export function kgToLbs(kg) { return kg * LBS_PER_KG; }
export function lbsToKg(lb) { return lb / LBS_PER_KG; }

// Every set is stored with the unit it was logged in (e.g. {weight:60, unit:'kg'}).
// For PRs we must compare sets logged in different units, so we normalise
// everything to kilograms — our single "canonical" unit for comparisons.
export function toKg(weight, unit) {
  return unit === 'lbs' ? lbsToKg(weight) : weight;
}

// Converts a stored weight into whatever unit the user currently wants to
// SEE. The stored value never changes — we only convert for display — so
// toggling kg/lbs back and forth never rounds away the original number.
export function toDisplayUnit(weight, storedUnit, displayUnit) {
  if (storedUnit === displayUnit) return weight;
  return displayUnit === 'lbs' ? kgToLbs(weight) : lbsToKg(weight);
}

// Estimated 1-rep max via the Epley formula. This is the standard way to
// compare sets of different weight×reps: a hard 5-rep set can out-score an
// easy 8-rep set. Labeled here so you can swap in another formula later.
//   1RM ≈ weight × (1 + reps / 30)
export function estimate1RM(weightKg, reps) {
  return weightKg * (1 + reps / 30);
}

// Rounds to the nearest step (e.g. nearest 2.5 kg) — used when we convert a
// prefill weight so the stepper lands on a real, loadable number.
export function roundToStep(n, step) {
  return Math.round(n / step) * step;
}

// Trims pointless decimals for display: 60 → "60", 132.5 → "132.5".
export function prettyWeight(n) {
  return String(Math.round(n * 10) / 10);
}

// Inputs come straight from form fields, so treat anything that is not a
// positive number (blank, negative, not a number) as zero.
export const atLeastZero = (value) => (Number.isFinite(value) ? Math.max(0, value) : 0)

/**
 * The monthly rate that comes to a yearly one over 12 months, so a year's
 * growth is exactly the rate entered (as an AER is): 4% a year is about
 * 0.327% a month. Used by the Lifetime ISA, First Time Buyer ISA and Help to
 * Buy ISA projections, so they grow money the same way.
 */
export const monthlyGrowthFor = (yearlyPercent) =>
  (1 + atLeastZero(yearlyPercent) / 100) ** (1 / 12) - 1
